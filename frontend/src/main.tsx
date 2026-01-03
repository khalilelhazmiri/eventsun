import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from'react-router-dom'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>\
      <BrowserRouter>
          <App />
      </BrowserRouter>
  </StrictMode>,
)

fetch(import.meta.env.VITE_API_URL + "/_health")
    .then(r => console.log("API:", r.status))
    .catch(error => console.error("API error:", error));
