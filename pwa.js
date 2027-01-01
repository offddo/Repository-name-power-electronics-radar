// The shared controls handle installation. CSS and media-specific meta tags follow the OS.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js')
    .catch(err => console.warn('PWA service worker registration failed',err)));
}
