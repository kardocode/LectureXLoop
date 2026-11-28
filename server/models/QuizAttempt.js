const mongoose = require('mongoose')

const quizAttemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true, index: true },
  score: { type: Number, required: true, min: 0 },
  totalQuestions: { type: Number, required: true, min: 1 },
  percentage: { type: Number, required: true, min: 0, max: 100 },
  answers: [{ questionId: mongoose.Schema.Types.ObjectId, selectedAnswer: Number, correctAnswer: Number, isCorrect: Boolean }],
  topicResults: [{ topic: String, correct: Number, total: Number, accuracy: Number }],
  attemptedAt: { type: Date, default: Date.now, index: true },
}, { versionKey: false })
quizAttemptSchema.index({ userId: 1, attemptedAt: -1 })

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema)
