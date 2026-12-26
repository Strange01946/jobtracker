const countFormat = new Intl.NumberFormat()

export default function CompanyReviews({ reviews, loading }) {
  return <section className="match-card analysis-sources company-reviews">
    <h2>Company reviews</h2>
    {loading ? <p role="status">Checking company and role reviews…</p>
      : !reviews ? <p role="status">Company reviews were unavailable for this analysis.</p>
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
