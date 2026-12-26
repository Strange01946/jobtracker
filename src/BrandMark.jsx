export default function BrandMark({ wordmark = false }) {
  if (wordmark) {
    return <img className="brand-wordmark" src="/trackmyjob-logo.png" alt="TrackMyJob" width="760" height="200" />
  }

  return <img className="brand-mark" src="/trackmyjob-icon.png" alt="" width="44" height="44" />
}
