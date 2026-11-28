const mongoose = require('mongoose')

async function connectDatabase(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI is not configured. Copy .env.example to .env and set a MongoDB URI.')
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  return mongoose.connection
}

module.exports = { connectDatabase }
