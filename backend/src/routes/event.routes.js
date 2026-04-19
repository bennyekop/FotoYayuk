/**
 * Event Routes
 */
const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/event.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadAsset, applyUploadSettings } = require('../middleware/upload');

// All routes require authentication
router.use(authenticate);

// Admin-only routes
router.get('/all', authorize('ADMIN'), getAllEvents);
router.get('/photographers', authorize('ADMIN'), getPhotographers);

// Apply upload settings before upload routes
router.use('/:id/logo', applyUploadSettings);
router.use('/:id/hero', applyUploadSettings);

// Event CRUD
router.post('/', createEvent);
router.get('/', getMyEvents);
router.get('/:id', getEventById);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

// Asset uploads
router.post('/:id/logo', uploadAsset.fields([{ name: 'logo', maxCount: 1 }]), uploadLogo);
router.post('/:id/hero', uploadAsset.fields([{ name: 'hero', maxCount: 1 }]), uploadHeroImage);

// Status management
router.patch('/:id/publish', publishEvent);
router.patch('/:id/archive', archiveEvent);

// Face recognition provider management
router.patch('/:id/provider', updateFaceRecognitionProvider);

module.exports = router;
