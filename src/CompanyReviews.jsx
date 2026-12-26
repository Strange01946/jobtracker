import { useEffect, useState } from 'react'
import { fetchCompanyReviews } from './analysisApi'

const countFormat = new Intl.NumberFormat()

export default function CompanyReviews({ job }) {
  const [reviews, setReviews] = useState(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchCompanyReviews(job, controller.signal).then((sources) => {
      if (!controller.signal.aborted) setReviews(sources)
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true)
    })
    return () => controller.abort()
  }, [job])

  return <section className="match-card analysis-sources company-reviews">
    <h2>Company reviews</h2>
    {unavailable ? <p role="status">Company reviews are unavailable right now.</p>
      : !reviews ? <p role="status">Checking company and role reviews…</p>
      : !reviews.length ? <p>No review sources could be verified for this company.</p>
      : <ul>
        {reviews.map((review) => <li key={`${review.scope}-${review.source_url}`}>
          <a href={review.source_url} target="_blank" rel="noopener noreferrer">{review.platform} reviews</a>
          <span>{review.scope === 'role' ? `Role-specific · ${review.role}` : 'Company-wide'}</span>
          <span>{review.rating == null ? 'Rating unavailable' : `${review.rating.toFixed(1)}/5`}
            {review.review_count != null && ` · ${countFormat.format(review.review_count)} ${review.review_count === 1 ? 'review' : 'reviews'}`}
          </span>
        </li>)}
      </ul>}
  </section>
}
