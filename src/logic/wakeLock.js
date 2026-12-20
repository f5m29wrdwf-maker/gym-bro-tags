// Keeps the phone's screen on while a workout is running (Screen Wake Lock API).
// iOS drops the lock whenever the app leaves the screen, so it is taken again on return.
export function createKeepAwake({ nav = globalThis.navigator, doc = globalThis.document } = {}) {
  let lock = null;
  let wanted = false;

  async function acquire() {
    if (!wanted || !nav?.wakeLock || doc.visibilityState !== 'visible') return;
    try {
      const l = await nav.wakeLock.request('screen');
      if (wanted) lock = l;
      else l.release(); // the workout ended while the request was in flight
    } catch {
      lock = null; // refused (e.g. Low Power Mode): the workout carries on, the screen just may dim
    }
  }
  const onVisible = () => {
    if (doc.visibilityState === 'visible' && (!lock || lock.released)) acquire();
  };

  return {
    start() {
      if (wanted) return;
      wanted = true;
      doc.addEventListener('visibilitychange', onVisible);
      acquire();
    },
    async stop() {
      wanted = false;
      doc.removeEventListener('visibilitychange', onVisible);
      const l = lock;
      lock = null;
      if (l && !l.released) await l.release();
    },
  };
}
