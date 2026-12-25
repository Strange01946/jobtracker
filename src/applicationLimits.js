import { MAX_TAG_LENGTH, MAX_TAGS } from './applicationTags.js'

export const FIELD_LIMITS = Object.freeze({
  company: 80,
  role: 100,
  description: 2000,
})

export function validateApplicationLimits(job) {
  for (const [field, label] of [['company', 'Company'], ['role', 'Role'], ['description', 'Notes']]) {
    const value = job[field]
    if (value != null && (typeof value !== 'string' || value.length > FIELD_LIMITS[field])) {
      throw new Error(label + ' can be up to ' + FIELD_LIMITS[field] + ' characters.')
    }
  }
  if (job.tags != null) {
    if (!Array.isArray(job.tags) || job.tags.length > MAX_TAGS) {
      throw new Error('You can add up to ' + MAX_TAGS + ' tags per application.')
    }
    if (job.tags.some((tag) => typeof tag !== 'string' || tag.length > MAX_TAG_LENGTH)) {
      throw new Error('Tags can be up to ' + MAX_TAG_LENGTH + ' characters.')
    }
  }
}
