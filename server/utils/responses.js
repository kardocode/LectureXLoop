function success(res, data, status = 200) {
  return res.status(status).json({ success: true, data })
}

function appError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

module.exports = { success, appError }
