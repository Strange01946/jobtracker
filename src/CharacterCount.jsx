export default function CharacterCount({ value, max, className = '' }) {
  const count = (value || '').length
  return <small className={'character-count ' + className + (count > max ? ' over-limit' : '')}>
    {count} / {max} characters
  </small>
}
