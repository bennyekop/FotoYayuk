/**
 * Luxand Cloud API Service
 * Wrapper for Luxand face recognition API
 *
 * Luxand Cloud API Endpoints:
 * - POST /face/enroll - Enroll a face to a collection (returns personId)
 * - POST /photo/search - Search for matching faces in a collection
 * - GET /person/{personId} - Get person info
 * - DELETE /person/{personId} - Delete person
 *
 * Authentication: token header
 * Format: multipart/form-data for photo uploads
 * Base URL: https://api.luxand.cloud
 */

const axios = require('axios');
const FormData = require('form-data');
const prisma = require('../config/database');
const logger = require('../utils/logger');

class LuxandService {
  constructor() {
    this.apiKey = process.env.LUXAND_API_KEY;
    this.baseUrl = 'https://api.luxand.cloud';
    this.enabled = process.env.LUXAND_ENABLED === 'true';
    this.dailyLimit = parseInt(process.env.LUXAND_DAILY_LIMIT) || 1000;
    this.maxFacesPerPhoto = parseInt(process.env.LUXAND_MAX_FACES_PER_PHOTO) || 10;
  }

  /**
   * Create headers with token authentication
   */
  createHeaders(formData = null) {
    const headers = formData ? formData.getHeaders() : { 'Content-Type': 'application/json' };
    headers['token'] = this.apiKey;
    return headers;
  }

  /**
   * Check if Luxand is enabled and within limits
   */
  async canUseLuxand() {
    if (!this.enabled || !this.apiKey) {
      logger.info('Luxand not enabled or no API key');
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const usage = await prisma.apiUsageLog.count({
      where: { service: 'luxand', timestamp: { gte: today } }
    });

    return usage < this.dailyLimit;
  }

  /**
   * Get today's API usage
   */
  async getTodayUsage() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const usage = await prisma.apiUsageLog.count({
      where: { service: 'luxand', timestamp: { gte: today } }
    });
    
    return {
      today: usage,
      limit: this.dailyLimit,
      remaining: Math.max(0, this.dailyLimit - usage)
    };
  }

  /**
   * Get usage statistics
   */
  async getUsageStats(startDate, endDate, eventId = null) {
    const where = {
      timestamp: { gte: new Date(startDate), lte: new Date(endDate) }
    };
    if (eventId) where.eventId = eventId;

    const usage = await prisma.apiUsageLog.groupBy({
      by: ['service', 'action', 'success'],
      where,
      _count: true
    });

    const totalCalls = await prisma.apiUsageLog.count({ where });
    const successCalls = await prisma.apiUsageLog.count({ where: { ...where, success: true } });

    const luxandUsage = usage.filter(u => u.service === 'luxand');
    const luxandTotal = luxandUsage.reduce((sum, u) => sum + u._count, 0);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayLuxandUsage = await prisma.apiUsageLog.count({
      where: { service: 'luxand', timestamp: { gte: today } }
    });

    return {
      totalCalls,
      successCalls,
      failedCalls: totalCalls - successCalls,
      successRate: totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(2) : '0',
      breakdown: usage,
      luxand: {
        total: luxandTotal,
        today: todayLuxandUsage,
        limit: this.dailyLimit,
        remaining: Math.max(0, this.dailyLimit - todayLuxandUsage)
      }
    };
  }

  /**
   * Get daily usage
   */
  async getDailyUsage(eventId = null, days = 30) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const where = {
      timestamp: { gte: startDate, lte: endDate }
    };
    if (eventId) where.eventId = eventId;

    const dailyUsage = await prisma.$queryRaw`
      SELECT DATE(timestamp) as date, service, COUNT(*) as count
      FROM ApiUsageLog
      WHERE timestamp >= ${startDate} AND timestamp <= ${endDate}
      GROUP BY DATE(timestamp), service
      ORDER BY date ASC
    `;

    return dailyUsage;
  }

  /**
   * Test Luxand API connection
   */
  async testConnection() {
    try {
      const form = new FormData();
      form.append('photo', 'https://picsum.photos/200/200');
      form.append('collections', 'test_connection');
      
      const response = await axios.post(
        `${this.baseUrl}/photo/search/v2`,
        form,
        { headers: this.createHeaders(form) }
      );
      
      return {
        success: true,
        message: '✅ Luxand API connection successful',
        details: response.data || 'API responding normally'
      };
    } catch (error) {
      logger.error('Luxand test connection error:', error.response?.data || error.message);
      return {
        success: false,
        message: '❌ ' + (error.response?.data?.message || error.message || 'Connection failed')
      };
    }
  }

  /**
   * Detect faces in an image buffer
   * POST /face/detect
   */
  async detectFaces(imageBuffer) {
    try {
      const form = new FormData();
      form.append('photo', imageBuffer, { filename: 'image.jpg', contentType: 'image/jpeg' });
      
      const response = await axios.post(
        `${this.baseUrl}/face/detect`,
        form,
        { headers: this.createHeaders(form) }
      );

      await this.logUsage('detect', true, null, null);
      return response.data.faces || [];
    } catch (error) {
      logger.error('Luxand detect faces error:', error.response?.data || error.message);
      await this.logUsage('detect', false, null, null);
      throw error;
    }
  }

  /**
   * Enroll faces to Luxand cloud
   * POST /face/enroll
   * 
   * This endpoint detects faces in the photo and enrolls them to the specified collection.
   * It returns personId for each detected face, creating new persons automatically.
   * 
   * Request:
   * - photo: image file or URL
   * - collections: comma-separated list of collection names
   * 
   * Response:
   * [
   *   {
   *     "personId": 12345,
   *     "collection": "event_xxx",
   *     "face": { "left": 100, "top": 100, "right": 200, "bottom": 200 }
   *   }
   * ]
   */
  async enrollFaces(imageBuffer, photoId, eventId) {
    logger.info(`[LUXAND] Starting enrollFaces for photo ${photoId}, eventId=${eventId}`);
    
    try {
      const sharp = require('sharp');

      // Resize and optimize image for Luxand API
      // Luxand works best with faces 200-800px wide
      const resizedBuffer = await sharp(imageBuffer)
        .resize(800, null, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({
          quality: 90,
          progressive: true
        })
        .toBuffer();

      logger.info(`[LUXAND] Photo ${photoId}: Resized from ${imageBuffer.length} to ${resizedBuffer.length} bytes`);

      const form = new FormData();
      form.append('photo', resizedBuffer, {
        filename: `photo_${photoId}.jpg`,
        contentType: 'image/jpeg'
      });
      // Use collection name based on eventId
      form.append('collections', `event_${eventId}`);

      logger.info(`[LUXAND] Photo ${photoId}: Sending to Luxand /face/enroll with collection=event_${eventId}...`);
      logger.info(`[LUXAND] API URL: ${this.baseUrl}/face/enroll`);
      logger.info(`[LUXAND] API Key present: ${!!this.apiKey}`);

      // Use /face/enroll endpoint for enrolling new faces
      const response = await axios.post(
        `${this.baseUrl}/face/enroll`,
        form,
        {
          headers: this.createHeaders(form),
          timeout: 30000,
          maxContentLength: 10 * 1024 * 1024 // 10MB max
        }
      );

      logger.info(`[LUXAND] Photo ${photoId}: API Response status=${response.status}`);
      logger.info(`[LUXAND] Photo ${photoId}: Response data type=${Array.isArray(response.data) ? 'array' : typeof response.data}`);
      logger.info(`[LUXAND] Photo ${photoId}: Response data=${JSON.stringify(response.data)}`);

      await this.logUsage('enroll', true, photoId, eventId);

      // Extract personIds from response
      const personIds = [];
      
      if (Array.isArray(response.data)) {
        // Response is an array: [{ personId: 123, collection: "event_xxx", face: {...} }, ...]
        logger.info(`[LUXAND] Photo ${photoId}: Luxand enrolled ${response.data.length} face(s)`);

        for (const enrolledFace of response.data) {
          if (enrolledFace.personId) {
            personIds.push(enrolledFace.personId.toString());
            logger.info(`[LUXAND] Photo ${photoId}: ✅ Enrolled face with personId: ${enrolledFace.personId}`);
          } else {
            logger.warn(`[LUXAND] Photo ${photoId}: ⚠️ Face detected but no personId returned`);
          }
        }
      } else if (response.data && response.data.faces) {
        // Fallback: response has faces property
        logger.info(`[LUXAND] Photo ${photoId}: Luxand detected ${response.data.faces.length} faces`);

        for (const face of response.data.faces) {
          if (face.personId) {
            personIds.push(face.personId.toString());
            logger.info(`[LUXAND] Photo ${photoId}: ✅ Enrolled face with personId: ${face.personId}`);
          } else {
            logger.warn(`[LUXAND] Photo ${photoId}: ⚠️ Face detected but no personId returned`);
          }
        }
      } else {
        logger.warn(`[LUXAND] Photo ${photoId}: Luxand returned no faces`);
        logger.debug(`[LUXAND] Photo ${photoId}: Response: ${JSON.stringify(response.data)}`);
      }

      logger.info(`[LUXAND] Photo ${photoId}: Returning ${personIds.length} personIds`);
      return personIds;

    } catch (error) {
      logger.error(`[LUXAND] Photo ${photoId}: ❌ Enrollment error:`, {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        stack: error.stack
      });

      await this.logUsage('enroll', false, photoId, eventId);

      // Return empty array on error (will trigger CPU fallback in hybrid mode)
      return [];
    }
  }

  /**
   * Identify person from face image
   * POST /photo/search/v2
   * Returns matching personIds with confidence scores
   */
  async identifyPerson(imageBuffer, eventId, minConfidence = 0.6) {
    try {
      const form = new FormData();
      form.append('photo', imageBuffer, { filename: 'selfie.jpg', contentType: 'image/jpeg' });
      form.append('collections', `event_${eventId}`);
      
      const response = await axios.post(
        `${this.baseUrl}/photo/search/v2`,
        form,
        { headers: this.createHeaders(form) }
      );

      await this.logUsage('identify', true, null, eventId);
      
      // Return matches with personId and confidence
      const matches = [];
      if (response.data && response.data.faces) {
        for (const face of response.data.faces) {
          if (face.personId && face.confidence >= minConfidence) {
            matches.push({
              personId: face.personId.toString(),
              confidence: face.confidence
            });
          }
        }
      }
      
      logger.info(`Found ${matches.length} matches`);
      return matches;
      
    } catch (error) {
      logger.error('Luxand identify error:', error.response?.data || error.message);
      await this.logUsage('identify', false, null, eventId);
      throw error;
    }
  }

  /**
   * Delete person from Luxand cloud
   * DELETE /face/{personId}
   */
  async deletePerson(personId) {
    try {
      await axios.delete(
        `${this.baseUrl}/face/${personId}`,
        { headers: this.createHeaders() }
      );
      logger.info(`Deleted person ${personId} from Luxand`);
    } catch (error) {
      logger.error(`Failed to delete person ${personId}:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Log API usage
   */
  async logUsage(action, success, photoId, eventId) {
    try {
      await prisma.apiUsageLog.create({
        data: {
          service: 'luxand',
          action,
          success,
          photoId: photoId || null,
          eventId: eventId || null
        }
      });
    } catch (error) {
      logger.error('Failed to log Luxand usage:', error.message);
    }
  }

  /**
   * Get account info
   */
  async getAccountInfo() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/account/info`,
        { headers: this.createHeaders() }
      );
      return response.data;
    } catch (error) {
      logger.error('Failed to get Luxand account info:', error.message);
      return null;
    }
  }
}

module.exports = new LuxandService();
