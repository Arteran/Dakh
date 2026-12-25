import { approach } from '@/lib/math';

/** Turning the house by hand. Pressed in a slot, followed over the whole window. */
export function createTurntable() {
  const listeners = new AbortController();
  const { signal } = listeners;
  const turn = { yaw: 0, pitch: 0 };
  let isHeld = false;
  let x = 0;
  let y = 0;
  let speed = 0;

  function grab(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return;
    isHeld = true;
    x = e.clientX;
    y = e.clientY;
    speed = 0;
    if (e.pointerType === 'mouse') e.preventDefault();
  }

  function release(e: PointerEvent) {
    if (e.isPrimary) isHeld = false;
  }

  function move(e: PointerEvent) {
    if (!isHeld || !e.isPrimary) return;
    // The button was let go where the page could not see it, for example over a context menu
    if (e.pointerType === 'mouse' && !e.buttons) {
      isHeld = false;
      return;
    }
    speed = (x - e.clientX) * 0.008;
    turn.yaw += speed;
    turn.pitch = Math.max(-0.3, Math.min(0.45, turn.pitch + (e.clientY - y) * 0.004));
    x = e.clientX;
    y = e.clientY;
  }

  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', release, { signal });
  addEventListener('pointermove', move, { signal });

  return {
    turn,
    grab,
    /** After the hand lets go the house keeps turning for a moment, then comes back. */
    settle(dt: number) {
      if (isHeld) {
        speed *= Math.exp(-12 * dt);
        return;
      }
      turn.yaw = approach(turn.yaw + speed, 0, 0.35, dt);
      turn.pitch = approach(turn.pitch, 0, 0.6, dt);
      speed *= Math.exp(-3.5 * dt);
    },
    dispose: () => listeners.abort(),
  };
}
