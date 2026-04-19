/**
 * Search Routes
 */
const express = require('express');
const router = express.Router();
const {
  searchBySelfie,
  getPublicEvent,
  getPublicEventPhotos,
} = require('../controllers/search.controller');
const { optionalAuth } = require('../middleware/auth');

// Public routes (no authentication required)
router.post('/selfie', searchBySelfie);
router.get('/event/:slug', optionalAuth, getPublicEvent);
router.get('/event/:slug/photos', optionalAuth, getPublicEventPhotos);

module.exports = router;
