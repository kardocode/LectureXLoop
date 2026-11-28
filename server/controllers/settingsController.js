const User = require('../models/User')
const { success, appError } = require('../utils/responses')
const { publicUser } = require('./authController')

async function updateProfile(req, res) {
  const email = req.body.email.trim().toLowerCase()
  const conflict = await User.findOne({ email, _id: { $ne: req.user.id } }).select('_id')
  if (conflict) throw appError(409, 'EMAIL_IN_USE', 'An account with this email already exists.')
  const user = await User.findByIdAndUpdate(req.user.id, { name: req.body.name.trim(), email }, { new: true, runValidators: true })
  if (!user) throw appError(404, 'USER_NOT_FOUND', 'Account not found.')
  return success(res, { user: publicUser(user) })
}

async function updateTelegram(req, res) {
  const user = await User.findByIdAndUpdate(req.user.id, { telegramChatId: req.body.telegramChatId.trim() }, { new: true, runValidators: true })
  if (!user) throw appError(404, 'USER_NOT_FOUND', 'Account not found.')
  return success(res, { user: publicUser(user) })
}

module.exports = { updateProfile, updateTelegram }
