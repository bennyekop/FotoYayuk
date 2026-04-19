/**
 * Settings Routes
 * Admin-only routes for platform configuration
 */
const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/settings.controller');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorize('ADMIN'));

// Settings CRUD
router.get('/', getSettings);
router.get('/:category', getSettingsCategory);
router.put('/', updateSettings);
router.post('/reset', resetSettings);

// Luxand API routes
router.post('/test-luxand', testLuxandConnection);
router.get('/luxand-usage', getLuxandUsage);
router.post('/migrate-photos', migratePhotosToLuxand);
router.get('/migration-progress', getMigrationProgress);

// Face++ API routes
router.post('/test-faceplusplus', testFacePlusPlusConnection);
router.get('/faceplusplus-usage', getFacePlusPlusUsage);

// AWS API routes
router.get('/aws-usage', getAwsUsage);

module.exports = router;
