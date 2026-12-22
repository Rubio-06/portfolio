/** Calls back with 1 (towards the left, next) or -1 when a finger slides sideways. */
export const onSwipe = (
  element: HTMLElement,
  callback: (direction: 1 | -1) => void,
  signal: AbortSignal,
) => {
  let start: { x: number; y: number } | undefined;
  element.addEventListener(
    'touchstart',
    ({ touches }) => {
      const touch = touches.length === 1 ? touches[0] : undefined;
      start = touch && { x: touch.clientX, y: touch.clientY };
    },
    { passive: true, signal },
  );
  element.addEventListener(
    'touchend',
    ({ changedTouches }) => {
      const touch = changedTouches[0];
      if (!start || !touch) return;
      const x = touch.clientX - start.x;
      const y = touch.clientY - start.y;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) callback(x < 0 ? 1 : -1);
      start = undefined;
    },
    { passive: true, signal },
  );
};
