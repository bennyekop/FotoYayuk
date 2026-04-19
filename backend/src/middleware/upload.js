/**
 * File Upload Configuration with Multer
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('./errorHandler');

const SETTINGS_FILE = path.join(__dirname, '../config/settings.json');

// Load settings from file or use defaults
const loadSettings = async () => {
  try {
    const data = await fs.readFile(SETTINGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return {
      uploads: {
        maxFileSize: 52428800,
        maxFilesPerUpload: 100,
      },
    };
  }
};

// Dynamic multer configuration factory
const createUploadConfig = async () => {
  const settings = await loadSettings();
  const maxFileSize = settings.uploads?.maxFileSize || 52428800;
  const maxFiles = settings.uploads?.maxFilesPerUpload || 100;

  return { maxFileSize, maxFiles };
};

// Storage configuration for photos
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.env.UPLOADS_PATH || './uploads', 'photos');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// Storage configuration for assets (logos, hero images)
const assetStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.env.UPLOADS_PATH || './uploads', 'assets');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// File filter for images
const imageFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.', 400), false);
  }
};

// Multer configurations (will be configured dynamically per request)
const uploadPhoto = multer({
  storage: photoStorage,
  limits: {
    fileSize: 52428800, // Default, will be overridden
    files: 100,
  },
  fileFilter: imageFilter,
});

const uploadAsset = multer({
  storage: assetStorage,
  limits: { fileSize: 52428800 },
  fileFilter: imageFilter,
});

const uploadMultiplePhotos = multer({
  storage: photoStorage,
  limits: {
    fileSize: 52428800,
    files: 100,
  },
  fileFilter: imageFilter,
});

// Middleware to apply settings dynamically
const applyUploadSettings = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    const maxFileSize = settings.uploads?.maxFileSize || 52428800;
    const maxFiles = settings.uploads?.maxFilesPerUpload || 100;

    // Update multer limits for this request
    req.maxFileSize = maxFileSize;
    req.maxFilesPerUpload = maxFiles;

    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  uploadPhoto,
  uploadAsset,
  uploadMultiplePhotos,
  applyUploadSettings,
  loadSettings,
};
