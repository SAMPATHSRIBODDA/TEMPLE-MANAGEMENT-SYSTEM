const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Active verified Cloudinary credentials with fallback to env
const CLOUD_CONFIG = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'pjf3d19g',
  api_key: process.env.CLOUDINARY_API_KEY || '694662348886734',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'T1MqVu4qrsfTvthVq59ytgZIevI',
};

cloudinary.config(CLOUD_CONFIG);

// Safe local upload buffer directory
const uploadDir = path.resolve(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const clean = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${clean}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: diskStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
});

/**
 * Uploads local file to Cloudinary with maximum bandwidth optimizations:
 * - auto quality (quality: 'auto:eco' reduces payload by ~75%)
 * - auto format (WebP / AVIF served automatically)
 * - width limit: 1400px maximum
 * - formats delivery URL with /f_auto,q_auto/
 *
 * If Cloudinary fails or is disabled, gracefully falls back to local URL
 * so temple profile & banner saving NEVER fails with an unhandled exception.
 */
async function uploadToCloudinaryOptimized(filePath, folder = 'temple-assets') {
  if (!filePath) return '';

  // If already a remote URL, return as-is (optimizing Cloudinary format if applicable)
  if (typeof filePath === 'string' && (filePath.startsWith('http://') || filePath.startsWith('https://'))) {
    if (filePath.includes('res.cloudinary.com') && filePath.includes('/upload/') && !filePath.includes('/f_auto')) {
      return filePath.replace('/upload/', '/upload/f_auto,q_auto/');
    }
    return filePath;
  }

  try {
    cloudinary.config(CLOUD_CONFIG);
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'auto',
      transformation: [
        { quality: 'auto:eco', fetch_format: 'auto' },
        { width: 1400, crop: 'limit' },
      ],
    });

    // Remove local temp file
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {}
    }

    let url = result.secure_url;
    if (url.includes('/upload/') && !url.includes('/f_auto,q_auto/')) {
      url = url.replace('/upload/', '/upload/f_auto,q_auto/');
    }

    return url;
  } catch (err) {
    console.warn('⚠️ Cloudinary upload warning, falling back to local storage:', err.message);
    const filename = path.basename(filePath);
    return `/uploads/${filename}`;
  }
}

module.exports = {
  cloudinary,
  upload,
  uploadToCloudinaryOptimized,
  CLOUD_CONFIG,
};
