const express = require('express')
const { body, param, query } = require('express-validator')
const { requireAuth } = require('../middleware/auth')
const { requireOwnedLecture } = require('../middleware/ownership')
const { asyncRoute, handleValidation } = require('../middleware/validation')
const { getQuiz, submitQuiz, listAttempts } = require('../controllers/quizController')

const router = express.Router()
const idValidation = [param('id').isMongoId().withMessage('Lecture ID is invalid.'), handleValidation]
router.get('/attempts', requireAuth, asyncRoute(listAttempts))
router.get('/lectures/:id/quiz', requireAuth, idValidation, [query('reviewId').optional().isMongoId().withMessage('Review ID is invalid.'), handleValidation], requireOwnedLecture, asyncRoute(getQuiz))
router.post('/lectures/:id/quiz/submit', requireAuth, idValidation, requireOwnedLecture, [body('reviewId').optional().isMongoId().withMessage('Review ID is invalid.'), body('answers').isArray({ min: 1, max: 50 }).withMessage('Answers must be a list.'), body('answers.*.questionId').isMongoId().withMessage('Question ID is invalid.'), body('answers.*.selectedAnswer').isInt({ min: 0, max: 3 }).withMessage('Choose one of the four answer options.'), handleValidation], asyncRoute(submitQuiz))

module.exports = router
