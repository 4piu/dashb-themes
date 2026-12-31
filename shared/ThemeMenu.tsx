import { openThemeSelector } from 'dashb-theme-sdk';
import type { ReactNode } from 'react';

type ThemeMenuProps = {
  className: string;
  buttonClassName: string;
  onClose: () => void;
  /** Extra theme-specific entries, shown above the common ones. */
  children?: ReactNode;
};

/** Long-press menu entries every theme offers. Styling is left to the theme. */
export function ThemeMenu({ className, buttonClassName, onClose, children }: ThemeMenuProps) {
  const toggleFullscreen = () => {
    onClose();
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void document.documentElement.requestFullscreen?.();
  };

  return (
    <div className={className} onPointerDown={(event) => event.stopPropagation()}>
      {children}
      <button className={buttonClassName} type="button" onClick={toggleFullscreen}>
        {document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'}
      </button>
      <button className={buttonClassName} type="button" onClick={openThemeSelector}>
        Change theme
      </button>
    </div>
  );
}
