const express = require('express');
const router = express.Router();
const { upload, processAndSaveFile, hasCloudinary } = require('../utils/mediaUploadService');
const { protect } = require('../middlewares/authMiddleware');

// @route   POST /api/v1/upload
// @desc    Upload media (banner, festival photo, announcement image) with Cloudinary bandwidth optimization
// @access  Private
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a file to upload.' });
    }

    const media = await processAndSaveFile(req.file, req);

    return res.status(200).json({
      success: true,
      message: 'Media uploaded successfully with data-saving optimization',
      data: media,
      cloudinaryActive: hasCloudinary,
    });
  } catch (error) {
    console.error('Upload Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'File upload failed' });
  }
});

module.exports = router;
