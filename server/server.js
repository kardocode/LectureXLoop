require('dotenv').config()
const app = require('./app')
const { connectDatabase } = require('./config/database')

const port = Number(process.env.PORT) || 3000
let server

async function start() {
  try {
    await connectDatabase()
    console.log('[database] connected successfully')
  } catch (error) {
    console.warn('[database] MongoDB connection failed; continuing in development mode without the database.')
    console.warn(error.message)
  }
  server = app.listen(port, () => console.log(`LectureLoop API listening on http://localhost:${port}`))
}

start().catch((error) => {
  console.error('[startup-error]', error.message)
  process.exitCode = 1
})

async function shutdown(signal) {
  console.log(`${signal} received; shutting down gracefully.`)
  if (server) server.close(() => process.exit(0))
  else process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
