/**
 * Photo Processing Worker
 * BullMQ worker for face detection with S3 support
 * Supports: CPU, AWS Rekognition, Face++, Hybrid
 */

require('dotenv').config();

const tf = require('@tensorflow/tfjs-node');
const faceApi = require('@vladmandic/face-api');
const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const path = require('path');
const fs = require('fs').promises;
const sharp = require('sharp');
const prisma = require('../config/database');
const logger = require('../utils/logger');
const s3Service = require('../services/s3.service');
const awsService = require('../services/aws.service');

const WORKER_CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY) || 1;
let FACE_THRESHOLD = parseFloat(process.env.FACE_DETECTION_THRESHOLD) || 0.65;

// Load threshold from settings
const { loadSettings } = require('../middleware/upload');
loadSettings().then(settings => {
  FACE_THRESHOLD = settings.faceRecognition?.detectionThreshold || 0.65;
  logger.info(`Worker face detection threshold loaded: ${FACE_THRESHOLD}`);
}).catch(err => {
  logger.error('Failed to load worker settings:', err);
});

// Redis connection for worker
const connection = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
});

// Model path
const MODEL_PATH = path.join(__dirname, '../../node_modules/@vladmandic/face-api/model');

// Track loaded models
let modelsLoaded = false;

/**
 * Load face-api models optimized for CPU
 */
const loadModels = async () => {
  if (modelsLoaded) return;

  try {
    logger.info('Loading face detection models...');

    // Use TinyFaceDetector for faster CPU processing
    await faceApi.nets.tinyFaceDetector.loadFromDisk(MODEL_PATH);
    await faceApi.nets.faceLandmark68Net.loadFromDisk(MODEL_PATH);
    await faceApi.nets.faceRecognitionNet.loadFromDisk(MODEL_PATH);

    modelsLoaded = true;
    logger.info('Face detection models loaded successfully');
  } catch (error) {
    logger.error('Failed to load face models:', error.message);
    throw error;
  }
};

/**
 * Download image from S3 or local
 */
const getImageBuffer = async (url, isS3) => {
  try {
    if (isS3 && s3Service.enabled) {
      logger.info(`Downloading from S3: ${url}`);
      const buffer = await s3Service.downloadPhoto(url);
      logger.info(`S3 download successful: ${buffer.length} bytes`);
      return buffer;
    } else {
      // Local file
      const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
      const relativePath = url.replace(/^\/uploads\//, '');
      const fullPath = path.join(uploadsPath, relativePath);
      logger.info(`Reading from local: ${fullPath}`);
      await fs.access(fullPath);
      const buffer = await fs.readFile(fullPath);
      logger.info(`Local read successful: ${buffer.length} bytes`);
      return buffer;
    }
  } catch (error) {
    logger.error(`Failed to get image buffer:`, error.message);
    throw error;
  }
};

/**
 * Get image for AWS Rekognition (can use S3 URL directly)
 */
const getImageForAWS = async (url, isS3) => {
  try {
    // If using S3, we can pass S3 URL directly to AWS (more efficient)
    // But for consistency, we'll download and re-upload logic is same
    if (isS3 && s3Service.enabled) {
      logger.info(`[AWS] Using S3 object: ${url}`);
      // Download from S3 (AWS SDK can also reference S3 objects directly)
      const buffer = await s3Service.downloadPhoto(url);
      logger.info(`[AWS] S3 buffer: ${buffer.length} bytes`);
      return buffer;
    } else {
      // Local file - read and send to AWS
      const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
      const relativePath = url.replace(/^\/uploads\//, '');
      const fullPath = path.join(uploadsPath, relativePath);
      logger.info(`[AWS] Reading local: ${fullPath}`);
      await fs.access(fullPath);
      const buffer = await fs.readFile(fullPath);
      logger.info(`[AWS] Local buffer: ${buffer.length} bytes`);
      return buffer;
    }
  } catch (error) {
    logger.error(`Failed to get image for AWS:`, error.message);
    throw error;
  }
};

/**
 * Process a single photo for face detection
 */
const processPhoto = async (photoId, url, eventId, isS3 = false) => {
  logger.info(`[PHOTO ${photoId}] Starting processing. S3: ${isS3}, Provider: will check event`);

  // Fetch event to get faceRecognitionProvider setting
  let provider = 'cpu'; // default
  try {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { faceRecognitionProvider: true }
    });
    if (event) {
      provider = event.faceRecognitionProvider || 'cpu';
      logger.info(`[PHOTO ${photoId}] Event provider: ${provider}`);
    }
  } catch (err) {
    logger.error(`[PHOTO ${photoId}] Failed to load event settings:`, err.message);
  }

  // Update status to processing
  await prisma.photo.update({
    where: { id: photoId },
    data: { status: 'PROCESSING' },
  });

  try {
    // Fetch event to determine provider FIRST (optimization)
    let provider = 'cpu';
    try {
      const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { faceRecognitionProvider: true, name: true }
      });
      if (event) {
        provider = event.faceRecognitionProvider || 'cpu';
        console.log(`\n========================================`);
        console.log(`[PHOTO ${photoId}] 📷 EVENT: ${event.name || eventId}`);
        console.log(`[PHOTO ${photoId}] ⚙️  SELECTED PROVIDER: ${provider.toUpperCase()}`);
        console.log(`[PHOTO ${photoId}] 📍 S3 Enabled: ${s3Service.enabled ? 'YES' : 'NO'}`);
        console.log(`========================================\n`);
        logger.info(`[PHOTO ${photoId}] Event provider: ${provider}`);
      }
    } catch (err) {
      logger.error(`[PHOTO ${photoId}] Failed to load event settings:`, err.message);
    }

    // OPTIMIZATION: Only download image if using CPU or as fallback
    // AWS can process from S3 directly without full download
    let resizedImageBuffer = null;
    const shouldDownloadForCPU = (provider === 'cpu') || (provider === 'hybrid');
    
    if (shouldDownloadForCPU) {
      const imageBuffer = await getImageBuffer(url, isS3);
      resizedImageBuffer = await sharp(imageBuffer)
        .resize(640, null, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer();
      logger.info(`[PHOTO ${photoId}] Pre-loaded for CPU: ${resizedImageBuffer.length} bytes`);
    } else {
      logger.info(`[PHOTO ${photoId}] Skipping initial download (using ${provider})`);
    }

    // Track processing results
    let descriptors = [];
    let luxandPersonIds = [];
    let faceTokens = [];
    let awsFaceRecords = [];
    let processingService = 'cpu';

    // ============================================
    // PROCESSING MODES: cpu | aws | luxand | hybrid
    // ============================================

    // AWS REKOGNITION MODE - Optimized: Can process directly from S3
    const useAWS = provider === 'aws' &&
                   process.env.AWS_REKOGNITION_ENABLED === 'true' &&
                   process.env.AWS_ACCESS_KEY_ID &&
                   process.env.AWS_SECRET_ACCESS_KEY;

    if (useAWS) {
      logger.info(`[PHOTO ${photoId}] 🔄 Using AWS Rekognition (S3-optimized)...`);
      try {
        // Get image optimized for AWS (can use S3 directly)
        const awsImageBuffer = await getImageForAWS(url, isS3);
        awsFaceRecords = await awsService.enrollFaces(awsImageBuffer, photoId, eventId);

        if (awsFaceRecords.length > 0) {
          processingService = 'aws';
          logger.info(`[PHOTO ${photoId}] ✅ AWS SUCCESS - enrolled ${awsFaceRecords.length} face(s)`);
        } else {
          logger.warn(`[PHOTO ${photoId}] ⚠️ AWS returned 0 faces`);
        }
      } catch (awsError) {
        logger.error(`[PHOTO ${photoId}] ❌ AWS enrollment FAILED:`, awsError.message);
      }
    }

    // FACE++ MODE
    const useFacePlusPlus = provider === 'faceplusplus' &&
                            process.env.FACEPLUSPLUS_ENABLED === 'true' &&
                            process.env.FACEPLUSPLUS_API_KEY &&
                            process.env.FACEPLUSPLUS_API_SECRET;

    if (useFacePlusPlus && !useAWS) {
      logger.info(`[PHOTO ${photoId}] 🔄 Using Face++...`);
      try {
        const facePlusPlusService = require('../services/faceplusplus.service');
        faceTokens = await facePlusPlusService.enrollFaces(resizedImageBuffer, photoId, eventId);

        if (faceTokens.length > 0) {
          processingService = 'faceplusplus';
          logger.info(`[PHOTO ${photoId}] ✅ Face++ SUCCESS - enrolled ${faceTokens.length} face(s)`);
        } else {
          logger.warn(`[PHOTO ${photoId}] ⚠️ Face++ returned 0 faces`);
        }
      } catch (facePlusPlusError) {
        logger.error(`[PHOTO ${photoId}] ❌ Face++ enrollment FAILED:`, facePlusPlusError.message);
      }
    }

    // LUXAND MODE
    const useLuxand = (provider === 'luxand' || provider === 'hybrid') &&
                      process.env.LUXAND_ENABLED === 'true' &&
                      process.env.LUXAND_API_KEY;

    if (useLuxand && !useAWS && !useFacePlusPlus) {
      logger.info(`[PHOTO ${photoId}] 🔄 Using Luxand...`);
      try {
        const luxandService = require('../services/luxand.service');
        luxandPersonIds = await luxandService.enrollFaces(resizedImageBuffer, photoId, eventId);

        if (luxandPersonIds.length > 0) {
          processingService = 'luxand';
          logger.info(`[PHOTO ${photoId}] ✅ Luxand SUCCESS - enrolled ${luxandPersonIds.length} face(s)`);
        } else {
          logger.warn(`[PHOTO ${photoId}] ⚠️ Luxand returned 0 faces`);
        }
      } catch (luxandError) {
        logger.error(`[PHOTO ${photoId}] ❌ Luxand enrollment FAILED:`, luxandError.message);
      }
    }

    // CPU MODE (fallback or primary) - Only download if needed
    const useCPU = (provider === 'cpu') ||
                   (provider === 'hybrid' && luxandPersonIds.length === 0 && faceTokens.length === 0 && awsFaceRecords.length === 0) ||
                   (useAWS && awsFaceRecords.length === 0) ||
                   (useFacePlusPlus && faceTokens.length === 0);

    if (useCPU) {
      logger.info(`[PHOTO ${photoId}] 🔧 Using CPU processing...`);

      // Only download image if we haven't already (for CPU fallback)
      let cpuImageBuffer = resizedImageBuffer;
      if (!cpuImageBuffer) {
        cpuImageBuffer = await getImageBuffer(url, isS3);
        cpuImageBuffer = await sharp(cpuImageBuffer)
          .resize(640, null, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toBuffer();
      }

      if (!modelsLoaded) {
        await loadModels();
      }

      const imageTensor = tf.node.decodeImage(cpuImageBuffer, 3);

      const detections = await faceApi
        .detectAllFaces(imageTensor, new faceApi.TinyFaceDetectorOptions({
          scoreThreshold: 0.5,
        }))
        .withFaceLandmarks()
        .withFaceDescriptors();

      imageTensor.dispose();

      if (detections.length > 0) {
        descriptors = detections.map(d => Array.from(d.descriptor));
        logger.info(`[PHOTO ${photoId}] CPU detected ${detections.length} face(s)`);

        if (processingService === 'cpu') {
          processingService = 'cpu';
        }
      } else {
        logger.warn(`[PHOTO ${photoId}] No faces detected (CPU)`);
      }
    }

    // Store results in database
    const updateData = {
      status: 'PROCESSED',
      processingService: processingService,
    };

    if (descriptors.length > 0) {
      updateData.faceDescriptors = JSON.stringify(descriptors);
    }

    if (faceTokens.length > 0) {
      updateData.faceTokens = JSON.stringify(faceTokens);
    }

    if (awsFaceRecords.length > 0) {
      updateData.faceTokens = JSON.stringify(awsFaceRecords);
    }

    if (luxandPersonIds.length > 0) {
      updateData.luxandPersonIds = JSON.stringify(luxandPersonIds);
      updateData.luxandApiCalls = luxandPersonIds.length;
    }

    logger.info(`[PHOTO ${photoId}] Saving: service=${processingService}, aws=${awsFaceRecords.length}, cpu=${descriptors.length}`);

    await prisma.photo.update({
      where: { id: photoId },
      data: updateData,
    });

    return {
      photoId,
      facesDetected: descriptors.length + luxandPersonIds.length + faceTokens.length + awsFaceRecords.length,
      service: processingService
    };

  } catch (error) {
    logger.error(`[PHOTO ${photoId}] ❌ Processing FAILED:`, {
      message: error.message,
      stack: error.stack,
    });

    await prisma.photo.update({
      where: { id: photoId },
      data: { status: 'FAILED' },
    });

    throw error;
  }
};

/**
 * Create and start the worker
 */
const startWorker = async () => {
  try {
    // Load models before starting worker
    await loadModels();

    const worker = new Worker(
      'photo-processing',
      async (job) => {
        const { photoId, url, eventId, isS3 } = job.data;
        logger.info(`[JOB ${job.id}] Processing photo ${photoId}, event ${eventId}, S3: ${isS3}`);

        const result = await processPhoto(photoId, url, eventId, isS3);

        logger.info(`[JOB ${job.id}] Completed: ${result.facesDetected} faces, service: ${result.service}`);

        return result;
      },
      {
        connection,
        concurrency: WORKER_CONCURRENCY,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 3000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
          timeout: 120000, // 2 minute timeout per photo
        },
        limiter: {
          max: 2, // Max 2 jobs
          duration: 10000, // per 10 seconds
        },
      }
    );

    worker.on('completed', (job, result) => {
      logger.info(`✅ Job ${job.id} completed:`, result);
    });

    worker.on('failed', (job, err) => {
      logger.error(`❌ Job ${job?.id} failed:`, err.message);
    });

    worker.on('error', (err) => {
      logger.error(`Worker error:`, err);
    });

    logger.info(`🤖 Photo worker started! Concurrency: ${WORKER_CONCURRENCY}, S3: ${s3Service.enabled}`);

    return worker;
  } catch (error) {
    logger.error('Failed to start worker:', error);
    process.exit(1);
  }
};

// Start worker if this file is run directly
if (require.main === module) {
  startWorker();

  // Graceful shutdown
  process.on('SIGINT', async () => {
    logger.info('Shutting down worker...');
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    logger.info('Shutting down worker...');
    process.exit(0);
  });
}

module.exports = { startWorker, processPhoto };
