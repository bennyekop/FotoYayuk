/**
 * Search Controller
 * Face recognition search with multi-provider support (AWS, Luxand, CPU)
 */
const tf = require('@tensorflow/tfjs-node');
const faceApi = require('@vladmandic/face-api');
const prisma = require('../config/database');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');
const luxandService = require('../services/luxand.service');
const awsService = require('../services/aws.service');
const { loadSettings } = require('../middleware/upload');

// Face matching thresholds - loaded from settings
let FACE_THRESHOLD = 0.52;
let MIN_CONFIDENCE = 0.48;

// Load thresholds from settings on startup
loadSettings().then(settings => {
  FACE_THRESHOLD = settings.faceRecognition?.searchThreshold || 0.52;
  MIN_CONFIDENCE = 1 - FACE_THRESHOLD;
  logger.info(`Face recognition thresholds loaded: threshold=${FACE_THRESHOLD}, minConfidence=${MIN_CONFIDENCE}`);
}).catch(err => {
  logger.error('Failed to load face recognition settings:', err);
});

/**
 * Load face-api models (CPU optimized)
 */
let modelsLoaded = false;
const MODEL_PATH = '/app/node_modules/@vladmandic/face-api/model';

const loadModels = async () => {
  if (modelsLoaded) return;

  try {
    await faceApi.nets.tinyFaceDetector.loadFromDisk(MODEL_PATH);
    await faceApi.nets.faceLandmark68Net.loadFromDisk(MODEL_PATH);
    await faceApi.nets.faceRecognitionNet.loadFromDisk(MODEL_PATH);
    modelsLoaded = true;
    logger.info('Face API models loaded');
  } catch (error) {
    logger.error('Failed to load face models:', error);
    throw new AppError('Face recognition models not available', 503);
  }
};

/**
 * Calculate Euclidean distance between two descriptors
 */
const euclideanDistance = (desc1, desc2) => {
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    const diff = desc1[i] - desc2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
};

/**
 * Search photos by selfie
 * Uses Luxand Cloud API if available, falls back to CPU matching
 */
const searchBySelfie = asyncHandler(async (req, res) => {
  const { eventId, selfie } = req.body;

  logger.info('=== SEARCH REQUEST ===');
  logger.info('Event ID:', eventId);
  logger.info('Selfie length: ' + (selfie?.length || 0));
  logger.info(`Search request received for event ${eventId}`);

  if (!eventId) {
    logger.info('ERROR: Event ID missing');
    throw new AppError('Event ID is required', 400);
  }

  if (!selfie) {
    logger.info('ERROR: Selfie missing');
    throw new AppError('Selfie image is required', 400);
  }

  // Decode base64 selfie
  let imageBuffer;
  try {
    const base64Data = selfie.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
    imageBuffer = Buffer.from(base64Data, 'base64');
    logger.info('Selfie decoded, buffer size: ' + imageBuffer.length);
  } catch (error) {
    logger.info('ERROR decoding selfie:', error.message);
    throw new AppError('Invalid image format', 400);
  }

  // Get event provider setting
  let provider = 'cpu';
  try {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { faceRecognitionProvider: true }
    });
    if (event) {
      provider = event.faceRecognitionProvider || 'cpu';
      logger.info(`[SEARCH] Event ${eventId} provider: ${provider}`);
    }
  } catch (err) {
    logger.error(`[SEARCH] Failed to load event settings:`, err.message);
  }

  // Try AWS Rekognition first if enabled
  let matches = [];
  let usedAWS = false;

  const useAWS = provider === 'aws' &&
                 process.env.AWS_REKOGNITION_ENABLED === 'true' &&
                 process.env.AWS_ACCESS_KEY_ID &&
                 process.env.AWS_SECRET_ACCESS_KEY;

  logger.info(`[SEARCH] Provider setting: ${provider}`);
  logger.info(`[SEARCH] AWS enabled: ${useAWS}`);
  logger.info(`[SEARCH] AWS credentials present: ${!!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY)}`);

  if (useAWS) {
    try {
      logger.info('[SEARCH] Using AWS Rekognition for face matching...');

      // Search with higher maxResults to get more potential matches
      const awsMatches = await awsService.searchFaces(imageBuffer, eventId, 100, MIN_CONFIDENCE * 100);

      if (awsMatches && awsMatches.length > 0) {
        // Convert AWS matches to photo matches
        // Group by photo ID to avoid duplicates
        const photoMatches = new Map();
        
        for (const awsMatch of awsMatches) {
          // Extract photo ID from externalImageId (format: "photo-{photoId}")
          const photoId = awsMatch.externalImageId.replace('photo-', '');
          
          // Get photo details
          const photo = await prisma.photo.findUnique({
            where: { id: photoId },
            select: { id: true, url: true }
          });
          
          if (photo) {
            // Keep highest confidence for each photo
            const existingConfidence = photoMatches.get(photoId)?.confidence || 0;
            if (awsMatch.confidence / 100 > existingConfidence) {
              photoMatches.set(photoId, {
                id: photo.id,
                url: photo.url,
                confidence: awsMatch.confidence / 100
              });
            }
          }
        }
        
        matches = Array.from(photoMatches.values());
        usedAWS = true;
        logger.info(`[SEARCH] AWS found ${matches.length} matching photos`);
      } else {
        logger.warn('[SEARCH] AWS returned 0 matches - photos may not have been processed with AWS');
      }
    } catch (awsError) {
      logger.warn('[SEARCH] AWS matching failed, falling back to CPU:', awsError.message);
    }
  } else {
    logger.info('[SEARCH] AWS not enabled for search - will use CPU fallback');
  }

  // Try Luxand if AWS not used
  let usedLuxand = false;
  if (!usedAWS && process.env.LUXAND_ENABLED === 'true' && process.env.LUXAND_API_KEY) {
    try {
      logger.info('[SEARCH] Using Luxand Cloud for face matching...');

      const luxandMatches = await luxandService.identifyPerson(imageBuffer, eventId, MIN_CONFIDENCE);

      if (luxandMatches && luxandMatches.length > 0) {
        // Convert Luxand matches to photo matches
        const personIds = luxandMatches.map(m => m.personId);

        // Find photos with these personIds
        const photos = await prisma.photo.findMany({
          where: {
            eventId,
            luxandPersonIds: { not: null }
          },
          select: { id: true, url: true, luxandPersonIds: true }
        });

        // Match photos to personIds
        photos.forEach(photo => {
          const photoPersonIds = JSON.parse(photo.luxandPersonIds || '[]');
          const matchingPerson = luxandMatches.find(m => personIds.includes(m.personId));

          if (matchingPerson && photoPersonIds.includes(matchingPerson.personId)) {
            matches.push({
              id: photo.id,
              url: photo.url,
              confidence: matchingPerson.confidence,
              distance: 1 - matchingPerson.confidence
            });
          }
        });

        usedLuxand = true;
        logger.info(`[SEARCH] Luxand found ${matches.length} matches`);
      }
    } catch (luxandError) {
      logger.warn('[SEARCH] Luxand matching failed, falling back to CPU:', luxandError.message);
    }
  }

  // Fallback to CPU matching
  if ((!usedAWS && !usedLuxand) || matches.length === 0) {
    logger.info('Using CPU face matching fallback...');
    
    // Load face models
    await loadModels();
    
    // Create tensor from image for face detection
    let imageTensor;
    try {
      imageTensor = tf.node.decodeImage(imageBuffer, 3);
    } catch (tensorError) {
      throw new AppError(`Image processing failed: ${tensorError.message}`, 500);
    }

    // Detect face in selfie
    let selfieDescriptor;
    try {
      const selfieDetection = await faceApi
        .detectSingleFace(imageTensor, new faceApi.TinyFaceDetectorOptions({ scoreThreshold: 0.3 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      imageTensor.dispose();

      if (!selfieDetection) {
        throw new AppError('No face detected in selfie. Please ensure your face is clearly visible.', 400);
      }

      selfieDescriptor = Array.from(selfieDetection.descriptor);
    } catch (faceError) {
      if (imageTensor) imageTensor.dispose();
      throw new AppError(`Face detection failed: ${faceError.message}`, 500);
    }

    // Get all processed photos for the event
    const photos = await prisma.photo.findMany({
      where: {
        eventId,
        status: 'PROCESSED',
        faceDescriptors: {
          not: null,
        },
      },
      select: {
        id: true,
        url: true,
        faceDescriptors: true,
      },
    });
    
    logger.info('Found ' + photos.length + ' processed photos for CPU matching');

    // Find matching photos
    for (const photo of photos) {
      try {
        const storedDescriptors = JSON.parse(photo.faceDescriptors);
        
        for (let i = 0; i < storedDescriptors.length; i++) {
          const storedDesc = storedDescriptors[i];
          const distance = euclideanDistance(selfieDescriptor, storedDesc);
          
          if (distance < FACE_THRESHOLD) {
            matches.push({
              id: photo.id,
              url: photo.url,
              confidence: Math.max(0, 1 - distance),
              distance,
            });
            break;
          }
        }
      } catch (error) {
        logger.error('Error processing photo ' + photo.id + ':', error.message);
        continue;
      }
    }
  }

  // Sort by confidence (highest first)
  matches.sort((a, b) => b.confidence - a.confidence);

  // Generate S3 signed URLs for matched photos
  const s3Service = require('../services/s3.service');
  if (s3Service.enabled) {
    for (const match of matches) {
      try {
        // Get photo details to check if it's in S3
        const photo = await prisma.photo.findUnique({
          where: { id: match.id },
          select: { s3Key: true },
        });
        
        if (photo?.s3Key) {
          const signedUrl = s3Service.generateSignedUrl(photo.s3Key, 3600);
          if (signedUrl) {
            match.url = signedUrl;
          }
        }
      } catch (err) {
        logger.error(`Failed to generate signed URL for match ${match.id}:`, err.message);
      }
    }
  }

  logger.info(`Search complete: ${matches.length} matches found`);

  res.json({
    success: true,
    data: {
      matches,
      total: matches.length,
      searchedPhotos: matches.length,
      method: usedAWS ? 'aws' : (usedLuxand ? 'luxand' : 'cpu')
    },
  });
});

/**
 * Get public event by slug (for guest access)
 * GET /api/search/event/:slug
 */
const getPublicEvent = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const s3Service = require('../services/s3.service');

  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      primaryColor: true,
      secondaryColor: true,
      logoUrl: true,
      logoS3Key: true,
      heroImageUrl: true,
      heroS3Key: true,
      eventDescription: true,
      eventDate: true,
      location: true,
      status: true,
      _count: {
        select: { photos: { where: { status: 'PROCESSED' } } },
      },
    },
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (event.status !== 'PUBLISHED') {
    throw new AppError('Event is not publicly available', 403);
  }

  // Generate S3 signed URLs for assets
  const eventWithUrls = { ...event };

  if (event.logoS3Key && s3Service.enabled) {
    try {
      eventWithUrls.logoUrl = s3Service.generateSignedUrl(event.logoS3Key, 3600);
    } catch (err) {
      console.error(`Failed to generate signed URL for logo: ${event.logoS3Key}`, err.message);
    }
  }

  if (event.heroS3Key && s3Service.enabled) {
    try {
      eventWithUrls.heroImageUrl = s3Service.generateSignedUrl(event.heroS3Key, 3600);
    } catch (err) {
      console.error(`Failed to generate signed URL for hero: ${event.heroS3Key}`, err.message);
    }
  }

  res.json({
    success: true,
    data: { event: eventWithUrls },
  });
});

/**
 * Get processed photos for public event
 * GET /api/search/event/:slug/photos
 */
const getPublicEventPhotos = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const { page = 1, limit = 50 } = req.query;
  const s3Service = require('../services/s3.service');

  const event = await prisma.event.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!event || event.status !== 'PUBLISHED') {
    throw new AppError('Event not found or not published', 404);
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where: {
        eventId: event.id,
        status: 'PROCESSED',
      },
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        url: true,
        s3Key: true,
        createdAt: true,
      },
    }),
    prisma.photo.count({
      where: {
        eventId: event.id,
        status: 'PROCESSED',
      },
    }),
  ]);

  // Generate S3 signed URLs for photos stored in S3
  const photosWithUrls = await Promise.all(photos.map(async (photo) => {
    let displayUrl = photo.url;
    
    // If photo is in S3 and S3 is enabled, generate signed URL
    if (photo.s3Key && s3Service.enabled) {
      try {
        const signedUrl = s3Service.generateSignedUrl(photo.s3Key, 3600); // 1 hour expiry
        if (signedUrl) {
          displayUrl = signedUrl;
        }
      } catch (err) {
        console.error(`Failed to generate S3 URL for ${photo.s3Key}:`, err.message);
      }
    }
    
    return {
      ...photo,
      displayUrl
    };
  }));

  res.json({
    success: true,
    data: {
      photos: photosWithUrls,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

module.exports = {
  searchBySelfie,
  getPublicEvent,
  getPublicEventPhotos,
};
