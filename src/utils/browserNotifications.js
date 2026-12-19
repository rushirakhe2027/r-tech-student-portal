// Lightweight Chrome Browser Notification + WhatsApp-style chime helper (zero external assets)

export const isNotificationSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getNotificationPermission = () => {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};

export const playNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [
      { freq: 587.33, start: 0, dur: 0.14 },
      { freq: 880, start: 0.12, dur: 0.22 },
    ].forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.11, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore autoplay restrictions gracefully
  }
};

export const showNativeNotification = ({ title, body, tag, onClick }) => {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return null;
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
    return note;
  } catch {
    return null;
  }
};
