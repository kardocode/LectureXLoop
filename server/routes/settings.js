const express = require('express')
const { body } = require('express-validator')
const { requireAuth } = require('../middleware/auth')
const { asyncRoute, handleValidation } = require('../middleware/validation')
const { updateProfile, updateTelegram } = require('../controllers/settingsController')

const router = express.Router()
router.patch('/profile', requireAuth, [body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'), body('email').isEmail().withMessage('Enter a valid email address.').isLength({ max: 254 }), handleValidation], asyncRoute(updateProfile))
router.patch('/telegram', requireAuth, [body('telegramChatId').isString().trim().isLength({ max: 64 }).withMessage('Telegram chat ID is too long.'), handleValidation], asyncRoute(updateTelegram))
module.exports = router
