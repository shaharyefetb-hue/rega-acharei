import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { requestPersistentStorage } from './lib/db.js'
import { initInstallPrompt } from './lib/install.js'

requestPersistentStorage()
initInstallPrompt()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
