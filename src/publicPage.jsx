import { createRoot } from 'react-dom/client'
import SiteFooter from './SiteFooter'
import './index.css'
import './landing.css'
import './mobile.css'
import './publicPage.css'

let theme
try { theme = localStorage.getItem('jobtracker.theme') } catch { /* Use the system preference. */ }
document.documentElement.dataset.theme = theme === 'dark' || theme === 'light'
  ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

createRoot(document.getElementById('site-footer')).render(<SiteFooter />)
