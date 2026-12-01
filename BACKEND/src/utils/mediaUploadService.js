const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { cloudinary, uploadToCloudinaryOptimized, CLOUD_CONFIG } = require('./cloudinary');

// Ensure Cloudinary is configured with valid active credentials
const hasCloudinary = Boolean(CLOUD_CONFIG.cloud_name && CLOUD_CONFIG.api_key && CLOUD_CONFIG.api_secret);

// Local storage fallback
const uploadDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const cleanName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${cleanName}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: diskStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif|mp4|webm/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    if (allowed.test(ext) || allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images and video files are supported.'));
    }
  },
});

/**
 * Upload single file buffer or disk path to Cloudinary (or local fallback)
 * Applies auto quality & format optimizations to reduce bandwidth.
 */
async function processAndSaveFile(file, req) {
  if (!file) throw new Error('No file provided for upload.');

  // Attempt Cloudinary upload with auto optimizations
  try {
    cloudinary.config(CLOUD_CONFIG);
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'tirtha-temple-assets',
      resource_type: 'auto',
      transformation: [
        { quality: 'auto:eco', fetch_format: 'auto' },
        { width: 1400, crop: 'limit' },
      ],
    });

    // Cleanup local temp file
    if (fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {}
    }

    // Format optimized Cloudinary delivery URL
    let optimizedUrl = result.secure_url;
    if (optimizedUrl.includes('/upload/') && !optimizedUrl.includes('/f_auto,q_auto')) {
      optimizedUrl = optimizedUrl.replace('/upload/', '/upload/f_auto,q_auto,w_1200/');
    }

    return {
      url: optimizedUrl,
      publicId: result.public_id,
      format: result.format,
      bytes: result.bytes,
      provider: 'cloudinary',
      width: result.width,
      height: result.height,
    };
  } catch (cloudErr) {
    console.warn('Cloudinary upload notice, using secure local fallback:', cloudErr.message);
    const host = req.get('host') || 'api.tirtha.live';
    const protocol = req.protocol === 'https' ? 'https' : 'http';
    const localUrl = `${protocol}://${host}/uploads/${file.filename}`;

    return {
      url: localUrl,
      publicId: file.filename,
      format: path.extname(file.filename).replace('.', ''),
      bytes: file.size,
      provider: 'local',
    };
  }
}

module.exports = {
  upload,
  processAndSaveFile,
  hasCloudinary,
};
