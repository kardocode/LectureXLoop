const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const { appError } = require('../utils/responses')

function requireAuth(req, res, next) {
  const header = req.get('authorization') || ''
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) return next(appError(401, 'AUTH_REQUIRED', 'Please log in to continue.'))
  if (!process.env.JWT_SECRET) return next(appError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on this server.'))
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    req.user = { id: payload.sub }
    return next()
  } catch {
    return next(appError(401, 'INVALID_TOKEN', 'Your session has expired. Please log in again.'))
  }
}

function checkSharedSecret(req, expected) {
  const supplied = req.get('x-lectureloop-secret') || ''
  return Boolean(expected && supplied.length === expected.length && crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected)))
}

function requireInternalSecret(req, res, next) {
  if (!checkSharedSecret(req, process.env.N8N_CALLBACK_SECRET)) return next(appError(401, 'INVALID_INTEGRATION_SECRET', 'The integration credential is invalid.'))
  return next()
}

function requireN8nSecret(req, res, next) {
  if (!checkSharedSecret(req, process.env.N8N_SHARED_SECRET)) return next(appError(401, 'INVALID_INTEGRATION_SECRET', 'The integration credential is invalid.'))
  return next()
}

module.exports = { requireAuth, requireInternalSecret, requireN8nSecret }
