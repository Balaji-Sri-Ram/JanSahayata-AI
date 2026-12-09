const PUSH_PREF_KEY = 'jansahayata_push_enabled';

export function isPushSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getPushPermission() {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

export function isPushEnabled() {
  if (!isPushSupported()) return false;
  return Notification.permission === 'granted' && localStorage.getItem(PUSH_PREF_KEY) === 'true';
}

export async function registerPushServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

export async function enableBrowserPush() {
  if (!isPushSupported()) {
    throw new Error('Browser notifications are not supported on this device.');
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    localStorage.setItem(PUSH_PREF_KEY, 'false');
    throw new Error('Notification permission was denied. Please allow notifications in browser settings.');
  }

  localStorage.setItem(PUSH_PREF_KEY, 'true');
  const reg = await registerPushServiceWorker();
  await showBrowserNotification({
    title: 'JanSahayata Alerts Enabled',
    body: 'You will now receive instant pop-up alerts for grievance updates.',
    url: '/',
    force: true
  });
  return { enabled: true, registration: reg };
}

export function disableBrowserPush() {
  localStorage.setItem(PUSH_PREF_KEY, 'false');
}

export async function showBrowserNotification({ title, body, url = '/', force = false } = {}) {
  if (!isPushSupported() || Notification.permission !== 'granted') return;
  if (!force && localStorage.getItem(PUSH_PREF_KEY) !== 'true') return;

  const options = {
    body: body || 'There is a new update on your grievance.',
    tag: `jansahayata-${Date.now()}`,
    data: { url },
    requireInteraction: false
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title || 'JanSahayata Update', options);
        return;
      }
    }
    const notif = new Notification(title || 'JanSahayata Update', options);
    notif.onclick = () => {
      window.focus();
      if (url) window.location.assign(url);
    };
  } catch {
    // Ignore notification display errors
  }
}
