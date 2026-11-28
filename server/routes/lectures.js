const express = require('express')
const { body, param } = require('express-validator')
const rateLimit = require('express-rate-limit')
const fs = require('fs/promises')
const { validationResult } = require('express-validator')
const { requireAuth } = require('../middleware/auth')
const { requireOwnedLecture } = require('../middleware/ownership')
const { upload } = require('../middleware/upload')
const { asyncRoute, handleValidation } = require('../middleware/validation')
const { uploadLecture, listLectures, getLecture, getMaterial, deleteLecture } = require('../controllers/lectureController')
const { appError } = require('../utils/responses')

const router = express.Router()
const uploadLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'UPLOAD_RATE_LIMITED', message: 'Too many uploads. Please wait and try again later.' } } })
const idValidation = [param('id').isMongoId().withMessage('Lecture ID is invalid.'), handleValidation]

async function cleanupOnValidation(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {})
    return next(Object.assign(appError(400, 'VALIDATION_ERROR', 'Please check the submitted information.'), { fields: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) }))
  }
  return next()
}

router.post('/upload', requireAuth, uploadLimiter, upload.single('file'), [body('title').isString().trim().isLength({ min: 1, max: 160 }).withMessage('Title must be between 1 and 160 characters.'), body('subject').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Subject must be between 1 and 100 characters.')], cleanupOnValidation, asyncRoute(uploadLecture))
router.get('/', requireAuth, asyncRoute(listLectures))
router.get('/:id/material', requireAuth, idValidation, requireOwnedLecture, asyncRoute(getMaterial))
router.get('/:id', requireAuth, idValidation, requireOwnedLecture, asyncRoute(getLecture))
router.delete('/:id', requireAuth, idValidation, requireOwnedLecture, asyncRoute(deleteLecture))

module.exports = router
