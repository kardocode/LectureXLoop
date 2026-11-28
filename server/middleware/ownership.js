const mongoose = require('mongoose')
const Lecture = require('../models/Lecture')
const { appError } = require('../utils/responses')

async function requireOwnedLecture(req, res, next) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) return next(appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.'))
  const lecture = await Lecture.findOne({ _id: id, userId: req.user.id })
  if (!lecture) return next(appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.'))
  req.lecture = lecture
  return next()
}

module.exports = { requireOwnedLecture }
