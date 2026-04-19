/**
 * Statistics Routes
 * Admin-only routes for server monitoring
 */
const express = require('express');
const router = express.Router();
const {
  getStatistics,
  getStatisticsSummary,
  getApiUsageStats,
  getDailyUsage,
  getCostEstimate,
} = require('../controllers/statistics.controller');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorize('ADMIN'));

// Statistics
router.get('/', getStatistics);
router.get('/summary', getStatisticsSummary);
router.get('/api-usage', getApiUsageStats);
router.get('/api-usage/daily', getDailyUsage);
router.get('/api-usage/cost', getCostEstimate);

module.exports = router;
