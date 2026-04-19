/**
 * Event Controller
 * Handles CRUD operations for events with custom branding
 */
const path = require('path');
const fs = require('fs').promises;
const slugify = require('slugify');
const prisma = require('../config/database');
const { photoQueue } = require('../config/queue');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const s3Service = require('../services/s3.service');
const logger = require('../utils/logger');

/**
 * Generate unique slug from name
 */
async function generateUniqueSlug(name, excludeId = null) {
  let slug = slugify(name, { lower: true, strict: true });
  let uniqueSlug = slug;
  let counter = 1;

  while (true) {
    const existing = await prisma.event.findFirst({
      where: {
        slug: uniqueSlug,
        ...(excludeId && { id: { not: excludeId } })
      },
    });
    if (!existing) break;
    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }

  return uniqueSlug;
}

/**
 * Generate asset URL (S3 signed URL or local URL)
 */
async function generateAssetUrl(event) {
  const result = { ...event };

  // Generate signed URL for logo if stored in S3
  if (event.logoS3Key && s3Service.enabled) {
    try {
      result.logoUrl = s3Service.generateSignedUrl(event.logoS3Key, 3600);
    } catch (err) {
      logger.error(`Failed to generate signed URL for logo: ${event.logoS3Key}`, err.message);
    }
  }

  // Generate signed URL for hero image if stored in S3
  if (event.heroS3Key && s3Service.enabled) {
    try {
      result.heroImageUrl = s3Service.generateSignedUrl(event.heroS3Key, 3600);
    } catch (err) {
      logger.error(`Failed to generate signed URL for hero: ${event.heroS3Key}`, err.message);
    }
  }

  return result;
}

/**
 * Create new event
 * POST /api/events
 */
const createEvent = asyncHandler(async (req, res) => {
  const {
    name,
    primaryColor,
    secondaryColor,
    eventDescription,
    eventDate,
    location,
    assignedUserId,
  } = req.body;

  if (!name) {
    throw new AppError('Event name is required', 400);
  }

  // Generate unique slug from name
  const uniqueSlug = await generateUniqueSlug(name);

  // Only admins can assign events to other users
  let finalAssignedUserId = null;
  if (assignedUserId && req.user.role === 'ADMIN') {
    // Verify the assigned user exists and is a photographer
    const assignedUser = await prisma.user.findUnique({
      where: { id: assignedUserId },
      select: { id: true, role: true },
    });
    
    if (!assignedUser) {
      throw new AppError('Assigned user not found', 404);
    }
    
    if (assignedUser.role !== 'PHOTOGRAPHER') {
      throw new AppError('Can only assign events to photographers', 400);
    }
    
    finalAssignedUserId = assignedUserId;
  }

  const event = await prisma.event.create({
    data: {
      photographerId: req.user.id,
      name,
      slug: uniqueSlug,
      primaryColor: primaryColor || '#4F46E5',
      secondaryColor: secondaryColor || '#06B6D4',
      eventDescription,
      eventDate: eventDate ? new Date(eventDate) : null,
      location,
      assignedUserId: finalAssignedUserId,
    },
  });

  res.status(201).json({
    success: true,
    data: { event },
  });
});

/**
 * Get all events for photographer (includes owned and assigned events)
 * GET /api/events
 */
const getMyEvents = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;

  // Get both owned events AND assigned events
  const where = {
    OR: [
      { photographerId: req.user.id },
      { assignedUserId: req.user.id },
    ],
  };

  if (status) {
    where.OR[0].status = status;
    where.OR[1].status = status;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        primaryColor: true,
        secondaryColor: true,
        logoUrl: true,
        logoS3Key: true,
        heroImageUrl: true,
        heroS3Key: true,
        eventDate: true,
        location: true,
        createdAt: true,
        assignedUserId: true,
        assignedUser: {
          select: {
            id: true,
            email: true,
          },
        },
        photographer: {
          select: {
            id: true,
            email: true,
          },
        },
        _count: {
          select: { photos: true },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  // Generate S3 signed URLs for events with S3-stored assets
  const eventsWithUrls = await Promise.all(events.map(event => generateAssetUrl(event)));

  res.json({
    success: true,
    data: {
      events: eventsWithUrls,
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
 * Get all events (Admin only)
 * GET /api/events/all
 */
const getAllEvents = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20, photographerId } = req.query;

  const where = {};

  if (status) {
    where.status = status;
  }

  if (photographerId) {
    where.photographerId = photographerId;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        primaryColor: true,
        secondaryColor: true,
        logoUrl: true,
        logoS3Key: true,
        heroImageUrl: true,
        heroS3Key: true,
        eventDate: true,
        location: true,
        createdAt: true,
        assignedUserId: true,
        assignedUser: {
          select: {
            id: true,
            email: true,
          },
        },
        photographer: {
          select: {
            id: true,
            email: true,
          },
        },
        _count: {
          select: { photos: true },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  // Generate S3 signed URLs for events with S3-stored assets
  const eventsWithUrls = await Promise.all(events.map(event => generateAssetUrl(event)));

  res.json({
    success: true,
    data: {
      events: eventsWithUrls,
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
 * Get all photographers (for admin assignment dropdown)
 * GET /api/events/photographers
 */
const getPhotographers = asyncHandler(async (req, res) => {
  // Only admins can access this
  if (req.user.role !== 'ADMIN') {
    throw new AppError('Access denied. Admin only.', 403);
  }

  const photographers = await prisma.user.findMany({
    where: { role: 'PHOTOGRAPHER' },
    select: {
      id: true,
      email: true,
      createdAt: true,
      _count: {
        select: { events: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: { photographers },
  });
});

/**
 * Get single event by ID
 * GET /api/events/:id
 */
const getEventById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Admins can view any event, photographers can only view their own
  const where = {
    id,
  };

  // If not admin, restrict to own events
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
    include: {
      photos: {
        select: {
          id: true,
          url: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // Generate S3 signed URLs for assets
  const eventWithUrls = await generateAssetUrl(event);

  res.json({
    success: true,
    data: { event: eventWithUrls },
  });
});

/**
 * Update event
 * PUT /api/events/:id
 */
const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body };

  // Remove read-only fields
  delete updateData.id;
  delete updateData.photographerId;

  // Validate colors if provided
  if (updateData.primaryColor && !/^#[0-9A-Fa-f]{6}$/.test(updateData.primaryColor)) {
    throw new AppError('Invalid primary color format', 400);
  }
  if (updateData.secondaryColor && !/^#[0-9A-Fa-f]{6}$/.test(updateData.secondaryColor)) {
    throw new AppError('Invalid secondary color format', 400);
  }

  // Admins can update any event, photographers can only update their own
  const where = {
    id,
  };

  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // Auto-generate slug if name is being updated
  if (updateData.name && updateData.name !== event.name) {
    updateData.slug = await generateUniqueSlug(updateData.name, id);
    logger.info(`Updated slug for event ${id} from "${event.slug}" to "${updateData.slug}"`);
  }

  // Handle assignedUserId - only admins can change this
  if (updateData.assignedUserId !== undefined && req.user.role !== 'ADMIN') {
    delete updateData.assignedUserId; // Remove if not admin
  }
  
  // Verify assigned user if being set by admin
  if (updateData.assignedUserId && req.user.role === 'ADMIN') {
    const assignedUser = await prisma.user.findUnique({
      where: { id: updateData.assignedUserId },
      select: { id: true, role: true },
    });
    
    if (!assignedUser) {
      throw new AppError('Assigned user not found', 404);
    }
    
    if (assignedUser.role !== 'PHOTOGRAPHER') {
      throw new AppError('Can only assign events to photographers', 400);
    }
  }

  // Handle date conversion
  if (updateData.eventDate !== undefined) {
    updateData.eventDate = updateData.eventDate ? new Date(updateData.eventDate) : null;
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: updateData,
  });

  res.json({
    success: true,
    data: { event: updatedEvent },
    message: updateData.name && updateData.name !== event.name ? 'Event updated. Slug was auto-generated from event name.' : 'Event updated successfully',
  });
});

/**
 * Delete event
 * DELETE /api/events/:id
 */
const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Admins can delete any event, photographers can only delete their own
  const where = {
    id,
  };

  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const s3Service = require('../services/s3.service');
  const uploadsPath = process.env.UPLOADS_PATH || './uploads';

  // Delete photos from S3 and local
  const photos = await prisma.photo.findMany({
    where: { eventId: id },
    select: { url: true, s3Key: true },
  });

  for (const photo of photos) {
    // Delete from S3
    if (photo.s3Key && s3Service.enabled) {
      try {
        await s3Service.deletePhoto(photo.s3Key);
      } catch (err) {
        logger.warn(`Failed to delete photo from S3: ${photo.s3Key}`, err.message);
      }
    }
    // Delete local file
    try {
      const filePath = path.join(uploadsPath, photo.url);
      await fs.unlink(filePath).catch(() => {});
    } catch (err) {
      // Continue even if file deletion fails
    }
  }

  // Delete logo from S3
  if (event.logoS3Key && s3Service.enabled) {
    try {
      await s3Service.deletePhoto(event.logoS3Key);
      logger.info(`Deleted logo from S3: ${event.logoS3Key}`);
    } catch (err) {
      logger.warn('Failed to delete logo from S3:', err.message);
    }
  }

  // Delete hero image from S3
  if (event.heroS3Key && s3Service.enabled) {
    try {
      await s3Service.deletePhoto(event.heroS3Key);
      logger.info(`Deleted hero image from S3: ${event.heroS3Key}`);
    } catch (err) {
      logger.warn('Failed to delete hero image from S3:', err.message);
    }
  }

  // Delete local assets (fallback)
  if (event.logoUrl && !event.logoUrl.startsWith('http')) {
    try {
      await fs.unlink(path.join(uploadsPath, event.logoUrl.replace('/uploads/assets/', 'assets/'))).catch(() => {});
    } catch (err) {}
  }
  if (event.heroImageUrl && !event.heroImageUrl.startsWith('http')) {
    try {
      await fs.unlink(path.join(uploadsPath, event.heroImageUrl.replace('/uploads/assets/', 'assets/'))).catch(() => {});
    } catch (err) {}
  }

  await prisma.event.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Event deleted successfully',
  });
});

/**
 * Upload event logo
 * POST /api/events/:id/logo
 */
const uploadLogo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const s3Service = require('../services/s3.service');

  if (!req.files?.logo) {
    throw new AppError('Logo file is required', 400);
  }

  const logo = req.files.logo[0];
  const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';

  // Admins can update any event, photographers can only update their own
  const where = { id };
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  let logoUrl = '';
  let s3Key = null;
  let s3Bucket = null;

  // Read file from disk
  const logoBuffer = await fs.readFile(logo.path);

  // Try S3 upload first
  if (s3Service.enabled) {
    try {
      const uploadResult = await s3Service.uploadPhoto(logoBuffer, logo.originalname, `events/${id}/assets`);
      logoUrl = uploadResult.url; // This will be the S3 URL
      s3Key = uploadResult.key;
      s3Bucket = uploadResult.bucket;

      // Delete temp file after S3 upload
      await fs.unlink(logo.path).catch(() => {});

      logger.info(`Logo uploaded to S3: ${s3Key}`);
    } catch (s3Error) {
      logger.warn('S3 logo upload failed, falling back to local:', s3Error.message);
      // Fallback to local
      logoUrl = `/uploads/assets/${logo.filename}`;
    }
  } else {
    // Local upload
    logoUrl = `/uploads/assets/${logo.filename}`;
  }

  // Delete old logo if exists and is local
  if (event.logoUrl && !event.logoUrl.startsWith('http')) {
    try {
      const oldPath = path.join(uploadsPath, event.logoUrl.replace('/uploads/assets/', 'assets/'));
      await fs.unlink(oldPath).catch(() => {});
    } catch (err) {}
  }

  // Delete old logo from S3 if exists
  if (event.logoS3Key && s3Service.enabled) {
    try {
      await s3Service.deletePhoto(event.logoS3Key);
      logger.info(`Deleted old logo from S3: ${event.logoS3Key}`);
    } catch (err) {
      logger.warn('Failed to delete old logo from S3:', err.message);
    }
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: { 
      logoUrl,
      logoS3Key: s3Key,
      logoS3Bucket: s3Bucket,
    },
  });

  res.json({
    success: true,
    data: { logoUrl, event: updatedEvent },
  });
});

/**
 * Upload hero image
 * POST /api/events/:id/hero
 */
const uploadHeroImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const s3Service = require('../services/s3.service');

  if (!req.files?.hero) {
    throw new AppError('Hero image file is required', 400);
  }

  const hero = req.files.hero[0];
  const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';

  // Admins can update any event, photographers can only update their own
  const where = { id };
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  let heroImageUrl = '';
  let s3Key = null;
  let s3Bucket = null;

  // Read file from disk
  const heroBuffer = await fs.readFile(hero.path);

  // Try S3 upload first
  if (s3Service.enabled) {
    try {
      const uploadResult = await s3Service.uploadPhoto(heroBuffer, hero.originalname, `events/${id}/assets`);
      heroImageUrl = uploadResult.url; // This will be the S3 URL
      s3Key = uploadResult.key;
      s3Bucket = uploadResult.bucket;

      // Delete temp file after S3 upload
      await fs.unlink(hero.path).catch(() => {});

      logger.info(`Hero image uploaded to S3: ${s3Key}`);
    } catch (s3Error) {
      logger.warn('S3 hero upload failed, falling back to local:', s3Error.message);
      // Fallback to local
      heroImageUrl = `/uploads/assets/${hero.filename}`;
    }
  } else {
    // Local upload
    heroImageUrl = `/uploads/assets/${hero.filename}`;
  }

  // Delete old hero image if exists and is local
  if (event.heroImageUrl && !event.heroImageUrl.startsWith('http')) {
    try {
      const oldPath = path.join(uploadsPath, event.heroImageUrl.replace('/uploads/assets/', 'assets/'));
      await fs.unlink(oldPath).catch(() => {});
    } catch (err) {}
  }

  // Delete old hero image from S3 if exists
  if (event.heroS3Key && s3Service.enabled) {
    try {
      await s3Service.deletePhoto(event.heroS3Key);
      logger.info(`Deleted old hero image from S3: ${event.heroS3Key}`);
    } catch (err) {
      logger.warn('Failed to delete old hero image from S3:', err.message);
    }
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: { 
      heroImageUrl,
      heroS3Key: s3Key,
      heroS3Bucket: s3Bucket,
    },
  });

  res.json({
    success: true,
    data: { heroImageUrl, event: updatedEvent },
  });
});

/**
 * Publish event
 * PATCH /api/events/:id/publish
 */
const publishEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Admins can publish any event, photographers can only publish their own
  const where = { id };
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: { status: 'PUBLISHED' },
  });

  res.json({
    success: true,
    data: { event: updatedEvent },
  });
});

/**
 * Archive event
 * PATCH /api/events/:id/archive
 */
const archiveEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Admins can archive any event, photographers can only archive their own
  const where = { id };
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({
    where,
  });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: { status: 'ARCHIVED' },
  });

  res.json({
    success: true,
    data: { event: updatedEvent },
  });
});

/**
 * Update event face recognition provider
 * PATCH /api/events/:id/provider
 * Allows admin/photographer to choose processing engine: cpu, luxand, or hybrid
 */
const updateFaceRecognitionProvider = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { provider } = req.body;

  // Validate provider
  const validProviders = ['cpu', 'luxand', 'hybrid', 'faceplusplus'];
  if (!provider || !validProviders.includes(provider)) {
    throw new AppError(`Invalid provider. Must be one of: ${validProviders.join(', ')}`, 400);
  }

  // Admins can update any event, photographers can only update their own
  const where = { id };
  if (req.user.role !== 'ADMIN') {
    where.photographerId = req.user.id;
  }

  const event = await prisma.event.findFirst({ where });

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const updatedEvent = await prisma.event.update({
    where: { id },
    data: { faceRecognitionProvider: provider },
  });

  logger.info(`Event ${id} face recognition provider updated to ${provider} by user ${req.user.id}`);

  res.json({
    success: true,
    data: { 
      event: updatedEvent,
      message: `Face recognition provider set to ${provider.toUpperCase()}`
    },
  });
});

module.exports = {
  createEvent,
  getMyEvents,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  uploadLogo,
  uploadHeroImage,
  publishEvent,
  archiveEvent,
  updateFaceRecognitionProvider,
  getPhotographers,
};
