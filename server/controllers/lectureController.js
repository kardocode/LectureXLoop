const fs = require('fs/promises')
const path = require('path')
const axios = require('axios')
const Lecture = require('../models/Lecture')
const StudyMaterial = require('../models/StudyMaterial')
const QuizAttempt = require('../models/QuizAttempt')
const ReviewSchedule = require('../models/ReviewSchedule')
const { uploadDirectory, validateMagicBytes } = require('../middleware/upload')
const { success, appError } = require('../utils/responses')

async function uploadLecture(req, res) {
  if (!req.file) throw appError(400, 'FILE_REQUIRED', 'Choose a PDF, MP3, or WAV file.')
  const extension = path.extname(req.file.originalname).toLowerCase()
  try {
    if (!await validateMagicBytes(req.file.path, extension)) throw appError(400, 'INVALID_FILE_CONTENT', 'The file content does not match a supported PDF or audio file.')
    const fileType = extension === '.pdf' ? 'pdf' : 'audio'
    const lecture = await Lecture.create({
      userId: req.user.id,
      title: req.body.title,
      subject: req.body.subject,
      originalFileName: path.basename(req.file.originalname).slice(0, 255),
      filePath: req.file.path,
      fileType,
      processingStatus: 'uploaded',
    })
    if (!process.env.N8N_WEBHOOK_URL || !process.env.N8N_SHARED_SECRET) {
      lecture.processingStatus = 'failed'
      lecture.processingError = 'Lecture processing is not configured. Set N8N_WEBHOOK_URL and N8N_SHARED_SECRET on the server.'
      await lecture.save()
      return success(res, { lecture: lecture.toJSON() }, 202)
    }
    lecture.processingStatus = 'processing'
    await lecture.save()
    const fileBaseUrl = process.env.API_PUBLIC_URL || 'http://host.docker.internal:3000'
    try {
      await axios.post(process.env.N8N_WEBHOOK_URL, {
        lectureId: lecture._id.toString(),
        title: lecture.title,
        subject: lecture.subject,
        originalFileName: lecture.originalFileName,
        fileType: lecture.fileType,
        fileUrl: `${fileBaseUrl}/api/internal/lectures/${lecture._id}/file`,
        callbackUrl: `${fileBaseUrl}/api/internal/lectures/${lecture._id}/material`,
        statusUrl: `${fileBaseUrl}/api/internal/lectures/${lecture._id}/status`,
      }, { headers: { 'x-lectureloop-secret': process.env.N8N_SHARED_SECRET }, timeout: 7000 })
    } catch (error) {
      lecture.processingStatus = 'failed'
      lecture.processingError = error.code === 'ECONNABORTED'
        ? 'The processing workflow did not accept the job in time. Check that n8n is running and try uploading again.'
        : 'The processing workflow could not be reached. Check the n8n webhook URL and credentials.'
      await lecture.save()
    }
    return success(res, { lecture: lecture.toJSON() }, 202)
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {})
    throw error
  }
}

async function listLectures(req, res) {
  const lectures = await Lecture.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100)
  return success(res, { lectures })
}

async function getLecture(req, res) {
  return success(res, { lecture: req.lecture })
}

async function getMaterial(req, res) {
  const material = await StudyMaterial.findOne({ lectureId: req.lecture._id, userId: req.user.id }).select('summary keyPoints flashcards topics createdAt')
  if (!material) throw appError(404, 'MATERIAL_NOT_READY', 'Study materials are not available yet.')
  return success(res, { material })
}

async function deleteLecture(req, res) {
  const lecture = await Lecture.findOne({ _id: req.lecture._id, userId: req.user.id }).select('+filePath')
  if (!lecture) throw appError(404, 'LECTURE_NOT_FOUND', 'Lecture not found.')
  await Promise.all([
    StudyMaterial.deleteOne({ lectureId: lecture._id, userId: req.user.id }),
    QuizAttempt.deleteMany({ lectureId: lecture._id, userId: req.user.id }),
    ReviewSchedule.deleteMany({ lectureId: lecture._id, userId: req.user.id }),
  ])
  const safeRoot = path.resolve(uploadDirectory)
  const safePath = path.resolve(lecture.filePath)
  if (safePath.startsWith(`${safeRoot}${path.sep}`)) await fs.unlink(safePath).catch(() => {})
  await lecture.deleteOne()
  return success(res, { deleted: true })
}

module.exports = { uploadLecture, listLectures, getLecture, getMaterial, deleteLecture }
