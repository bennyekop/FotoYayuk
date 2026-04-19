/**
 * User Management Routes
 * Admin-only routes for managing users
 */
const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  changePassword,
  deleteUser,
  updateCurrentUser,
  changeCurrentUserPassword,
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Self-profile routes (any authenticated user)
router.put('/me', authenticate, updateCurrentUser);
router.put('/me/change-password', authenticate, changeCurrentUserPassword);

// Admin-only routes
router.use(authenticate);
router.use(authorize('ADMIN'));

// User CRUD
router.get('/', getAllUsers);
router.get('/:id', getUserById);
router.post('/', createUser);
router.put('/:id', updateUser);
router.put('/:id/change-password', changePassword);
router.delete('/:id', deleteUser);

module.exports = router;
