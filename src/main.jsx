// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/newsreader'
import './clinic/clinic.css'
import ClinicApp from './clinic/ClinicApp.jsx'
import { ThemeProvider } from './clinic/Theme.jsx'
import { startTranslation } from './clinic/i18n/index.js'

startTranslation()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ClinicApp />
    </ThemeProvider>
  </StrictMode>
)
