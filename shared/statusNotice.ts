import type { Status } from 'dashb-theme-sdk';

export type Notice = { title: string; hint?: string };

const REFUSALS: Record<string, Notice> = {
  too_many_clients: {
    title: 'Too many dashboards are open',
    hint: 'Close one on another device, or raise "Max clients" in the Dashb settings on the PC. This page will connect when there is room.',
  },
  unauthorized: {
    title: 'Sign-in required',
    hint: 'Reload this page to sign in.',
  },
  unsupported_api: {
    title: 'This theme does not fit your Dashb version',
    hint: 'Update the theme, or update Dashb on the PC.',
  },
};

/** What to tell the user about the connection, or null when all is well. */
export function statusNotice({ state, code, message }: Status): Notice | null {
  switch (state) {
    case 'live':
      return null;
    case 'connecting':
      return { title: 'Connecting to PC...' };
    case 'refused':
      return REFUSALS[code ?? ''] ?? { title: 'The PC refused the connection', hint: message };
    default:
      return {
        title: 'Lost connection to PC',
        hint: 'It may be asleep, or Dashb was stopped. This page will reconnect by itself.',
      };
  }
}
