// WhatsApp-style Notification Helper:
// - Persistent singleton AudioContext unlocked on first user gesture
// - Service Worker registration for reliable Desktop + Android Chrome notifications
// - Fallback to window.Notification if SW is not active yet
// - Browser tab title unread badge helper

let sharedAudioCtx = null;
let audioUnlocked = false;
let swRegPromise = null;
const SOUND_PREF_KEY = 'rtech_portal_notif_sound_enabled';

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
};

export const ensureServiceWorker = () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegPromise) {
    swRegPromise = navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => navigator.serviceWorker.ready.catch(() => reg))
      .catch(() => null);
  }
  return swRegPromise;
};

export const isSoundEnabled = () => {
  try {
    const stored = localStorage.getItem(SOUND_PREF_KEY);
    return stored === null ? true : stored === '1';
  } catch {
    return true;
  }
};

export const setSoundEnabled = (enabled) => {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
};

export const unlockNotificationAudio = () => {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (!audioUnlocked) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      audioUnlocked = true;
    } catch {
      // ignore
    }
  }
};

if (typeof window !== 'undefined') {
  const onFirstGesture = () => {
    unlockNotificationAudio();
    ensureServiceWorker();
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
  };
  window.addEventListener('pointerdown', onFirstGesture, true);
  window.addEventListener('keydown', onFirstGesture, true);
}

export const isNotificationSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getNotificationPermission = () => {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  unlockNotificationAudio();
  await ensureServiceWorker();
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};

export const playNotificationChime = (force = false) => {
  if (!force && !isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, slideTo: 880, start: 0.0, dur: 0.11, vol: 0.22 },
      { freq: 987.77, slideTo: 1318.5, start: 0.11, dur: 0.2, vol: 0.18 },
    ];
    notes.forEach(({ freq, slideTo, start, dur, vol }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + start + 0.05);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
  };

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().then(run).catch(() => {});
    } else {
      run();
    }
  } catch {
    // Ignore playback errors gracefully
  }
};

export const showNativeNotification = async ({ title, body, tag, url, onClick }) => {
  if (!isNotificationSupported()) return { shown: false, reason: 'unsupported' };
  if (Notification.permission !== 'granted') return { shown: false, reason: Notification.permission };

  try {
    const reg = await ensureServiceWorker();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, {
        body,
        tag: tag || `rtech-portal-${Date.now()}`,
        renotify: true,
        silent: false,
        data: { url: url || '/' },
      });
      return { shown: true, via: 'sw' };
    }
  } catch {
    // Fall through to window.Notification
  }

  try {
    const note = new Notification(title, {
      body,
      tag: tag || `rtech-portal-${Date.now()}`,
      requireInteraction: false,
    });
    note.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      if (typeof onClick === 'function') onClick();
      note.close();
    };
    return { shown: true, via: 'window' };
  } catch (err) {
    return { shown: false, reason: err?.message || 'failed' };
  }
};

export const setTabBadge = (count, baseTitle) => {
  if (typeof document === 'undefined') return;
  document.title = count > 0 ? `(${count}) ${baseTitle}` : baseTitle;
};
