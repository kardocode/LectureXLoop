const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  telegramChatId: { type: String, trim: true, maxlength: 64, default: '' },
}, { timestamps: { createdAt: true, updatedAt: true }, toJSON: { transform: (_doc, ret) => { delete ret.passwordHash; delete ret.__v; return ret } } })

module.exports = mongoose.model('User', userSchema)
