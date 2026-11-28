import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSummary, splitSummaryParagraphs } from '../src/utils/summary.js'

test('keeps a normal prose summary as-is', () => {
  assert.deepEqual(normalizeSummary('A clear lecture summary.'), {
    summary: 'A clear lecture summary.',
    keyPoints: [],
  })
})

test('unwraps the generated JSON summary and recovers key points', () => {
  const wrapped = JSON.stringify({
    summary: 'JavaScript uses lexical scope.\n\nThe event loop schedules queued work.',
    keyPoints: ['Variables have different scopes.', 'The call stack is LIFO.'],
    flashcards: [{ question: 'What is scope?', answer: 'Where variables are accessible.' }],
  })

  const normalized = normalizeSummary(wrapped)
  assert.equal(normalized.summary, 'JavaScript uses lexical scope.\n\nThe event loop schedules queued work.')
  assert.deepEqual(normalized.keyPoints, ['Variables have different scopes.', 'The call stack is LIFO.'])
  assert.deepEqual(splitSummaryParagraphs(normalized.summary), [
    'JavaScript uses lexical scope.',
    'The event loop schedules queued work.',
  ])
})

test('unwraps fenced and JSON-string-encoded material without showing the wrapper', () => {
  const json = JSON.stringify({ summary: 'Readable summary text.' })
  assert.equal(normalizeSummary(`\`\`\`json\n${json}\n\`\`\``).summary, 'Readable summary text.')
  assert.equal(normalizeSummary(JSON.stringify(json)).summary, 'Readable summary text.')
})

test('leaves malformed JSON unchanged rather than discarding the original text', () => {
  const malformed = '{ "summary": "unfinished'
  assert.equal(normalizeSummary(malformed).summary, malformed)
})
