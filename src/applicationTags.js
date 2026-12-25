export const MAX_TAGS = 8
export const MAX_TAG_LENGTH = 24

export function getTags(job) {
  return Array.isArray(job?.tags) ? job.tags.filter((tag) => typeof tag === 'string') : []
}

export function addTags(existing, input) {
  const tags = [...existing]
  for (const raw of input.split(',')) {
    const tag = raw.trim()
    if (!tag) continue
    if (tag.length > MAX_TAG_LENGTH) throw new Error(`Tags can be up to ${MAX_TAG_LENGTH} characters.`)
    if (tags.some((item) => item.toLowerCase() === tag.toLowerCase())) continue
    if (tags.length >= MAX_TAGS) throw new Error(`You can add up to ${MAX_TAGS} tags per application.`)
    tags.push(tag)
  }
  return tags
}


// Offer the same saved tags in both Active and Archived views.
export function getTagOptions(jobs, saved = {}) {
  const tags = new Map()
  for (const job of jobs) {
    for (const tag of getTags(saved[job.id] || job)) {
      const key = tag.toLowerCase()
      if (!tags.has(key)) tags.set(key, tag)
    }
  }
  return [...tags.values()].sort((a, b) => a.localeCompare(b))
}
