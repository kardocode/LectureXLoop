const express = require('express')
const { body, param } = require('express-validator')
const { requireAuth } = require('../middleware/auth')
const { asyncRoute, handleValidation } = require('../middleware/validation')
const { getDue, getUpcoming, complete } = require('../controllers/revisionController')

const router = express.Router()
router.get('/due', requireAuth, asyncRoute(getDue))
router.get('/upcoming', requireAuth, asyncRoute(getUpcoming))
router.post('/:id/complete', requireAuth, [param('id').isMongoId().withMessage('Review ID is invalid.'), body('quality').isInt({ min: 0, max: 5 }).withMessage('Quality must be between 0 and 5.'), handleValidation], asyncRoute(complete))
module.exports = router
