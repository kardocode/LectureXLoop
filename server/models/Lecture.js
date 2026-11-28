const mongoose = require('mongoose')

const lectureSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  originalFileName: { type: String, required: true, maxlength: 255 },
  filePath: { type: String, required: true, select: false },
  fileType: { type: String, enum: ['pdf', 'audio'], required: true },
  processingStatus: { type: String, enum: ['uploaded', 'processing', 'completed', 'failed'], default: 'uploaded', index: true },
  processingError: { type: String, maxlength: 500, default: '' },
}, {
  timestamps: true,
  toJSON: { transform: (_doc, ret) => { delete ret.filePath; delete ret.userId; delete ret.__v; return ret } },
})
lectureSchema.index({ userId: 1, createdAt: -1 })

module.exports = mongoose.model('Lecture', lectureSchema)
