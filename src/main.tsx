import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import "@/styles/nova.css"
import "@/styles/design-2027.css"
import { applyTheme, getStoredTheme } from "@/theme/theme"
import { requestPersistence } from "@/persistence"

applyTheme(getStoredTheme())
void requestPersistence()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
