type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const installButton = document.getElementById('installAppButton');
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const isCapacitor = Boolean((window as Window & { Capacitor?: unknown }).Capacitor);

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  installButton?.classList.add('show');
});

installButton?.addEventListener('click', async () => {
  if (!deferredPrompt) return;

  await deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installButton.classList.remove('show');
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installButton?.classList.remove('show');
});

if (!isCapacitor && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // La app sigue funcionando sin modo offline si el navegador bloquea el SW.
    });
  });
}
