import BrandMark from './BrandMark'

const currentYear = new Date().getFullYear()

export default function SiteFooter({ onAccountLink }) {
  return (
    <footer className="landing-footer">
      <div className="footer-content">
        <div className="footer-about">
          <a className="landing-brand" href="/" aria-label="TrackMyJob home"><BrandMark wordmark /></a>
          <p>Track applications, organize your resumes, and keep your job search in one place.</p>
        </div>
        <nav aria-label="Footer explore">
          <h2>Explore</h2>
          <a href="/#features">Features</a>
          <a href="/#how-it-works">How it works</a>
          <a href="/#resume-analysis">Resume Analysis</a>
          <a href="/#faq">FAQs</a>
        </nav>
        <nav aria-label="Footer account">
          <h2>Account</h2>
          <a href="/?view=login" onClick={(event) => onAccountLink?.(event, 'login')}>Log in</a>
          <a href="/?view=signup" onClick={(event) => onAccountLink?.(event, 'signup')}>Create account</a>
          <a href="/?view=dashboard" onClick={(event) => onAccountLink?.(event, 'dashboard')}>Dashboard</a>
        </nav>
        <nav aria-label="Footer resources">
          <h2>Resources</h2>
          <a href="/help/">Help Center</a>
          <a href="/contact/">Contact</a>
          <a href="/privacy-policy/">Privacy Policy</a>
          <a href="/terms-of-service/">Terms of Service</a>
        </nav>
        <nav aria-label="Footer legal">
          <h2>Legal</h2>
          <a href="/privacy-policy/">Privacy Policy</a>
          <a href="/terms-of-service/">Terms of Service</a>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {currentYear} TrackMyJob. All rights reserved.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
