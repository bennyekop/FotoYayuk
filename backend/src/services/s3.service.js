/**
 * AWS S3 Service
 * Handles photo storage and retrieval from S3
 */
const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class S3Service {
  constructor() {
    this.enabled = process.env.S3_ENABLED === 'true';
    this.bucketName = process.env.S3_BUCKET_NAME;
    this.region = process.env.S3_REGION || 'ap-southeast-1';
    
    if (this.enabled && this.bucketName) {
      // Configure S3 client
      this.s3 = new AWS.S3({
        accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY,
        region: this.region
      });
      
      logger.info(`S3 storage enabled: bucket=${this.bucketName}, region=${this.region}`);
    } else {
      logger.info('S3 storage disabled - using local storage');
    }
  }

  /**
   * Upload photo to S3
   * @param {Buffer} fileBuffer - Image buffer
   * @param {string} fileName - Original file name
   * @param {string} eventId - Event ID for organization
   * @returns {Promise<string>} - S3 URL
   */
  async uploadPhoto(fileBuffer, fileName, eventId) {
    if (!this.enabled) {
      throw new Error('S3 storage is not enabled');
    }

    try {
      // Generate unique key
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const fileExt = path.extname(fileName);
      const key = `events/${eventId}/photos/${timestamp}-${randomString}${fileExt}`;

      const uploadParams = {
        Bucket: this.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: this.getContentType(fileExt),
        ACL: 'private', // Keep photos private, access via signed URLs
        Metadata: {
          eventId,
          uploadedAt: new Date().toISOString()
        }
      };

      logger.info(`Uploading to S3: ${key}`);
      
      const result = await this.s3.upload(uploadParams).promise();
      
      logger.info(`Upload successful: ${result.Location}`);
      
      // Return S3 key (not full URL, we'll generate signed URLs when needed)
      return {
        key,
        url: result.Location,
        bucket: this.bucketName
      };
    } catch (error) {
      logger.error('S3 upload error:', error.message);
      throw error;
    }
  }

  /**
   * Download photo from S3
   * @param {string} key - S3 object key
   * @returns {Promise<Buffer>} - File buffer
   */
  async downloadPhoto(key) {
    if (!this.enabled) {
      throw new Error('S3 storage is not enabled');
    }

    try {
      const params = {
        Bucket: this.bucketName,
        Key: key
      };

      const result = await this.s3.getObject(params).promise();
      return result.Body;
    } catch (error) {
      logger.error('S3 download error:', error.message);
      throw error;
    }
  }

  /**
   * Generate signed URL for private photo access
   * @param {string} key - S3 object key
   * @param {number} expiresIn - Expiry in seconds (default: 1 hour)
   * @returns {string} - Signed URL
   */
  generateSignedUrl(key, expiresIn = 3600) {
    if (!this.enabled) {
      return null;
    }

    try {
      const params = {
        Bucket: this.bucketName,
        Key: key,
        Expires: expiresIn
      };

      const url = this.s3.getSignedUrl('getObject', params);
      logger.debug(`Generated signed URL for ${key}, expires in ${expiresIn}s`);
      
      return url;
    } catch (error) {
      logger.error('Signed URL generation error:', error.message);
      throw error;
    }
  }

  /**
   * Delete photo from S3
   * @param {string} key - S3 object key
   */
  async deletePhoto(key) {
    if (!this.enabled) {
      return;
    }

    try {
      const params = {
        Bucket: this.bucketName,
        Key: key
      };

      await this.s3.deleteObject(params).promise();
      logger.info(`Deleted S3 object: ${key}`);
    } catch (error) {
      logger.error('S3 delete error:', error.message);
      throw error;
    }
  }

  /**
   * Upload photo to local storage (fallback)
   * @param {Buffer} fileBuffer
   * @param {string} fileName
   * @param {string} eventId
   * @returns {Promise<string>} - Local path
   */
  async uploadToLocal(fileBuffer, fileName, eventId) {
    const uploadsPath = process.env.UPLOADS_PATH || './uploads';
    const photosPath = path.join(uploadsPath, 'photos');
    
    // Ensure directory exists
    await fs.promises.mkdir(photosPath, { recursive: true });
    
    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExt = path.extname(fileName);
    const localFileName = `${timestamp}-${randomString}${fileExt}`;
    const localPath = path.join(photosPath, localFileName);
    
    // Save file
    await fs.promises.writeFile(localPath, fileBuffer);
    
    logger.info(`Saved to local storage: ${localPath}`);
    
    return {
      key: `/uploads/photos/${localFileName}`,
      url: `/uploads/photos/${localFileName}`,
      localPath
    };
  }

  /**
   * Get content type based on file extension
   */
  getContentType(ext) {
    const types = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    return types[ext.toLowerCase()] || 'application/octet-stream';
  }

  /**
   * Test S3 connection
   */
  async testConnection() {
    if (!this.enabled) {
      return {
        success: false,
        message: 'S3 storage is not enabled'
      };
    }

    try {
      // Check if bucket exists and is accessible
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      
      return {
        success: true,
        message: `✅ S3 bucket "${this.bucketName}" is accessible`,
        bucket: this.bucketName,
        region: this.region
      };
    } catch (error) {
      return {
        success: false,
        message: `❌ S3 connection failed: ${error.message}`,
        error: error.code
      };
    }
  }
}

module.exports = new S3Service();
