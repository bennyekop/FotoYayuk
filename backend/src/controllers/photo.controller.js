/**
 * Photo Controller
 * Handles bulk photo uploads and processing
 */
const path = require('path');
const fs = require('fs').promises;
const prisma = require('../config/database');
const { photoQueue } = require('../config/queue');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const s3Service = require('../services/s3.service');
const logger = require('../utils/logger');

/**
 * Bulk upload photos
 * POST /api/photos/upload
 */
const uploadPhotos = asyncHandler(async (req, res) => {
  const { eventId } = req.body;

  if (!eventId) {
    throw new AppError('Event ID is required', 400);
  }

  if (!req.files?.photos || !Array.isArray(req.files.photos)) {
    throw new AppError('No photos uploaded', 400);
  }

  // Verify event exists and belongs to user
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      photographerId: req.user.id,
    },
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const photos = req.files.photos;
  const photoRecords = [];

  try {
    // Upload each photo
    for (const photo of photos) {
      let uploadResult;
      
      // Read file from disk (Multer stores on disk, not in memory)
      const photoPath = photo.path;
      const photoBuffer = await fs.readFile(photoPath);
      
      // Try S3 upload first, fallback to local
      if (s3Service.enabled) {
        try {
          uploadResult = await s3Service.uploadPhoto(photoBuffer, photo.originalname, eventId);
          logger.info(`Photo uploaded to S3: ${uploadResult.key}`);
          
          // Delete temp file after S3 upload
          await fs.unlink(photoPath).catch(() => {});
        } catch (s3Error) {
          logger.warn('S3 upload failed, falling back to local:', s3Error.message);
          uploadResult = await s3Service.uploadToLocal(photoBuffer, photo.originalname, eventId);
        }
      } else {
        // Local upload - just use the existing file
        uploadResult = {
          key: `/uploads/photos/${photo.filename}`,
          url: `/uploads/photos/${photo.filename}`
        };
      }
      
      const url = uploadResult.key;

      const photoRecord = await prisma.photo.create({
        data: {
          eventId,
          url,
          s3Key: s3Service.enabled ? uploadResult.key : null,
          s3Bucket: s3Service.enabled ? uploadResult.bucket : null,
          status: 'PENDING',
        },
      });

      photoRecords.push(photoRecord);

      // Add to processing queue
      try {
        await photoQueue.add('process-photo', {
          photoId: photoRecord.id,
          url: photoRecord.url,
          eventId,
          isS3: s3Service.enabled,
        }, {
          jobId: photoRecord.id,
          removeOnComplete: true,
        });
      } catch (queueError) {
        logger.error('Queue error:', queueError.message);
        // Continue even if queue fails - photo will be processed later
      }
    }

    res.json({
      success: true,
      data: {
        photos: photoRecords,
        count: photoRecords.length,
      },
      message: `${photoRecords.length} photo(s) uploaded successfully`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    throw new AppError('Failed to upload photos: ' + error.message, 500);
  }
});

/**
 * Get photos for event
 * GET /api/photos/event/:eventId
 */
const getEventPhotos = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where: { eventId },
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.photo.count({ where: { eventId } }),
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
        logger.error(`Failed to generate S3 URL for ${photo.s3Key}:`, err.message);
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

/**
 * Get photo by ID
 * GET /api/photos/:id
 */
const getPhotoById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const photo = await prisma.photo.findUnique({
    where: { id },
  });

  if (!photo) {
    throw new AppError('Photo not found', 404);
  }

  res.json({
    success: true,
    data: { photo },
  });
});

/**
 * Delete photo
 * DELETE /api/photos/:id
 */
const deletePhoto = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const photo = await prisma.photo.findUnique({
    where: { id },
    include: {
      event: {
        select: { photographerId: true },
      },
    },
  });

  if (!photo) {
    throw new AppError('Photo not found', 404);
  }

  // Check if user has access (ADMIN or event owner)
  if (photo.event.photographerId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Access denied', 403);
  }

  // Delete from S3 if photo is stored there
  if (photo.s3Key && s3Service.enabled) {
    try {
      logger.info(`Deleting from S3: ${photo.s3Key}`);
      await s3Service.deletePhoto(photo.s3Key);
      logger.info(`✅ Deleted from S3: ${photo.s3Key}`);
    } catch (s3Error) {
      logger.error(`S3 deletion error:`, s3Error.message);
      // Continue with local deletion and DB deletion even if S3 fails
    }
  }

  // Delete local file (fallback or if not using S3)
  try {
    const filePath = path.join(process.env.UPLOADS_PATH || './uploads', photo.url);
    await fs.unlink(filePath).catch(() => {});
  } catch (err) {
    // Continue even if file deletion fails
  }

  // Delete database record
  await prisma.photo.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Photo deleted successfully',
  });
});

/**
 * Get processing status
 * GET /api/photos/status/:eventId
 */
const getProcessingStatus = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  const [total, pending, processing, processed, failed, luxandCount, cpuCount, facePlusPlusCount, awsCount, event] = await Promise.all([
    prisma.photo.count({ where: { eventId } }),
    prisma.photo.count({ where: { eventId, status: 'PENDING' } }),
    prisma.photo.count({ where: { eventId, status: 'PROCESSING' } }),
    prisma.photo.count({ where: { eventId, status: 'PROCESSED' } }),
    prisma.photo.count({ where: { eventId, status: 'FAILED' } }),
    prisma.photo.count({ where: { eventId, processingService: 'luxand' } }),
    prisma.photo.count({ where: { eventId, processingService: 'cpu' } }),
    prisma.photo.count({ where: { eventId, processingService: 'faceplusplus' } }),
    prisma.photo.count({ where: { eventId, processingService: 'aws' } }),
    prisma.event.findUnique({
      where: { id: eventId },
      select: { faceRecognitionProvider: true }
    })
  ]);

  const progress = total > 0 ? Math.round(((processed + failed) / total) * 100) : 0;

  res.json({
    success: true,
    data: {
      total,
      pending,
      processing,
      processed,
      failed,
      progress,
      provider: event?.faceRecognitionProvider || 'cpu',
      serviceBreakdown: {
        cpu: cpuCount,
        luxand: luxandCount,
        faceplusplus: facePlusPlusCount,
        aws: awsCount,
        hybrid: 0,
        unknown: processed - luxandCount - cpuCount - facePlusPlusCount - awsCount,
      },
    },
  });
});

/**
 * Retry failed photos
 * POST /api/photos/retry/:eventId
 */
const retryFailedPhotos = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  const failedPhotos = await prisma.photo.findMany({
    where: {
      eventId,
      status: 'FAILED',
    },
    select: { id: true, url: true },
  });

  for (const photo of failedPhotos) {
    await prisma.photo.update({
      where: { id: photo.id },
      data: { status: 'PENDING' },
    });

    await photoQueue.add('process-photo', {
      photoId: photo.id,
      url: photo.url,
      eventId,
    }, {
      jobId: photo.id,
      removeOnComplete: true,
    });
  }

  res.json({
    success: true,
    data: { retried: failedPhotos.length },
    message: `${failedPhotos.length} photo(s) queued for reprocessing`,
  });
});

module.exports = {
  uploadPhotos,
  getEventPhotos,
  getPhotoById,
  deletePhoto,
  getProcessingStatus,
  retryFailedPhotos,
};
