const test = require('node:test')
const assert = require('node:assert/strict')
const { updateSchedule } = require('./sm2')

test('SM-2 resets low-quality recall to a one-day interval', () => {
  const result = updateSchedule({ quality: 2, intervalDays: 10, easeFactor: 2.5, repetitions: 3, now: new Date('2026-01-01T00:00:00Z') })
  assert.equal(result.intervalDays, 1)
  assert.equal(result.repetitions, 0)
  assert.equal(result.nextReviewAt.toISOString(), '2026-01-02T00:00:00.000Z')
})

test('SM-2 increases intervals after successful recall', () => {
  const first = updateSchedule({ quality: 4, repetitions: 0, now: new Date('2026-01-01T00:00:00Z') })
  const second = updateSchedule({ quality: 4, intervalDays: 1, repetitions: 1, now: new Date('2026-01-01T00:00:00Z') })
  assert.equal(first.intervalDays, 1)
  assert.equal(second.intervalDays, 6)
  assert.equal(second.repetitions, 2)
})
