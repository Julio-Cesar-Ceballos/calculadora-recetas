type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const installButton = document.getElementById('installAppButton');
const updatePrompt = document.getElementById('updatePrompt');
const updateNowButton = document.getElementById('updateNowButton');
const updateLaterButton = document.getElementById('updateLaterButton');

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
let updateAccepted = false;
const isCapacitor = Boolean((window as Window & { Capacitor?: unknown }).Capacitor);

function showUpdatePrompt() {
  updatePrompt?.classList.add('show');
}

function hideUpdatePrompt() {
  updatePrompt?.classList.remove('show');
}

function promptForUpdate(worker: ServiceWorker | null) {
  if (!worker || !navigator.serviceWorker.controller) return;
  waitingWorker = worker;
  showUpdatePrompt();
}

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

updateNowButton?.addEventListener('click', () => {
  if (!waitingWorker) return;
  updateAccepted = true;
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
});

updateLaterButton?.addEventListener('click', hideUpdatePrompt);

function setupUpdateDetection(registration: ServiceWorkerRegistration) {
  const checkWaitingWorker = () => {
    promptForUpdate(registration.waiting);
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updateAccepted) window.location.reload();
  });

  registration.addEventListener('updatefound', () => {
    const installingWorker = registration.installing;
    if (!installingWorker) return;

    installingWorker.addEventListener('statechange', () => {
      if (installingWorker.state === 'installed') {
        promptForUpdate(registration.waiting ?? installingWorker);
      }
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      registration.update().catch(() => undefined);
    }
  });

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      registration.update().catch(() => undefined);
    }
  }, 30 * 60 * 1000);

  checkWaitingWorker();
  registration.update().catch(() => undefined);
}

if (!isCapacitor && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then(setupUpdateDetection)
      .catch(() => {
        // La app sigue funcionando sin modo offline si el navegador bloquea el SW.
      });
  });
}
