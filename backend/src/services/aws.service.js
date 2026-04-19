/**
 * AWS Rekognition Service
 * Wrapper for AWS Rekognition face detection and matching
 * 
 * Free Tier: 5,000 images/month (first 12 months)
 * Docs: https://docs.aws.amazon.com/rekognition/latest/dg/what-is.html
 * 
 * Endpoints:
 * - DetectFaces - Detect faces in image
 * - IndexFaces - Add faces to collection
 * - SearchFacesByImage - Find matching faces
 * - CreateCollection - Create face collection
 * - DeleteCollection - Delete face collection
 */

const AWS = require('aws-sdk');
const prisma = require('../config/database');
const logger = require('../utils/logger');

class AWSRekognitionService {
  constructor() {
    this.enabled = process.env.AWS_REKOGNITION_ENABLED === 'true';
    this.accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    this.secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    this.region = process.env.AWS_REGION || 'ap-southeast-1'; // Singapore (closest to Indonesia)
    this.dailyLimit = parseInt(process.env.AWS_DAILY_LIMIT) || 500;
    
    // Initialize AWS Rekognition client
    if (this.enabled && this.accessKeyId && this.secretAccessKey) {
      AWS.config.update({
        accessKeyId: this.accessKeyId,
        secretAccessKey: this.secretAccessKey,
        region: this.region
      });
      this.rekognition = new AWS.Rekognition();
      logger.info(`AWS Rekognition initialized for region: ${this.region}`);
    } else {
      logger.warn('AWS Rekognition not fully configured');
    }
  }

  /**
   * Check if AWS Rekognition is enabled and within limits
   */
  async canUseAWS() {
    if (!this.enabled || !this.accessKeyId || !this.secretAccessKey) {
      logger.info('AWS Rekognition not enabled or missing credentials');
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const usage = await prisma.apiUsageLog.count({
      where: { service: 'aws', timestamp: { gte: today } }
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
      where: { service: 'aws', timestamp: { gte: today } }
    });

    return {
      today: usage,
      limit: this.dailyLimit,
      remaining: Math.max(0, this.dailyLimit - usage),
      freeTierLimit: 5000,
      freeTierRemaining: Math.max(0, 5000 - usage)
    };
  }

  /**
   * Test AWS Rekognition connection
   */
  async testConnection() {
    try {
      const params = {
        Image: {
          Bytes: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
        }
      };

      const response = await this.rekognition.detectFaces(params).promise();
      
      return {
        success: true,
        message: '✅ AWS Rekognition connection successful',
        region: this.region,
        details: response
      };
    } catch (error) {
      logger.error('AWS Rekognition test connection error:', error.message);
      return {
        success: false,
        message: '❌ ' + (error.message || 'Connection failed')
      };
    }
  }

  /**
   * Detect faces in an image
   * Returns face details including bounding box, landmarks, etc.
   */
  async detectFaces(imageBuffer) {
    try {
      const params = {
        Image: {
          Bytes: imageBuffer
        },
        Attributes: ['ALL'] // Get all facial attributes
      };

      const response = await this.rekognition.detectFaces(params).promise();
      
      await this.logUsage('detect', true, null, null);

      const faces = response.FaceDetails || [];
      logger.info(`AWS detected ${faces.length} face(s)`);

      return faces.map(face => ({
        boundingBox: face.BoundingBox,
        confidence: face.Confidence,
        landmarks: face.Landmarks,
        pose: face.Pose,
        quality: face.Quality,
        ageRange: face.AgeRange,
        gender: face.Gender,
        emotions: face.Emotions
      }));
    } catch (error) {
      logger.error('AWS detect faces error:', error.message);
      await this.logUsage('detect', false, null, null);
      throw error;
    }
  }

  /**
   * Create a collection for an event
   * Collections organize faces by event
   */
  async createCollection(eventId) {
    try {
      const collectionId = `face-gallery-event-${eventId}`;
      
      const params = {
        CollectionId: collectionId
      };

      try {
        await this.rekognition.createCollection(params).promise();
        logger.info(`AWS created collection: ${collectionId}`);
      } catch (err) {
        if (err.code !== 'ResourceAlreadyExistsException') {
          throw err;
        }
        logger.info(`AWS collection already exists: ${collectionId}`);
      }

      return collectionId;
    } catch (error) {
      logger.error('AWS create collection error:', error.message);
      throw error;
    }
  }

  /**
   * Enroll faces to AWS Rekognition collection
   * Returns face IDs for each detected face
   */
  async enrollFaces(imageBuffer, photoId, eventId) {
    logger.info(`[AWS] Starting enrollFaces for photo ${photoId}, eventId=${eventId}`);

    try {
      const sharp = require('sharp');

      // Resize and optimize image for AWS Rekognition
      const resizedBuffer = await sharp(imageBuffer)
        .resize(1024, null, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({
          quality: 90,
          progressive: true
        })
        .toBuffer();

      logger.info(`[AWS] Photo ${photoId}: Resized from ${imageBuffer.length} to ${resizedBuffer.length} bytes`);

      // Ensure collection exists
      const collectionId = `face-gallery-event-${eventId}`;
      await this.createCollection(eventId);

      // Index faces in the image
      const params = {
        CollectionId: collectionId,
        Image: {
          Bytes: resizedBuffer
        },
        ExternalImageId: `photo-${photoId}`,
        DetectionAttributes: ['ALL']
      };

      logger.info(`[AWS] Photo ${photoId}: Indexing faces in collection ${collectionId}...`);

      const response = await this.rekognition.indexFaces(params).promise();

      await this.logUsage('enroll', true, photoId, eventId);

      // Extract face records
      const faceRecords = response.FaceRecords || [];
      const faceIds = faceRecords.map(record => record.Face.FaceId);

      logger.info(`[AWS] Photo ${photoId}: Indexed ${faceRecords.length} face(s)`);

      if (faceRecords.length > 0) {
        faceRecords.forEach(record => {
          logger.info(`[AWS] Photo ${photoId}: ✅ Face indexed with FaceId: ${record.Face.FaceId}, Confidence: ${record.Face.Confidence.toFixed(2)}%`);
        });
      } else {
        logger.warn(`[AWS] Photo ${photoId}: No faces detected`);
      }

      return faceIds;

    } catch (error) {
      logger.error(`[AWS] Photo ${photoId}: ❌ Enrollment error:`, {
        message: error.message,
        code: error.code,
        stack: error.stack
      });

      await this.logUsage('enroll', false, photoId, eventId);

      // Return empty array on error (will trigger CPU fallback in hybrid mode)
      return [];
    }
  }

  /**
   * Search for matching faces in a collection
   * Used for guest selfie matching
   */
  async searchFaces(imageBuffer, eventId, maxResults = 5, minConfidence = 80) {
    try {
      const collectionId = `face-gallery-event-${eventId}`;

      // Search for matching faces
      const params = {
        CollectionId: collectionId,
        Image: {
          Bytes: imageBuffer
        },
        MaxFaces: maxResults,
        FaceMatchThreshold: minConfidence
      };

      logger.info(`[AWS] Searching for faces in collection ${collectionId}...`);

      const response = await this.rekognition.searchFacesByImage(params).promise();

      await this.logUsage('search', true, null, eventId);

      const faceMatches = response.FaceMatches || [];
      logger.info(`[AWS] Found ${faceMatches.length} match(es)`);

      // Return matches with confidence scores
      return faceMatches.map(match => ({
        faceId: match.Face.FaceId,
        externalImageId: match.Face.ExternalImageId,
        confidence: match.Similarity,
        boundingBox: match.Face.BoundingBox
      }));

    } catch (error) {
      logger.error('AWS search faces error:', error.message);
      await this.logUsage('search', false, null, eventId);
      throw error;
    }
  }

  /**
   * Delete a face from collection (when deleting photos)
   */
  async deleteFace(faceId, eventId) {
    try {
      const collectionId = `face-gallery-event-${eventId}`;

      const params = {
        CollectionId: collectionId,
        FaceIds: [faceId]
      };

      await this.rekognition.deleteFaces(params).promise();
      logger.info(`AWS: Deleted face ${faceId} from collection ${collectionId}`);
    } catch (error) {
      logger.error('AWS delete face error:', error.message);
      throw error;
    }
  }

  /**
   * Delete collection (when deleting event)
   */
  async deleteCollection(eventId) {
    try {
      const collectionId = `face-gallery-event-${eventId}`;

      const params = {
        CollectionId: collectionId
      };

      await this.rekognition.deleteCollection(params).promise();
      logger.info(`AWS: Deleted collection ${collectionId}`);
    } catch (error) {
      if (error.code !== 'ResourceNotFoundException') {
        logger.error('AWS delete collection error:', error.message);
      }
      throw error;
    }
  }

  /**
   * Get collection info
   */
  async getCollectionInfo(eventId) {
    try {
      const collectionId = `face-gallery-event-${eventId}`;

      const params = {
        CollectionId: collectionId
      };

      const response = await this.rekognition.describeCollection(params).promise();
      
      return {
        collectionId,
        faceCount: response.FaceCount,
        faceModelVersion: response.FaceModelVersion
      };
    } catch (error) {
      if (error.code === 'ResourceNotFoundException') {
        return null;
      }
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
          service: 'aws',
          action,
          success,
          photoId: photoId || null,
          eventId: eventId || null
        }
      });
    } catch (error) {
      logger.error('Failed to log AWS usage:', error.message);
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

    const awsUsage = usage.filter(u => u.service === 'aws');
    const awsTotal = awsUsage.reduce((sum, u) => sum + u._count, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayAWSUsage = await prisma.apiUsageLog.count({
      where: { service: 'aws', timestamp: { gte: today } }
    });

    // Calculate free tier usage (resets monthly)
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const freeTierUsage = await prisma.apiUsageLog.count({
      where: { service: 'aws', timestamp: { gte: firstOfMonth } }
    });

    return {
      totalCalls,
      successCalls,
      failedCalls: totalCalls - successCalls,
      successRate: totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(2) : '0',
      breakdown: usage,
      aws: {
        total: awsTotal,
        today: todayAWSUsage,
        freeTier: {
          used: freeTierUsage,
          limit: 5000,
          remaining: Math.max(0, 5000 - freeTierUsage),
          resetsOn: new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString()
        }
      }
    };
  }
}

module.exports = new AWSRekognitionService();
