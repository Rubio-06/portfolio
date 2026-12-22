const STEP = 40;
const PAUSE = 420;

/**
 * Moves one step at a time with the mouse wheel or the trackpad. The callback returns false when
 * there is nothing further that way: the page then scrolls as usual.
 * A page already scrolling is never stopped: the gesture must start on the element.
 */
export const onWheel = (
  element: HTMLElement,
  step: (direction: 1 | -1, event: WheelEvent) => boolean,
  signal: AbortSignal,
) => {
  let sum = 0;
  let movedAt = -Infinity;
  let wheelAt = -Infinity;
  let pageAt = -Infinity;
  addEventListener('scroll', () => (pageAt = performance.now()), { passive: true, signal });
  element.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return;
      const now = performance.now();
      const fresh = now - wheelAt > 200;
      wheelAt = now;
      if (now - pageAt < 250) return;
      // The end of a gesture (inertia) must not turn several cards.
      if (now - movedAt < (fresh ? PAUSE : PAUSE * 2)) return event.preventDefault();
      if (fresh) sum = 0;
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 20 : 1;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      sum += (sideways ? event.deltaX : event.deltaY) * lines;
      if (Math.abs(sum) < STEP) return event.preventDefault();
      const direction = sum > 0 ? 1 : -1;
      sum = 0;
      if (!step(direction, event)) return;
      movedAt = now;
      event.preventDefault();
    },
    { passive: false, signal },
  );
};
