const path = require('path')
const fs = require('fs')
const mongoose = require('mongoose')
const Lecture = require('../models/Lecture')
const StudyMaterial = require('../models/StudyMaterial')
const ReviewSchedule = require('../models/ReviewSchedule')
const { uploadDirectory } = require('../middleware/upload')
const { success, appError } = require('../utils/responses')

function validateStudyMaterial(value) {
  if (!value || typeof value.summary !== 'string' || !value.summary.trim() || value.summary.length > 20000) throw appError(422, 'INVALID_STUDY_MATERIAL', 'The processing workflow returned an invalid summary.')
  if (!Array.isArray(value.keyPoints) || !value.keyPoints.length || value.keyPoints.length > 25 || value.keyPoints.some((point) => typeof point !== 'string' || !point.trim() || point.length > 1000)) throw appError(422, 'INVALID_STUDY_MATERIAL', 'The processing workflow returned invalid key points.')
  if (!Array.isArray(value.flashcards) || value.flashcards.length !== 5 || value.flashcards.some((card) => typeof card.question !== 'string' || typeof card.answer !== 'string' || !card.question.trim() || !card.answer.trim())) throw appError(422, 'INVALID_STUDY_MATERIAL', 'The workflow must return exactly five question-and-answer flashcards.')
  if (!Array.isArray(value.quizQuestions) || value.quizQuestions.length !== 5 || value.quizQuestions.some((question) => typeof question.question !== 'string' || !Array.isArray(question.options) || question.options.length !== 4 || !question.options.every((option) => typeof option === 'string' && option.trim()) || !Number.isInteger(question.correctAnswer) || question.correctAnswer < 0 || question.correctAnswer > 3 || typeof question.explanation !== 'string' || typeof question.topic !== 'string')) throw appError(422, 'INVALID_STUDY_MATERIAL', 'The workflow must return exactly five MCQs with four options, a correct-answer index, explanation, and topic.')
  if (!Array.isArray(value.topics) || value.topics.length < 3 || value.topics.length > 10 || value.topics.some((topic) => typeof topic !== 'string' && typeof topic?.name !== 'string')) throw appError(422, 'INVALID_STUDY_MATERIAL', 'The processing workflow must return three to ten valid topics.')
}

async function deliverFile(req, res) {
  const lecture = await Lecture.findById(req.params.id).select('+filePath')
  if (!lecture) throw appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.')
  const safePath = path.resolve(lecture.filePath)
  if (!safePath.startsWith(`${path.resolve(uploadDirectory)}${path.sep}`)) throw appError(404, 'FILE_NOT_FOUND', 'Lecture file not found.')
  await fs.promises.access(safePath, fs.constants.R_OK)
  res.type(path.extname(lecture.originalFileName).toLowerCase())
  res.set('Content-Disposition', `attachment; filename="${path.basename(lecture.originalFileName).replace(/["\r\n]/g, '')}"`)
  return res.sendFile(safePath)
}

async function saveMaterial(req, res) {
  const { lectureId, processingStatus, processingError, ...payload } = req.body
  if (!mongoose.isValidObjectId(lectureId) || lectureId !== req.params.id) throw appError(400, 'INVALID_LECTURE_ID', 'The callback lecture ID is invalid.')
  const lecture = await Lecture.findById(lectureId)
  if (!lecture) throw appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.')
  if (processingStatus === 'failed') {
    lecture.processingStatus = 'failed'
    lecture.processingError = typeof processingError === 'string' ? processingError.slice(0, 500) : 'The processing workflow failed. Check its execution log and configuration.'
    await lecture.save()
    return success(res, { lecture })
  }
  validateStudyMaterial(payload)
  const topicNames = [...new Set(payload.topics.map((topic) => typeof topic === 'string' ? topic.trim() : topic.name.trim()).filter(Boolean))]
  const material = await StudyMaterial.findOneAndUpdate(
    { lectureId: lecture._id, userId: lecture.userId },
    { $set: { ...payload, topics: topicNames.map((name) => ({ name })), lectureId: lecture._id, userId: lecture.userId } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  )
  lecture.processingStatus = 'completed'
  lecture.processingError = ''
  await lecture.save()
  await Promise.all(topicNames.map((topic) => ReviewSchedule.findOneAndUpdate(
    { userId: lecture.userId, lectureId: lecture._id, topic },
    { $setOnInsert: { nextReviewAt: new Date(), intervalDays: 0, easeFactor: 2.5, repetitions: 0 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )))
  return success(res, { lecture, material })
}

async function updateStatus(req, res) {
  const { lectureId, processingStatus, processingError } = req.body
  if (!mongoose.isValidObjectId(lectureId) || lectureId !== req.params.id) throw appError(400, 'INVALID_LECTURE_ID', 'The callback lecture ID is invalid.')
  if (!['failed', 'processing'].includes(processingStatus)) throw appError(400, 'INVALID_STATUS', 'Only failed or processing status updates are accepted.')
  const lecture = await Lecture.findById(lectureId)
  if (!lecture) throw appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.')
  lecture.processingStatus = processingStatus
  lecture.processingError = processingStatus === 'failed' ? String(processingError || 'The processing workflow failed.').slice(0, 500) : ''
  await lecture.save()
  return success(res, { lecture })
}

async function getDueReminders(req, res) {
  const now = new Date()
  const schedules = await ReviewSchedule.find({ nextReviewAt: { $lte: now }, deliveryStatus: { $ne: 'sent' } }).sort({ nextReviewAt: 1 }).limit(200).populate('userId', 'telegramChatId').populate('lectureId', 'title')
  const tasks = await Promise.all(schedules.filter((schedule) => schedule.userId?.telegramChatId).map(async (schedule) => {
    const [material, mastery] = await Promise.all([
      StudyMaterial.findOne({ lectureId: schedule.lectureId?._id, userId: schedule.userId._id }).select('flashcards quizQuestions'),
      require('../models/TopicMastery').findOne({ userId: schedule.userId._id, topic: schedule.topic }).select('masteryScore'),
    ])
    if (!material || !material.flashcards.length) return null
    const flashcard = material.flashcards[0]
    const topicQuestion = material.quizQuestions.find((question) => question.topic.toLowerCase() === schedule.topic.toLowerCase())
    const question = topicQuestion?.question || flashcard?.question
    if (!question) return null
    return { scheduleId: schedule._id, userId: schedule.userId._id, telegramChatId: schedule.userId.telegramChatId, lectureId: schedule.lectureId._id, lectureTitle: schedule.lectureId.title, topic: schedule.topic, question, dueAt: schedule.nextReviewAt, masteryScore: mastery?.masteryScore ?? 0 }
  }))
  const readyTasks = tasks.filter(Boolean).sort((a, b) => a.masteryScore - b.masteryScore || a.dueAt - b.dueAt)
  return success(res, { tasks: readyTasks })
}

async function updateReminderDelivery(req, res) {
  const { scheduleId, status } = req.body
  if (!mongoose.isValidObjectId(scheduleId) || !['sent', 'failed'].includes(status)) throw appError(400, 'INVALID_DELIVERY', 'The delivery update is invalid.')
  const schedule = await ReviewSchedule.findByIdAndUpdate(scheduleId, { $set: { deliveryStatus: status, ...(status === 'sent' ? { lastDeliveredAt: new Date() } : {}) } }, { new: true })
  if (!schedule) throw appError(404, 'REVIEW_NOT_FOUND', 'Revision schedule not found.')
  return success(res, { scheduleId: schedule._id, status: schedule.deliveryStatus })
}

module.exports = { deliverFile, saveMaterial, updateStatus, getDueReminders, updateReminderDelivery }
