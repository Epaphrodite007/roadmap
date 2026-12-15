import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import "@/styles/nova.css"
import { applyTheme, getStoredTheme } from "@/theme/theme"

applyTheme(getStoredTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
