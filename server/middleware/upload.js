const multer = require('multer')
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')

const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'))
fs.mkdirSync(uploadDirectory, { recursive: true })
const allowedExtensions = new Set(['.pdf', '.mp3', '.wav'])
const maxUploadBytes = (Number(process.env.MAX_UPLOAD_MB) || 50) * 1024 * 1024

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
})

function fileFilter(_req, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase()
  if (!allowedExtensions.has(extension)) return callback(Object.assign(new Error('Choose a PDF, MP3, or WAV file.'), { statusCode: 400, code: 'INVALID_FILE_TYPE' }))
  const acceptedMime = extension === '.pdf' ? file.mimetype === 'application/pdf' : file.mimetype.startsWith('audio/') || file.mimetype === 'application/octet-stream'
  if (!acceptedMime) return callback(Object.assign(new Error('The file extension and content type do not match.'), { statusCode: 400, code: 'INVALID_FILE_TYPE' }))
  return callback(null, true)
}

const upload = multer({ storage, fileFilter, limits: { fileSize: maxUploadBytes, files: 1 } })

async function validateMagicBytes(filePath, extension) {
  const handle = await fs.promises.open(filePath, 'r')
  try {
    const buffer = Buffer.alloc(12)
    const { bytesRead } = await handle.read(buffer, 0, 12, 0)
    if (extension === '.pdf') return buffer.subarray(0, bytesRead).toString('ascii').startsWith('%PDF-')
    if (extension === '.wav') return bytesRead >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WAVE'
    if (extension === '.mp3') {
      const id3 = bytesRead >= 3 && buffer.toString('ascii', 0, 3) === 'ID3'
      const frame = bytesRead >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0
      return id3 || frame
    }
    return false
  } finally {
    await handle.close()
  }
}

module.exports = { upload, uploadDirectory, validateMagicBytes }
