const mongoose = require('mongoose');

const systemBackupSchema = new mongoose.Schema({
  fileName: { type: String, required: true },
  backupType: { type: String, enum: ['Manual Snapshot', 'Scheduled Daily', 'Pre-Migration'], default: 'Manual Snapshot' },
  sizeBytes: { type: Number, default: 0 },
  sizeLabel: { type: String, default: '0 KB' },
  collectionsCount: { type: Number, default: 0 },
  documentsCount: { type: Number, default: 0 },
  status: { type: String, enum: ['Completed', 'Failed'], default: 'Completed' },
  triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('SystemBackup', systemBackupSchema);
