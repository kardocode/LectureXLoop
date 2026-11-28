function parseSummaryObject(value, depth = 0) {
  if (typeof value !== 'string' || depth > 2) return null
  const trimmed = value.trim()
  const unfenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  try {
    const parsed = JSON.parse(unfenced)
    if (typeof parsed === 'string') return parseSummaryObject(parsed, depth + 1)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function normalizeSummary(value) {
  if (typeof value !== 'string') return { summary: '', keyPoints: [] }

  let summary = value.trim()
  let embeddedKeyPoints = []

  for (let depth = 0; depth < 2; depth += 1) {
    const parsed = parseSummaryObject(summary)
    if (!parsed || typeof parsed.summary !== 'string') break

    summary = parsed.summary.trim()
    if (!embeddedKeyPoints.length && Array.isArray(parsed.keyPoints)) {
      embeddedKeyPoints = parsed.keyPoints.filter((point) => typeof point === 'string' && point.trim())
    }
  }

  return { summary, keyPoints: embeddedKeyPoints }
}

export function splitSummaryParagraphs(summary) {
  return String(summary || '').trim().split(/\n\s*\n+/).map((paragraph) => paragraph.trim()).filter(Boolean)
}
