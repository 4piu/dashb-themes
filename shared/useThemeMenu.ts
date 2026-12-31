import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';

const LONG_PRESS_MS = 550;
const MOVE_TOLERANCE_PX = 12;

/** Opens a theme's menu on long press. Spread `screenProps` on the root element. */
export function useThemeMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const cancelPress = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
  }, []);

  useEffect(() => cancelPress, [cancelPress]);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    cancelPress();
    startRef.current = { x: event.clientX, y: event.clientY };
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setIsOpen(true);
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const start = startRef.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_TOLERANCE_PX) {
      cancelPress();
    }
  };

  return {
    isOpen,
    close: () => setIsOpen(false),
    screenProps: {
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
      onPointerCancel: cancelPress,
      onPointerDown,
      onPointerLeave: cancelPress,
      onPointerMove,
      onPointerUp: cancelPress,
    },
  };
}
