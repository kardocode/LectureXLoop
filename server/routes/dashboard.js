const express = require('express')
const { requireAuth } = require('../middleware/auth')
const { asyncRoute } = require('../middleware/validation')
const { getStats } = require('../controllers/dashboardController')

const router = express.Router()
router.get('/stats', requireAuth, asyncRoute(getStats))
module.exports = router
