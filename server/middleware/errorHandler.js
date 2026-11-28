function notFound(req, res, next) {
  const error = new Error(`Route ${req.method} ${req.path} was not found.`)
  error.statusCode = 404
  error.code = 'NOT_FOUND'
  next(error)
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.type === 'entity.parse.failed') {
    error.statusCode = 400
    error.code = 'MALFORMED_JSON'
    error.message = 'The request body contains invalid JSON.'
  } else if (error.type === 'entity.too.large') {
    error.statusCode = 413
    error.code = 'REQUEST_TOO_LARGE'
    error.message = 'The request body exceeds the configured size limit.'
  } else if (error.code === 11000) {
    error.statusCode = 409
    error.code = 'DUPLICATE_VALUE'
    error.message = 'This value is already in use.'
  } else if (error.name === 'ValidationError') {
    error.statusCode = 400
    error.code = 'VALIDATION_ERROR'
    error.message = 'The submitted data is not valid.'
  }
  if (error.name === 'MulterError') {
    error.statusCode = 400
    error.code = error.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR'
    error.message = error.code === 'FILE_TOO_LARGE' ? 'The uploaded file exceeds the configured size limit.' : 'The file could not be uploaded.'
  }
  const status = error.statusCode || error.status || 500
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : error.message || 'An unexpected server error occurred.'
  if (status >= 500) console.error('[api-error]', error.code || error.name, error.message)
  return res.status(status).json({ success: false, error: { code: error.code || 'INTERNAL_ERROR', message, ...(error.fields ? { fields: error.fields } : {}) } })
}

module.exports = { notFound, errorHandler }
