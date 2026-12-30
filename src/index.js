
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Mount LCF HUB
const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found. Check index.html.')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Register Service Worker for PWA installation
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        console.log('LCF HUB Service Worker registered:', registration.scope)
      })
      .catch((error) => {
        console.error('LCF HUB Service Worker registration failed:', error)
      })
  })
}
