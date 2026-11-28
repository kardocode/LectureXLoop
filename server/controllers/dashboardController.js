const Lecture = require('../models/Lecture')
const QuizAttempt = require('../models/QuizAttempt')
const ReviewSchedule = require('../models/ReviewSchedule')
const TopicMastery = require('../models/TopicMastery')
const mongoose = require('mongoose')
const { success } = require('../utils/responses')

async function getStats(req, res) {
  const userId = req.user.id
  const [lectureCount, completedQuizCount, scoreResult, recentLectures, dueSchedules, weakTopics] = await Promise.all([
    Lecture.countDocuments({ userId }),
    QuizAttempt.countDocuments({ userId }),
    QuizAttempt.aggregate([{ $match: { userId: new mongoose.Types.ObjectId(userId) } }, { $group: { _id: null, average: { $avg: '$percentage' } } }]),
    Lecture.find({ userId }).sort({ createdAt: -1 }).limit(5),
    ReviewSchedule.find({ userId, nextReviewAt: { $lte: new Date() } }).sort({ nextReviewAt: 1 }).limit(5).populate('lectureId', 'title'),
    TopicMastery.find({ userId, attempts: { $gt: 0 }, accuracy: { $lt: 60 } }).sort({ accuracy: 1 }).limit(5),
  ])
  const topicsNeedingRevision = dueSchedules.map((schedule) => ({
    topic: schedule.topic,
    lectureId: schedule.lectureId?._id,
    lectureTitle: schedule.lectureId?.title,
    nextReviewAt: schedule.nextReviewAt,
  }))
  const averageQuizScore = scoreResult[0]?.average == null ? null : Math.round(scoreResult[0].average)
  return success(res, { lectureCount, completedQuizCount, averageQuizScore, topicsNeedingRevision, weakTopics, recentLectures })
}

module.exports = { getStats }
