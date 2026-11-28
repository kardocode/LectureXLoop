const mongoose = require('mongoose')

const topicMasterySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true, trim: true, maxlength: 160 },
  attempts: { type: Number, default: 0, min: 0 },
  correctAnswers: { type: Number, default: 0, min: 0 },
  accuracy: { type: Number, default: 0, min: 0, max: 100 },
  masteryScore: { type: Number, default: 0, min: 0, max: 100 },
  lastAttemptAt: { type: Date },
}, { versionKey: false })
topicMasterySchema.index({ userId: 1, topic: 1 }, { unique: true })

module.exports = mongoose.model('TopicMastery', topicMasterySchema)
