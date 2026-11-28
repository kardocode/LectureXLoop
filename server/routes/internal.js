const express = require('express')
const { body, param } = require('express-validator')
const { requireInternalSecret, requireN8nSecret } = require('../middleware/auth')
const { asyncRoute, handleValidation } = require('../middleware/validation')
const { deliverFile, saveMaterial, updateStatus, getDueReminders, updateReminderDelivery } = require('../controllers/internalController')

const router = express.Router()
router.get('/lectures/:id/file', requireN8nSecret, [param('id').isMongoId().withMessage('Lecture ID is invalid.'), handleValidation], asyncRoute(deliverFile))
router.post('/lectures/:id/material', requireInternalSecret, [param('id').isMongoId().withMessage('Lecture ID is invalid.'), body('lectureId').isMongoId().withMessage('Lecture ID is invalid.'), handleValidation], asyncRoute(saveMaterial))
router.post('/lectures/:id/status', requireInternalSecret, [param('id').isMongoId().withMessage('Lecture ID is invalid.'), body('lectureId').isMongoId().withMessage('Lecture ID is invalid.'), body('processingStatus').isIn(['failed', 'processing']).withMessage('Status is invalid.'), handleValidation], asyncRoute(updateStatus))
router.get('/revision/due', requireInternalSecret, asyncRoute(getDueReminders))
router.post('/revision/delivery', requireInternalSecret, [body('scheduleId').isMongoId().withMessage('Review ID is invalid.'), body('status').isIn(['sent', 'failed']).withMessage('Delivery status is invalid.'), handleValidation], asyncRoute(updateReminderDelivery))
module.exports = router
