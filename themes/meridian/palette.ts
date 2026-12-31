export type Scheme = 'dark' | 'light';

// Canvas can't read CSS variables, so the chart colours live here. Keep them in
// step with the custom properties in style.css.
export type Palette = {
  load: string;
  incoming: string;
  outgoing: string;
  grid: string;
  muted: string;
  text: string;
};

export const PALETTES: Record<Scheme, Palette> = {
  dark: {
    load: '#00a888',
    incoming: '#338ced',
    outgoing: '#e76624',
    grid: '#272d36',
    muted: '#929ba8',
    text: '#eef1f5',
  },
  light: {
    load: '#00b894',
    incoming: '#257de0',
    outgoing: '#f47230',
    grid: '#e3e7ec',
    muted: '#5d6773',
    text: '#171b21',
  },
};

export const FONT_FAMILY =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
