import type { MetricValues } from 'dashb-theme-sdk';
import { useEffect, useRef, useState } from 'react';
import { numberValue } from '../../shared/format';

export const HISTORY_SECONDS = 120;

export type History = {
  times: number[];
  series: Record<string, (number | null)[]>;
};

/**
 * Snapshots the latest value of each metric once a second. Metrics arrive on
 * their own schedules, so this puts them on one shared time axis. While
 * disconnected there are no values, which leaves a gap in the charts.
 */
export function useHistory(
  values: MetricValues,
  metrics: readonly string[],
): History {
  const latest = useRef(values);
  const [history, setHistory] = useState<History>({ times: [], series: {} });

  useEffect(() => {
    latest.current = values;
  }, [values]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now() / 1000;
      setHistory((current) => {
        // Drop by age, not count: a throttled background tab ticks slowly.
        const firstKept = current.times.findIndex((time) => time >= now - HISTORY_SECONDS - 2);
        const start = firstKept < 0 ? current.times.length : firstKept;
        const series: History['series'] = {};
        for (const metric of metrics) {
          series[metric] = [
            ...(current.series[metric] ?? []).slice(start),
            numberValue(latest.current[metric]),
          ];
        }
        return { times: [...current.times.slice(start), now], series };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [metrics]);

  return history;
}
