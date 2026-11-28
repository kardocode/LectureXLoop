const mongoose = require('mongoose')

const reviewScheduleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true, index: true },
  topic: { type: String, required: true, trim: true, maxlength: 160 },
  intervalDays: { type: Number, default: 0, min: 0 },
  easeFactor: { type: Number, default: 2.5, min: 1.3 },
  repetitions: { type: Number, default: 0, min: 0 },
  nextReviewAt: { type: Date, required: true, index: true },
  lastReviewedAt: { type: Date },
  deliveryStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  lastDeliveredAt: { type: Date },
}, { timestamps: true, versionKey: false })
reviewScheduleSchema.index({ userId: 1, nextReviewAt: 1 })

module.exports = mongoose.model('ReviewSchedule', reviewScheduleSchema)
