const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { success, appError } = require('../utils/responses')

function createToken(user) {
  if (!process.env.JWT_SECRET) throw appError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured. Set JWT_SECRET on the server.')
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })
}

function publicUser(user) {
  return { _id: user._id, name: user.name, email: user.email, telegramChatId: user.telegramChatId || '' }
}

async function register(req, res) {
  const name = req.body.name.trim()
  const email = req.body.email.trim().toLowerCase()
  const existing = await User.findOne({ email }).select('_id')
  if (existing) throw appError(409, 'EMAIL_IN_USE', 'An account with this email already exists.')
  const passwordHash = await bcrypt.hash(req.body.password, 12)
  const user = await User.create({ name, email, passwordHash })
  return success(res, { token: createToken(user), user: publicUser(user) }, 201)
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) throw appError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  return success(res, { token: createToken(user), user: publicUser(user) })
}

async function me(req, res) {
  const user = await User.findById(req.user.id)
  if (!user) throw appError(401, 'INVALID_TOKEN', 'Your session is no longer valid. Please log in again.')
  return success(res, { user: publicUser(user) })
}

module.exports = { register, login, me, publicUser }
