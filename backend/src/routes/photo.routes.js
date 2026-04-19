/**
 * Photo Routes
 */
const express = require('express');
const router = express.Router();
const {
  uploadPhotos,
  getEventPhotos,
  getPhotoById,
  deletePhoto,
  getProcessingStatus,
  retryFailedPhotos,
} = require('../controllers/photo.controller');
const { authenticate } = require('../middleware/auth');
const { uploadMultiplePhotos, applyUploadSettings } = require('../middleware/upload');

// All routes require authentication
router.use(authenticate);

// Apply upload settings before upload routes
router.use('/upload', applyUploadSettings);

// Bulk upload (multiple files)
router.post('/upload', uploadMultiplePhotos.fields([{ name: 'photos', maxCount: 100 }]), uploadPhotos);

// Get photos for event
router.get('/event/:eventId', getEventPhotos);

// Get processing status
router.get('/status/:eventId', getProcessingStatus);

// Retry failed photos
router.post('/retry/:eventId', retryFailedPhotos);

// Single photo operations
router.get('/:id', getPhotoById);
router.delete('/:id', deletePhoto);

module.exports = router;
