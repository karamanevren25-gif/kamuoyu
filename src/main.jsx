import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// Service worker: uygulama kabuğunu önbelleğe alır, çevrimdışıyken /offline.html gösterir.
// Geliştirme sunucusunda kaydetmiyoruz (önbellek eski kodu gösterip kafa karıştırmasın).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

// Reklamlar yalnızca tarayıcıdaki web sitesinde. Play'deki uygulama (TWA) ve ana ekrana eklenen PWA
// "standalone" modunda açılır; orada reklam yüklemiyoruz (Play'de "reklam içermez" beyanı geçerli kalsın).
const ADSENSE_CLIENT = 'ca-pub-4102662693995171'
// Uygulama adres çubuğuyla (Custom Tab) açılırsa standalone olmaz; ilk açılıştaki android-app:// referrer'ı oturum boyunca hatırla.
if (document.referrer.startsWith('android-app://')) {
  try { sessionStorage.setItem('reyy-in-app', '1') } catch {}
}
let inAppSession = false
try { inAppSession = sessionStorage.getItem('reyy-in-app') === '1' } catch {}
const inApp =
  inAppSession ||
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true
if (import.meta.env.PROD && !inApp) {
  const s = document.createElement('script')
  s.async = true
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`
  s.crossOrigin = 'anonymous'
  document.head.appendChild(s)
}
