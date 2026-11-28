const { validationResult } = require('express-validator')
const { appError } = require('../utils/responses')

function handleValidation(req, res, next) {
  const result = validationResult(req)
  if (result.isEmpty()) return next()
  return next(Object.assign(appError(400, 'VALIDATION_ERROR', 'Please check the submitted information.'), {
    fields: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
  }))
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

module.exports = { handleValidation, asyncRoute }
