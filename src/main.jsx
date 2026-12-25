import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './features.css'
import './landing.css'
import './mobile.css'
import './workspaceViews.css'
import './applicationTable.css'
import './applicationSummary.css'
import './dashboardLayout.css'
import './applicationAnalysis.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
