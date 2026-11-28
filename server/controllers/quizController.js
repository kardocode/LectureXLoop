const mongoose = require('mongoose')
const StudyMaterial = require('../models/StudyMaterial')
const QuizAttempt = require('../models/QuizAttempt')
const TopicMastery = require('../models/TopicMastery')
const ReviewSchedule = require('../models/ReviewSchedule')
const { updateSchedule } = require('../utils/sm2')
const { success, appError } = require('../utils/responses')

async function getReviewSchedule(req, id) {
  if (!id) return null
  if (!mongoose.isValidObjectId(id)) throw appError(404, 'REVIEW_NOT_FOUND', 'Revision schedule not found.')
  const schedule = await ReviewSchedule.findOne({ _id: id, userId: req.user.id, lectureId: req.lecture._id })
  if (!schedule) throw appError(404, 'REVIEW_NOT_FOUND', 'Revision schedule not found.')
  return schedule
}

function selectQuestions(material, schedule) {
  if (!schedule) return material.quizQuestions
  return material.quizQuestions.filter((question) => question.topic.trim().toLowerCase() === schedule.topic.trim().toLowerCase())
}

async function getQuiz(req, res) {
  const material = await StudyMaterial.findOne({ lectureId: req.lecture._id, userId: req.user.id }).select('quizQuestions')
  if (!material) throw appError(404, 'QUIZ_NOT_READY', 'The lecture quiz is not available yet.')
  const schedule = await getReviewSchedule(req, req.query.reviewId)
  const questions = selectQuestions(material, schedule)
  if (!questions.length) throw appError(404, 'QUIZ_EMPTY', schedule ? 'No quiz questions match this revision topic.' : 'No quiz questions are available for this lecture.')
  return success(res, { lectureId: req.lecture._id, lectureTitle: req.lecture.title, reviewTopic: schedule?.topic || null, questions: questions.map((question) => ({ _id: question._id, question: question.question, options: question.options, topic: question.topic })) })
}

async function submitQuiz(req, res) {
  const material = await StudyMaterial.findOne({ lectureId: req.lecture._id, userId: req.user.id })
  if (!material || !material.quizQuestions.length) throw appError(404, 'QUIZ_NOT_READY', 'The lecture quiz is not available yet.')
  const schedule = await getReviewSchedule(req, req.body.reviewId)
  const questions = selectQuestions(material, schedule)
  if (!questions.length) throw appError(404, 'QUIZ_EMPTY', 'No quiz questions match this revision topic.')
  const submitted = new Map(req.body.answers.map((answer) => [String(answer.questionId), Number(answer.selectedAnswer)]))
  const validIds = new Set(questions.map((question) => String(question._id)))
  if (submitted.size !== req.body.answers.length || [...submitted.keys()].some((id) => !validIds.has(id))) throw appError(400, 'INVALID_ANSWERS', 'The submitted answers do not match this quiz.')
  if (submitted.size !== questions.length) throw appError(400, 'ANSWERS_INCOMPLETE', 'Answer every quiz question before submitting.')
  const graded = questions.map((question) => {
    const selectedAnswer = submitted.get(String(question._id))
    const isCorrect = selectedAnswer === question.correctAnswer
    return { questionId: question._id, selectedAnswer, correctAnswer: question.correctAnswer, isCorrect, question: question.question, options: question.options, explanation: question.explanation, topic: question.topic }
  })
  const score = graded.filter((answer) => answer.isCorrect).length
  const totalQuestions = graded.length
  const percentage = Math.round((score / totalQuestions) * 100)
  const topicBuckets = new Map()
  for (const answer of graded) {
    const result = topicBuckets.get(answer.topic) || { topic: answer.topic, correct: 0, total: 0 }
    result.total += 1
    if (answer.isCorrect) result.correct += 1
    topicBuckets.set(answer.topic, result)
  }
  const topicResults = [...topicBuckets.values()].map((topic) => ({ ...topic, accuracy: Math.round((topic.correct / topic.total) * 100) }))
  const attempt = await QuizAttempt.create({
    userId: req.user.id,
    lectureId: req.lecture._id,
    score,
    totalQuestions,
    percentage,
    answers: graded.map(({ questionId, selectedAnswer, correctAnswer, isCorrect }) => ({ questionId, selectedAnswer, correctAnswer, isCorrect })),
    topicResults,
  })

  for (const result of topicResults) {
    const previous = await TopicMastery.findOne({ userId: req.user.id, topic: result.topic })
    const newAttempts = (previous?.attempts || 0) + result.total
    const newCorrect = (previous?.correctAnswers || 0) + result.correct
    await TopicMastery.findOneAndUpdate(
      { userId: req.user.id, topic: result.topic },
      { $set: { attempts: newAttempts, correctAnswers: newCorrect, accuracy: Math.round(newCorrect / newAttempts * 100), masteryScore: Math.round(newCorrect / newAttempts * 100), lastAttemptAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    const currentSchedule = schedule || await ReviewSchedule.findOne({ userId: req.user.id, lectureId: req.lecture._id, topic: result.topic })
    const scheduleUpdate = updateSchedule({
      quality: Math.round(result.accuracy / 20),
      intervalDays: currentSchedule?.intervalDays || 0,
      easeFactor: currentSchedule?.easeFactor || 2.5,
      repetitions: currentSchedule?.repetitions || 0,
    })
    await ReviewSchedule.findOneAndUpdate(
      { userId: req.user.id, lectureId: req.lecture._id, topic: result.topic },
      { $set: { ...scheduleUpdate, deliveryStatus: 'pending' }, $setOnInsert: { userId: req.user.id, lectureId: req.lecture._id, topic: result.topic } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  }
  return success(res, { attempt, score, totalQuestions, percentage, answers: graded, topicResults }, 201)
}

async function listAttempts(req, res) {
  const attempts = await QuizAttempt.find({ userId: req.user.id }).sort({ attemptedAt: -1 }).limit(100).populate('lectureId', 'title subject')
  return success(res, { attempts })
}

module.exports = { getQuiz, submitQuiz, listAttempts }
