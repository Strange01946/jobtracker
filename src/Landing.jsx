import ThemeToggle from './ThemeToggle'
import BrandMark from './BrandMark'

const currentYear = new Date().getFullYear()

const features = [
  { title: 'Track applications', text: 'Keep company names, roles, application dates and current statuses together in one organized sheet.', icon: 'sheet' },
  { title: 'Manage your resumes', text: 'Save up to three resumes in your library and attach the right one when you add an application.', icon: 'file' },
  { title: 'Find what you need', text: 'Search your applications and use status and date filters to focus on the opportunities that matter today.', icon: 'search' },
  { title: 'Organize your list', text: 'Pin important applications, add custom tags and archive older entries when you need a cleaner view.', icon: 'tag' },
  { title: 'Export to Excel', text: 'Download your applications as an Excel workbook, including the results of your selected filters.', icon: 'download' },
  { title: 'Access across devices', text: 'Sign in to your account to access your saved applications and private resumes on another device.', icon: 'devices' },
]

const steps = [
  ['Create your account', 'Sign up with email or continue with Google to open your personal workspace.'],
  ['Add an application', 'Enter the company and role, choose a status and attach a resume if you want.'],
  ['Update as you go', 'Change statuses, add notes and review your applications as your job search progresses.'],
]

const questions = [
  ['Can I use Job Tracker on my phone?', 'Yes. The application sheet and account screens adapt to smaller screens, so you can check your progress on mobile.'],
  ['Can I access my applications on another device?', 'Yes. Sign in with the same account on your other device to load your saved applications and resumes.'],
  ['How many resumes can I save?', 'Your resume library can hold up to three PDFs. You can select a saved resume when adding an application.'],
  ['Can I download my application list?', 'Yes. Use the Excel export option in your workspace. Your selected filters are applied to the export.'],
]

const featurePaths = {
  sheet: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M10 10v10" /></>,
  file: <><path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  tag: <><path d="M3 11V4h7l11 11-7 7z" /><circle cx="7.5" cy="8" r="1" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></>,
  devices: <><rect x="3" y="4" width="14" height="12" rx="2" /><path d="M7 20h7m-3-4v4" /><rect x="17" y="10" width="4" height="11" rx="1" /></>,
}

export default function Landing({ theme, onToggleTheme, onNavigate }) {
  function authLink(event, view) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onNavigate(view)
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <a className="landing-brand" href="/" aria-label="Job Tracker home">
          <BrandMark /><span>Job Tracker</span>
        </a>
        <nav className="landing-nav" aria-label="Account navigation">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a className="landing-link" href="?view=login" onClick={(e) => authLink(e, 'login')}>Log in</a>
          <a className="landing-button" href="?view=signup" onClick={(e) => authLink(e, 'signup')}>Create account</a>
        </nav>
      </header>
      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-intro">
            <p className="landing-eyebrow">Your job search workspace</p>
            <h1>Job application tracker</h1>
            <p className="landing-lead">Track job applications, organize resumes, and see how your resume matches the job description.</p>
            <div className="landing-actions">
              <a className="landing-button" href="?view=signup" onClick={(e) => authLink(e, 'signup')}>Get started</a>
              <a className="landing-link" href="?view=login" onClick={(e) => authLink(e, 'login')}>Log in to your account</a>
            </div>
          </div>
          <div className="landing-preview" aria-label="Example application tracker">
            <div className="preview-heading"><span className="preview-dot" /> Application sheet <span className="preview-label">Example</span></div>
            <div className="preview-row preview-columns"><span>Company / Role</span><span>Status</span></div>
            {[
              ['Northstar Studio', 'Frontend Developer', 'Applied', 'applied'],
              ['Evergreen Labs', 'Product Designer', 'Interview', 'interview'],
              ['Harbor Systems', 'Software Engineer', 'Offer', 'offer'],
            ].map(([company, role, status, color]) => (
              <div className="preview-row" key={company}>
                <span><strong>{company}</strong><small>{role}</small></span>
                <span className={`preview-status ${color}`}>{status}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="landing-features" id="features" aria-labelledby="features-title">
          <p className="landing-eyebrow">Features</p>
          <h2 id="features-title">Tools for your job search</h2>
          <p className="landing-section-lead">Everything you need to keep applications organized from the first submission to the final decision.</p>
          <div className="landing-feature-grid">
            {features.map((feature) => <article className="landing-feature" key={feature.title}>
              <span className="feature-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{featurePaths[feature.icon]}</svg></span>
              <h3>{feature.title}</h3><p>{feature.text}</p>
            </article>)}
          </div>
        </section>
        <section className="landing-info-section landing-analysis" id="resume-analysis" aria-labelledby="resume-analysis-title">
          <div>
            <h2 id="resume-analysis-title">AI resume analysis</h2>
            <p>Compare your attached PDF resume with a job description from a link or pasted text. See which requirements your resume demonstrates, which have partial evidence, and where there are gaps.</p>
          </div>
          <div className="landing-preview landing-match-example">
            <div className="preview-heading"><span>Example resume match</span><strong className="landing-match-score">75 <small>/ 100</small></strong></div>
            <div className="preview-row">
              <div><strong>Build REST APIs with Python</strong><small><q>Built REST APIs with Python for inventory management.</q></small></div>
              <span className="preview-status demonstrated">Demonstrated</span>
            </div>
            <div className="preview-row">
              <div><strong>Deploy services with Docker</strong><small><q>Skills: Docker.</q></small></div>
              <span className="preview-status partial">Partial evidence</span>
            </div>
          </div>
        </section>
        <section className="landing-info-section" id="how-it-works" aria-labelledby="steps-title">
          <p className="landing-eyebrow">Getting started</p>
          <h2 id="steps-title">How it works</h2>
          <div className="landing-steps">
            {steps.map(([title, text], index) => <article className="landing-step" key={title}>
              <span className="step-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p>
            </article>)}
          </div>
        </section>
        <section className="landing-info-section" id="faq" aria-labelledby="faq-title">
          <p className="landing-eyebrow">Common questions</p>
          <h2 id="faq-title">Frequently asked questions</h2>
          <div className="landing-faq">
            {questions.map(([question, answer]) => <details key={question}>
              <summary>{question}</summary><p>{answer}</p>
            </details>)}
          </div>
        </section>
        <section className="landing-cta" aria-label="Get started with Job Tracker">
          <div><h2>Ready to organize your job search?</h2><p>Create an account and start tracking your applications.</p></div>
          <a className="landing-button" href="?view=signup" onClick={(e) => authLink(e, 'signup')}>Create account</a>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-about">
            <a className="landing-brand" href="/"><BrandMark /> <span>Job Tracker</span></a>
            <p>A personal workspace for keeping your job search organized.</p>
          </div>
          <nav aria-label="Footer explore"><h3>Explore</h3><a href="#features">Features</a><a href="#resume-analysis">Resume analysis</a><a href="#how-it-works">How it works</a><a href="#faq">FAQs</a></nav>
          <nav aria-label="Footer account"><h3>Account</h3><a href="?view=login" onClick={(e) => authLink(e, 'login')}>Log in</a><a href="?view=signup" onClick={(e) => authLink(e, 'signup')}>Create account</a></nav>
        </div>
        <div className="footer-bottom"><span>© {currentYear} Job Tracker</span><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Back to top ↑</a></div>
      </footer>
    </div>
  )
}
