export default function EmptyIllustration() {
  return (
    <svg className="empty-illustration" viewBox="0 0 220 150" aria-hidden="true" fill="none">
      <ellipse cx="109" cy="135" rx="78" ry="8" fill="currentColor" opacity=".12" />
      <circle cx="111" cy="72" r="57" fill="currentColor" opacity=".09" />
      <g transform="rotate(-9 92 70)">
        <rect x="52" y="23" width="75" height="98" rx="9" className="illustration-paper" stroke="currentColor" strokeWidth="2" />
        <path d="M67 43h43M67 54h32M67 76h42M67 87h34" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".65" />
        <circle cx="72" cy="64" r="3" fill="currentColor" />
      </g>
      <g transform="rotate(8 145 100)">
        <rect x="116" y="73" width="58" height="42" rx="7" className="illustration-case" stroke="currentColor" strokeWidth="2" />
        <path d="M132 73v-5a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5v5M116 91c17 8 40 8 58 0" stroke="currentColor" strokeWidth="2" />
        <rect x="140" y="91" width="10" height="8" rx="2" className="illustration-paper" stroke="currentColor" strokeWidth="2" />
      </g>
      <path d="M164 29v12m-6-6h12M35 76v8m-4-4h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="183" cy="57" r="3" fill="currentColor" opacity=".55" />
    </svg>
  )
}
