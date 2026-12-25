function cleanName(value) {
  return typeof value === 'string' ? value.trim().slice(0, 60) : ''
}

export function getDisplayName(user) {
  const metadata = user?.user_metadata || {}
  const name = [metadata.display_name, metadata.full_name, metadata.name].map(cleanName).find(Boolean)
  if (name) return name
  const emailName = cleanName(user?.email?.split('@')[0]?.replace(/[._-]+/g, ' '))
  return emailName ? emailName[0].toLocaleUpperCase() + emailName.slice(1) : 'there'
}

export function validateDisplayName(value) {
  const name = value.trim()
  if (!name || name.length > 60) throw new Error('Enter a name between 1 and 60 characters.')
  return name
}
