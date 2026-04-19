/**
 * Face++ (Megvii) Cloud API Service
 * Wrapper for Face++ face recognition API
 * 
 * Free Tier: 10,000 API calls/month
 * Docs: https://console.faceplusplus.com/documents/4888373d-6388-4d02-acb1-f1fc62cfa59c
 * 
 * Endpoints:
 * - POST /face/v3/detect - Detect faces in image
 * - POST /face/v3/faceprint/create - Create faceprint (enrollment)
 * - POST /face/v3/faceprint/search - Search for matching faceprint
 * - POST /face/v3/faceset/create - Create face set
 * - POST /face/v3/faceset/addface - Add face to face set
 * - POST /face/v3/faceset/removeface - Remove face from face set
 * 
 * Authentication: api_key + api_secret
 * Base URL: https://api-us.faceplusplus.com
 */

const axios = require('axios');
const FormData = require('form-data');
const prisma = require('../config/database');
const logger = require('../utils/logger');

class FacePlusPlusService {
  constructor() {
    this.apiKey = process.env.FACEPLUSPLUS_API_KEY;
    this.apiSecret = process.env.FACEPLUSPLUS_API_SECRET;
    // Face++ US endpoint (for bennyekop's account)
    this.baseUrl = process.env.FACEPLUSPLUS_API_URL || 'https://api-us.faceplusplus.com/facepp/v3';
    this.enabled = process.env.FACEPLUSPLUS_ENABLED === 'true';
    this.dailyLimit = parseInt(process.env.FACEPLUSPLUS_DAILY_LIMIT) || 500;
  }

  /**
   * Check if Face++ is enabled and within limits
   */
  async canUseFacePlusPlus() {
    if (!this.enabled || !this.apiKey || !this.apiSecret) {
      logger.info('Face++ not enabled or missing credentials');
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const usage = await prisma.apiUsageLog.count({
      where: { service: 'faceplusplus', timestamp: { gte: today } }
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
      where: { service: 'faceplusplus', timestamp: { gte: today } }
    });

    return {
      today: usage,
      limit: this.dailyLimit,
      remaining: Math.max(0, this.dailyLimit - usage)
    };
  }

  /**
   * Test Face++ API connection
   */
  async testConnection() {
    try {
      const formData = new FormData();
      formData.append('api_key', this.apiKey);
      formData.append('api_secret', this.apiSecret);
      // Use a reliable test image URL
      formData.append('image_url', 'https://raw.githubusercontent.com/ageitgey/face_recognition/master/examples/examples/obama.jpg');

      const response = await axios.post(
        `${this.baseUrl}/detect`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 10000
        }
      );

      return {
        success: true,
        message: '✅ Face++ API connection successful',
        facesDetected: response.data.faces?.length || 0,
        details: response.data
      };
    } catch (error) {
      logger.error('Face++ test connection error:', error.response?.data || error.message);
      return {
        success: false,
        message: '❌ ' + (error.response?.data?.error_message || error.message || 'Connection failed')
      };
    }
  }

  /**
   * Detect faces in an image
   * Returns face tokens that can be used for enrollment
   */
  async detectFaces(imageBuffer) {
    try {
      const formData = new FormData();
      formData.append('api_key', this.apiKey);
      formData.append('api_secret', this.apiSecret);
      formData.append('image_file', imageBuffer, {
        filename: 'image.jpg',
        contentType: 'image/jpeg'
      });
      formData.append('return_attributes', 'gender,age,emotion');
      formData.append('return_face_token', '1');

      const response = await axios.post(
        `${this.baseUrl}/detect`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000,
          maxContentLength: 10 * 1024 * 1024
        }
      );

      await this.logUsage('detect', true, null, null);

      const faces = response.data.faces || [];
      logger.info(`Face++ detected ${faces.length} face(s)`);

      return faces.map(face => ({
        faceToken: face.face_token,
        attributes: face.attributes,
        rectangle: face.face_rectangle
      }));
    } catch (error) {
      logger.error('Face++ detect faces error:', error.response?.data || error.message);
      await this.logUsage('detect', false, null, null);
      throw error;
    }
  }

  /**
   * Enroll faces to Face++ FaceSet
   * Creates a FaceSet per event and adds faces to it
   * Returns face tokens for each detected face
   */
  async enrollFaces(imageBuffer, photoId, eventId) {
    logger.info(`[FACE++] Starting enrollFaces for photo ${photoId}, eventId=${eventId}`);

    try {
      const sharp = require('sharp');

      // Resize and optimize image for Face++ API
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

      logger.info(`[FACE++] Photo ${photoId}: Resized from ${imageBuffer.length} to ${resizedBuffer.length} bytes`);

      const faceSetId = `event_${eventId}`;

      // Step 1: Detect faces and get face tokens
      const detectFormData = new FormData();
      detectFormData.append('api_key', this.apiKey);
      detectFormData.append('api_secret', this.apiSecret);
      detectFormData.append('image_file', resizedBuffer, {
        filename: `photo_${photoId}.jpg`,
        contentType: 'image/jpeg'
      });
      detectFormData.append('return_face_token', '1');

      logger.info(`[FACE++] Photo ${photoId}: Detecting faces...`);

      const detectResponse = await axios.post(
        `${this.baseUrl}/detect`,
        detectFormData,
        {
          headers: detectFormData.getHeaders(),
          timeout: 30000,
          maxContentLength: 10 * 1024 * 1024
        }
      );

      const faces = detectResponse.data.faces || [];
      logger.info(`[FACE++] Photo ${photoId}: Detected ${faces.length} face(s)`);

      if (faces.length === 0) {
        logger.warn(`[FACE++] Photo ${photoId}: No faces detected`);
        await this.logUsage('enroll', true, photoId, eventId);
        return [];
      }

      // Extract face tokens
      const faceTokens = faces.map(f => f.face_token);

      // Step 2: Create FaceSet if it doesn't exist
      try {
        const createFaceSetData = new FormData();
        createFaceSetData.append('api_key', this.apiKey);
        createFaceSetData.append('api_secret', this.apiSecret);
        createFaceSetData.append('outer_id', faceSetId);
        createFaceSetData.append('display_name', `Event ${eventId}`);

        await axios.post(
          `${this.baseUrl}/faceset/create`,
          createFaceSetData,
          {
            headers: createFaceSetData.getHeaders(),
            timeout: 10000
          }
        );
        logger.info(`[FACE++] Created FaceSet: ${faceSetId}`);
      } catch (err) {
        // FaceSet might already exist, which is fine
        if (err.response?.data?.error_code !== 170003) { // 170003 = FaceSet already exists
          logger.warn(`[FACE++] FaceSet creation note:`, err.response?.data);
        }
      }

      // Step 3: Add faces to FaceSet
      const addFaceData = new FormData();
      addFaceData.append('api_key', this.apiKey);
      addFaceData.append('api_secret', this.apiSecret);
      addFaceData.append('faceset_id', faceSetId);
      addFaceData.append('face_tokens', faceTokens.join(','));

      logger.info(`[FACE++] Photo ${photoId}: Adding ${faceTokens.length} face(s) to FaceSet...`);

      const addResponse = await axios.post(
        `${this.baseUrl}/faceset/addface`,
        addFaceData,
        {
          headers: addFaceData.getHeaders(),
          timeout: 10000
        }
      );

      await this.logUsage('enroll', true, photoId, eventId);

      logger.info(`[FACE++] Photo ${photoId}: ✅ Enrolled ${faceTokens.length} face(s) to FaceSet ${faceSetId}`);

      // Return face tokens (Face++ uses tokens instead of personIds)
      return faceTokens;

    } catch (error) {
      logger.error(`[FACE++] Photo ${photoId}: ❌ Enrollment error:`, {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });

      await this.logUsage('enroll', false, photoId, eventId);

      // Return empty array on error (will trigger CPU fallback in hybrid mode)
      return [];
    }
  }

  /**
   * Search for matching faces in a FaceSet
   * Used for guest selfie matching
   */
  async searchFaces(imageBuffer, eventId, maxResults = 5) {
    try {
      const faceSetId = `event_${eventId}`;

      // Step 1: Detect face in selfie
      const detectFormData = new FormData();
      detectFormData.append('api_key', this.apiKey);
      detectFormData.append('api_secret', this.apiSecret);
      detectFormData.append('image_file', imageBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg'
      });
      detectFormData.append('return_face_token', '0');

      const detectResponse = await axios.post(
        `${this.baseUrl}/face/v3/detect`,
        detectFormData,
        {
          headers: detectFormData.getHeaders(),
          timeout: 30000
        }
      );

      const faces = detectResponse.data.faces || [];
      if (faces.length === 0) {
        logger.warn('Face++ search: No face detected in selfie');
        return [];
      }

      const faceToken = faces[0].face_token;

      // Step 2: Search for matching faces in FaceSet
      const searchFormData = new FormData();
      searchFormData.append('api_key', this.apiKey);
      searchFormData.append('api_secret', this.apiSecret);
      searchFormData.append('faceset_id', faceSetId);
      searchFormData.append('face_token', faceToken);
      searchFormData.append('result_count', maxResults.toString());

      const searchResponse = await axios.post(
        `${this.baseUrl}/face/v3/faceprint/search`,
        searchFormData,
        {
          headers: searchFormData.getHeaders(),
          timeout: 30000
        }
      );

      await this.logUsage('search', true, null, eventId);

      const results = searchResponse.data.results || [];
      logger.info(`Face++ search: Found ${results.length} match(es)`);

      // Return matches with confidence scores
      return results.map(match => ({
        faceToken: match.face_token,
        confidence: match.confidence,
        personId: match.face_token // Use faceToken as personId for consistency
      }));

    } catch (error) {
      logger.error('Face++ search error:', error.response?.data || error.message);
      await this.logUsage('search', false, null, eventId);
      throw error;
    }
  }

  /**
   * Remove face from FaceSet (when deleting photos)
   */
  async removeFace(faceToken, eventId) {
    try {
      const faceSetId = `event_${eventId}`;

      const formData = new FormData();
      formData.append('api_key', this.apiKey);
      formData.append('api_secret', this.apiSecret);
      formData.append('faceset_id', faceSetId);
      formData.append('face_tokens', faceToken);

      await axios.post(
        `${this.baseUrl}/face/v3/faceset/removeface`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 10000
        }
      );

      logger.info(`Face++: Removed face ${faceToken} from FaceSet ${faceSetId}`);
    } catch (error) {
      logger.error('Face++ remove face error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Delete FaceSet (when deleting event)
   */
  async deleteFaceSet(eventId) {
    try {
      const faceSetId = `event_${eventId}`;

      const formData = new FormData();
      formData.append('api_key', this.apiKey);
      formData.append('api_secret', this.apiSecret);
      formData.append('faceset_id', faceSetId);

      await axios.post(
        `${this.baseUrl}/face/v3/faceset/delete`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 10000
        }
      );

      logger.info(`Face++: Deleted FaceSet ${faceSetId}`);
    } catch (error) {
      logger.error('Face++ delete FaceSet error:', error.response?.data || error.message);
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
          service: 'faceplusplus',
          action,
          success,
          photoId: photoId || null,
          eventId: eventId || null
        }
      });
    } catch (error) {
      logger.error('Failed to log Face++ usage:', error.message);
    }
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

    const facePlusPlusUsage = usage.filter(u => u.service === 'faceplusplus');
    const facePlusPlusTotal = facePlusPlusUsage.reduce((sum, u) => sum + u._count, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayFacePlusPlusUsage = await prisma.apiUsageLog.count({
      where: { service: 'faceplusplus', timestamp: { gte: today } }
    });

    return {
      totalCalls,
      successCalls,
      failedCalls: totalCalls - successCalls,
      successRate: totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(2) : '0',
      breakdown: usage,
      faceplusplus: {
        total: facePlusPlusTotal,
        today: todayFacePlusPlusUsage,
        limit: this.dailyLimit,
        remaining: Math.max(0, this.dailyLimit - todayFacePlusPlusUsage)
      }
    };
  }
}

module.exports = new FacePlusPlusService();
