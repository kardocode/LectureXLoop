function updateSchedule({ quality, intervalDays = 0, easeFactor = 2.5, repetitions = 0, now = new Date() }) {
  const grade = Math.max(0, Math.min(5, Number(quality)))
  const nextEase = Math.max(1.3, easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)))
  const nextRepetitions = grade < 3 ? 0 : repetitions + 1
  let nextInterval
  if (grade < 3) nextInterval = 1
  else if (nextRepetitions === 1) nextInterval = 1
  else if (nextRepetitions === 2) nextInterval = 6
  else nextInterval = Math.max(1, Math.round(intervalDays * nextEase))
  const nextReviewAt = new Date(now)
  nextReviewAt.setDate(nextReviewAt.getDate() + nextInterval)
  return { intervalDays: nextInterval, easeFactor: Number(nextEase.toFixed(2)), repetitions: nextRepetitions, nextReviewAt, lastReviewedAt: now }
}

module.exports = { updateSchedule }
