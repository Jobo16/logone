import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { applyTheme } from './app-context.tsx'
import { TooltipProvider } from '@/components/ui/tooltip'
import './index.css'

const stored = localStorage.getItem('kb-archive-theme')
const pref = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
applyTheme(pref)
if (new URLSearchParams(location.search).get('desktop') === '1') document.documentElement.classList.add('desktop')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <App />
    </TooltipProvider>
  </StrictMode>,
)
