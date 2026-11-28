process.env.NODE_ENV = 'test'
const test = require('node:test')
const assert = require('node:assert/strict')
const request = require('supertest')
const app = require('../app')

test('health reports API is available without exposing config', async () => {
  const response = await request(app).get('/health').expect(200)
  assert.equal(response.body.success, true)
  assert.equal(response.body.data.status, 'ok')
  assert.equal(JSON.stringify(response.body).includes('JWT_SECRET'), false)
})

test('protected routes reject requests without a bearer token', async () => {
  const response = await request(app).get('/api/dashboard/stats').expect(401)
  assert.equal(response.body.error.code, 'AUTH_REQUIRED')
})

test('authentication route validates registration before touching MongoDB', async () => {
  const response = await request(app).post('/api/auth/register').send({ name: 'A', email: 'invalid', password: 'short' }).expect(400)
  assert.equal(response.body.success, false)
  assert.equal(response.body.error.code, 'VALIDATION_ERROR')
  assert.ok(Array.isArray(response.body.error.fields))
})

test('unknown API routes return a consistent JSON error', async () => {
  const response = await request(app).get('/api/does-not-exist').expect(404)
  assert.equal(response.body.error.code, 'NOT_FOUND')
  assert.equal(typeof response.body.error.message, 'string')
})
