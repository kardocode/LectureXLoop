const express = require('express')
const { body } = require('express-validator')
const rateLimit = require('express-rate-limit')
const { register, login, me } = require('../controllers/authController')
const { requireAuth } = require('../middleware/auth')
const { asyncRoute, handleValidation } = require('../middleware/validation')

const router = express.Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Please wait and try again.' } } })
const emailValidator = body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail().isLength({ max: 254 })

router.post('/register', authLimiter, [body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'), emailValidator, body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be 8 to 128 characters.'), handleValidation], asyncRoute(register))
router.post('/login', authLimiter, [emailValidator, body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be 8 to 128 characters.'), handleValidation], asyncRoute(login))
router.get('/me', requireAuth, asyncRoute(me))

module.exports = router
