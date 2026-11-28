const mongoose = require('mongoose')

const flashcardSchema = new mongoose.Schema({
  question: { type: String, required: true, maxlength: 2000 },
  answer: { type: String, required: true, maxlength: 4000 },
}, { _id: true })

const quizQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true, maxlength: 2000 },
  options: { type: [String], required: true, validate: (options) => options.length === 4 },
  correctAnswer: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String, required: true, maxlength: 3000 },
  topic: { type: String, required: true, maxlength: 160 },
}, { _id: true })

const topicSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 160 },
  masteryScore: { type: Number, min: 0, max: 100, default: 0 },
}, { _id: false })

const studyMaterialSchema = new mongoose.Schema({
  lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  summary: { type: String, required: true, maxlength: 20000 },
  keyPoints: { type: [String], default: [] },
  flashcards: { type: [flashcardSchema], default: [] },
  quizQuestions: { type: [quizQuestionSchema], default: [] },
  topics: { type: [topicSchema], default: [] },
}, { timestamps: { createdAt: true, updatedAt: false } })
studyMaterialSchema.index({ userId: 1, lectureId: 1 })

module.exports = mongoose.model('StudyMaterial', studyMaterialSchema)
