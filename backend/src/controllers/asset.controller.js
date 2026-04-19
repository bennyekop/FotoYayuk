/**
 * Asset Controller
 * Serve images from S3 or local storage with proper URLs
 */
const path = require('path');
const fs = require('fs').promises;
const prisma = require('../config/database');
const s3Service = require('../services/s3.service');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get asset URL (S3 or local)
 * GET /api/assets/:type/:filename
 */
const getAssetUrl = asyncHandler(async (req, res) => {
  const { type, filename } = req.params;
  
  // Validate type
  if (!['photos', 'assets', 'logos', 'heroes'].includes(type)) {
    throw new AppError('Invalid asset type', 400);
  }
  
  const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
  const assetPath = path.join(uploadsPath, type, filename);
  
  // Check if file exists locally
  try {
    await fs.access(assetPath);
    
    // File exists locally - serve it
    const fileBuffer = await fs.readFile(assetPath);
    const contentType = getContentType(filename);
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.send(fileBuffer);
  } catch (err) {
    // File doesn't exist locally - might be in S3
    // For now, return 404
    throw new AppError('Asset not found', 404);
  }
});

/**
 * Get event assets with URLs
 * GET /api/assets/event/:eventId
 */
const getEventAssets = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      logoUrl: true,
      heroImageUrl: true,
    },
  });
  
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  
  // Generate URLs for assets
  const assets = {
    logo: event.logoUrl ? generateAssetUrl(event.logoUrl) : null,
    hero: event.heroImageUrl ? generateAssetUrl(event.heroImageUrl) : null,
  };
  
  res.json({
    success: true,
    data: {
      eventId,
      assets,
    },
  });
});

/**
 * Generate asset URL (handles both S3 and local)
 */
function generateAssetUrl(url) {
  // If it's an absolute URL (S3 or external), return as-is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // For local paths, create absolute URL
  // Frontend will handle serving from /api/assets/
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  return `${baseUrl}${url}`;
}

/**
 * Get content type based on file extension
 */
function getContentType(filename) {
  const ext = path.extname(filename).toLowerCase();
  const types = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
  };
  return types[ext] || 'application/octet-stream';
}

module.exports = {
  getAssetUrl,
  getEventAssets,
};
