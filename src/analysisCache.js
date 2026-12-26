const ANALYSIS_CACHE_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

export function isAnalysisExpired(report, now = Date.now()) {
  const analyzedAt = Date.parse(report?.analyzedAt)
  return !Number.isFinite(analyzedAt) || now - analyzedAt >= ANALYSIS_CACHE_LIFETIME_MS
}
