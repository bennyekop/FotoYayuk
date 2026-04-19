/**
 * Settings Controller
 * Admin-only settings for platform configuration
 */
const fs = require('fs').promises;
const path = require('path');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const luxandService = require('../services/luxand.service');
const facePlusPlusService = require('../services/faceplusplus.service');
const prisma = require('../config/database');
const logger = require('../utils/logger');

const SETTINGS_FILE = path.join(__dirname, '../config/settings.json');

// Default settings
const defaultSettings = {
  uploads: {
    maxFileSize: 52428800, // 50MB in bytes
    maxFilesPerUpload: 100,
    allowedFileTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  },
  rateLimit: {
    apiRequestsPerWindow: 200,
    authRequestsPerWindow: 50,
    searchRequestsPerWindow: 20,
    windowMs: 15 * 60 * 1000, // 15 minutes
  },
  faceRecognition: {
    detectionThreshold: 0.52,
    searchThreshold: 0.52,
    minConfidence: 0.48,
    workerConcurrency: 2,
    maxPhotosPerEvent: 10000,
  },
  events: {
    maxEventsPerPhotographer: 50,
    maxPhotosPerEvent: 5000,
  },
  security: {
    jwtExpiresIn: '7d',
    sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
    maxLoginAttempts: 10,
  },
};

/**
 * Load settings from file or create default
 */
const loadSettings = async () => {
  try {
    const data = await fs.readFile(SETTINGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // Create default settings file
    const settingsDir = path.dirname(SETTINGS_FILE);
    await fs.mkdir(settingsDir, { recursive: true });
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(defaultSettings, null, 2));
    return defaultSettings;
  }
};

/**
 * Save settings to file
 */
const saveSettings = async (settings) => {
  const settingsDir = path.dirname(SETTINGS_FILE);
  await fs.mkdir(settingsDir, { recursive: true });
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2));
  return settings;
};

/**
 * Get all settings
 * GET /api/settings
 */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await loadSettings();
  res.json({
    success: true,
    data: { settings },
  });
});

/**
 * Update settings
 * PUT /api/settings
 */
const updateSettings = asyncHandler(async (req, res) => {
  const currentSettings = await loadSettings();
  const newSettings = req.body;

  // Merge settings while preserving structure
  const mergedSettings = {
    uploads: { ...currentSettings.uploads, ...newSettings.uploads },
    rateLimit: { ...currentSettings.rateLimit, ...newSettings.rateLimit },
    faceRecognition: { ...currentSettings.faceRecognition, ...newSettings.faceRecognition },
    events: { ...currentSettings.events, ...newSettings.events },
    security: { ...currentSettings.security, ...newSettings.security },
  };

  const savedSettings = await saveSettings(mergedSettings);

  // If face recognition provider changed, update ALL events
  if (newSettings.faceRecognition?.provider) {
    const provider = newSettings.faceRecognition.provider;
    
    // Update all events to use the new provider
    await prisma.event.updateMany({
      data: { faceRecognitionProvider: provider },
    });
    
    logger.info(`✅ Updated ALL events to use provider: ${provider}`);
  }

  res.json({
    success: true,
    data: { settings: savedSettings },
    message: 'Settings updated successfully. All events updated to use the new provider.',
  });
});

/**
 * Reset settings to default
 * POST /api/settings/reset
 */
const resetSettings = asyncHandler(async (req, res) => {
  await saveSettings(defaultSettings);
  
  res.json({
    success: true,
    data: { settings: defaultSettings },
    message: 'Settings reset to default',
  });
});

/**
 * Get specific settings category
 * GET /api/settings/:category
 */
const getSettingsCategory = asyncHandler(async (req, res) => {
  const { category } = req.params;
  const settings = await loadSettings();

  if (!settings[category]) {
    throw new AppError('Invalid settings category', 400);
  }

  res.json({
    success: true,
    data: { [category]: settings[category] },
  });
});

/**
 * Test Luxand API connection
 * POST /api/settings/test-luxand
 */
const testLuxandConnection = asyncHandler(async (req, res) => {
  const { apiKey } = req.body;
  
  if (!apiKey) {
    throw new AppError('API key is required', 400);
  }
  
  // Temporarily set API key for testing
  const originalKey = process.env.LUXAND_API_KEY;
  process.env.LUXAND_API_KEY = apiKey;
  
  try {
    const result = await luxandService.testConnection();
    
    // Restore original key
    process.env.LUXAND_API_KEY = originalKey;
    
    if (result.success) {
      res.json({
        success: true,
        message: '✅ Luxand API connection successful',
        accountInfo: result.accountInfo
      });
    } else {
      throw new AppError(result.message, 400);
    }
  } catch (error) {
    // Restore original key
    process.env.LUXAND_API_KEY = originalKey;
    throw error;
  }
});

/**
 * Get Luxand usage statistics
 * GET /api/settings/luxand-usage
 */
const getLuxandUsage = asyncHandler(async (req, res) => {
  const usage = await luxandService.getTodayUsage();

  res.json({
    success: true,
    data: usage
  });
});

/**
 * Test Face++ API connection
 * POST /api/settings/test-faceplusplus
 */
const testFacePlusPlusConnection = asyncHandler(async (req, res) => {
  const { apiKey, apiSecret } = req.body;

  if (!apiKey || !apiSecret) {
    throw new AppError('API key and secret are required', 400);
  }

  // Temporarily set credentials for testing
  const originalKey = process.env.FACEPLUSPLUS_API_KEY;
  const originalSecret = process.env.FACEPLUSPLUS_API_SECRET;
  
  process.env.FACEPLUSPLUS_API_KEY = apiKey;
  process.env.FACEPLUSPLUS_API_SECRET = apiSecret;

  try {
    const result = await facePlusPlusService.testConnection();

    // Restore original credentials
    process.env.FACEPLUSPLUS_API_KEY = originalKey;
    process.env.FACEPLUSPLUS_API_SECRET = originalSecret;

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        facesDetected: result.facesDetected,
        details: result.details
      });
    } else {
      throw new AppError(result.message, 400);
    }
  } catch (error) {
    // Restore original credentials
    process.env.FACEPLUSPLUS_API_KEY = originalKey;
    process.env.FACEPLUSPLUS_API_SECRET = originalSecret;
    throw error;
  }
});

/**
 * Get Face++ usage statistics
 * GET /api/settings/faceplusplus-usage
 */
const getFacePlusPlusUsage = asyncHandler(async (req, res) => {
  const usage = await facePlusPlusService.getTodayUsage();

  res.json({
    success: true,
    data: usage
  });
});

/**
 * Get AWS usage statistics
 * GET /api/settings/aws-usage
 */
const getAwsUsage = asyncHandler(async (req, res) => {
  const usage = await facePlusPlusService.getTodayUsage(); // Reuse for now

  res.json({
    success: true,
    data: usage
  });
});

/**
 * Start photo migration to Luxand
 * POST /api/settings/migrate-photos
 */
const migratePhotosToLuxand = asyncHandler(async (req, res) => {
  const { eventId } = req.body;
  
  // Create migration job record
  const migrationJob = await prisma.$transaction(async (tx) => {
    // Get photos to migrate
    const where = {
      status: 'PROCESSED',
      faceDescriptors: { not: null }
    };
    
    if (eventId) {
      where.eventId = eventId;
    }
    
    const photos = await tx.photo.findMany({
      where,
      select: { id: true, eventId: true }
    });
    
    return {
      jobId: `migration-${Date.now()}`,
      totalPhotos: photos.length,
      processed: 0,
      success: 0,
      failed: 0,
      status: 'pending'
    };
  });
  
  // Start background migration (not blocking)
  startBackgroundMigration(migrationJob.jobId, eventId);
  
  res.json({
    success: true,
    data: {
      jobId: migrationJob.jobId,
      totalPhotos: migrationJob.totalPhotos,
      message: `Migration started for ${migrationJob.totalPhotos} photos`
    }
  });
});

/**
 * Background migration process
 */
async function startBackgroundMigration(jobId, eventId) {
  try {
    const where = {
      status: 'PROCESSED',
      faceDescriptors: { not: null }
    };
    
    if (eventId) {
      where.eventId = eventId;
    }
    
    const photos = await prisma.photo.findMany({
      where,
      select: { id: true, url: true, eventId: true }
    });
    
    logger.info(`Starting Luxand migration for ${photos.length} photos (Job: ${jobId})`);
    
    let success = 0;
    let failed = 0;
    
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      
      try {
        const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
        const fullPath = path.join(uploadsPath, photo.url.replace('/uploads/', ''));
        const fs = require('fs').promises;
        
        const imageBuffer = await fs.readFile(fullPath);
        
        // Enroll faces with Luxand
        const personIds = await luxandService.enrollFace(imageBuffer, photo.id, photo.eventId);
        
        if (personIds && personIds.length > 0) {
          await prisma.photo.update({
            where: { id: photo.id },
            data: {
              luxandPersonIds: JSON.stringify(personIds),
              luxandApiCalls: personIds.length
            }
          });
          success++;
          logger.info(`✅ Photo ${photo.id}: ${personIds.length} faces enrolled`);
        } else {
          failed++;
          logger.warn(`⚠️ Photo ${photo.id}: No faces detected`);
        }
        
        // Rate limiting (100ms between calls)
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        failed++;
        logger.error(`❌ Photo ${photo.id}: ${error.message}`);
      }
      
      // Update progress every 10 photos
      if ((i + 1) % 10 === 0 || i === photos.length - 1) {
        logger.info(`Migration progress: ${i + 1}/${photos.length} (Success: ${success}, Failed: ${failed})`);
      }
    }
    
    logger.info(`Migration ${jobId} completed! Success: ${success}, Failed: ${failed}`);
    
  } catch (error) {
    logger.error(`Migration ${jobId} failed:`, error.message);
  }
}

/**
 * Get migration progress
 * GET /api/settings/migration-progress
 */
const getMigrationProgress = asyncHandler(async (req, res) => {
  // For now, return estimated progress
  // In production, this would query a job status table
  res.json({
    success: true,
    data: {
      progress: 0,
      status: 'Migration not in progress',
      completed: true
    }
  });
});

module.exports = {
  getSettings,
  updateSettings,
  resetSettings,
  getSettingsCategory,
  testLuxandConnection,
  getLuxandUsage,
  migratePhotosToLuxand,
  getMigrationProgress,
  testFacePlusPlusConnection,
  getFacePlusPlusUsage,
  getAwsUsage,
};
