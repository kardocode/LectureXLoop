const mongoose = require('mongoose')
const ReviewSchedule = require('../models/ReviewSchedule')
const TopicMastery = require('../models/TopicMastery')
const { success, appError } = require('../utils/responses')
const { updateSchedule } = require('../utils/sm2')

function reviewView(item) {
  return { _id: item._id, topic: item.topic, lectureId: item.lectureId?._id || item.lectureId, lectureTitle: item.lectureId?.title || 'Lecture', nextReviewAt: item.nextReviewAt, intervalDays: item.intervalDays, deliveryStatus: item.deliveryStatus }
}

async function getDue(req, res) {
  const [items, weakTopics] = await Promise.all([
    ReviewSchedule.find({ userId: req.user.id, nextReviewAt: { $lte: new Date() } }).sort({ nextReviewAt: 1 }).limit(100).populate('lectureId', 'title'),
    TopicMastery.find({ userId: req.user.id, attempts: { $gt: 0 }, accuracy: { $lt: 60 } }).sort({ accuracy: 1 }).limit(20),
  ])
  return success(res, { reviews: items.map(reviewView), weakTopics })
}

async function getUpcoming(req, res) {
  const now = new Date()
  const items = await ReviewSchedule.find({ userId: req.user.id, nextReviewAt: { $gt: now } }).sort({ nextReviewAt: 1 }).limit(100).populate('lectureId', 'title')
  return success(res, { reviews: items.map(reviewView) })
}

async function complete(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw appError(404, 'REVIEW_NOT_FOUND', 'Revision schedule not found.')
  const schedule = await ReviewSchedule.findOne({ _id: req.params.id, userId: req.user.id })
  if (!schedule) throw appError(404, 'REVIEW_NOT_FOUND', 'Revision schedule not found.')
  Object.assign(schedule, updateSchedule({ quality: req.body.quality, intervalDays: schedule.intervalDays, easeFactor: schedule.easeFactor, repetitions: schedule.repetitions }))
  schedule.deliveryStatus = 'pending'
  await schedule.save()
  return success(res, { review: reviewView(schedule) })
}

module.exports = { getDue, getUpcoming, complete, reviewView }
