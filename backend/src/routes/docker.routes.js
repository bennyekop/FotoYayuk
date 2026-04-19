/**
 * Docker Logs Routes
 * Admin-only access to container logs and management
 */
const express = require('express');
const router = express.Router();
const {
  getContainerLogs,
  getContainerStatus,
  restartContainer
} = require('../controllers/docker.controller');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorize('ADMIN'));

// Container management
router.get('/containers', getContainerStatus);
router.post('/containers/:container/restart', restartContainer);

// Log access
router.get('/logs/:container', getContainerLogs);

module.exports = router;
