import { connect, type MetricValues, type Status } from 'dashb-theme-sdk';
import { useEffect, useState } from 'react';
import { arrayValue } from './format';

const FAST_METRICS = [
  'cpu.utilization',
  'cpu.utilization.per_core',
  'cpu.clock',
  'cpu.power',
  'cpu.temperature',
];
const NORMAL_METRICS = [
  'gpu.utilization',
  'gpu.clock',
  'gpu.power',
  'gpu.temperature',
  'gpu.memory.used',
  'memory.used',
  'memory.utilization',
  'swap.used',
  'swap.utilization',
  'network.receive_rate',
  'network.send_rate',
  'disk.read_rate',
  'disk.write_rate',
];
// These rarely change, but watching brings them back after a reconnect.
const TOTALS = ['gpu.memory.total', 'memory.total', 'swap.total'];

/** The metrics the stock themes show. Empty whenever the connection isn't live. */
export function useDashbMetrics(clientName: string, coreHistoryLimit: number) {
  const [status, setStatus] = useState<Status>({ state: 'connecting' });
  const [values, setValues] = useState<MetricValues>({});
  const [coreHistory, setCoreHistory] = useState<number[][]>([]);

  useEffect(() => {
    const dashb = connect({ name: clientName });

    dashb.onStatus((next) => {
      setStatus(next);
      // What's on screen can no longer be trusted, so blank it.
      if (next.state !== 'live') {
        setValues({});
        setCoreHistory([]);
      }
    });

    // The PC's metrics can change while connected. Drop the ones that are gone.
    dashb.onMetrics(({ available }) => {
      const names = new Set(available.map(({ name }) => name));
      setValues((current) =>
        Object.fromEntries(Object.entries(current).filter(([name]) => names.has(name))),
      );
    });

    const update = ({ values: latest }: { values: MetricValues }) => {
      setValues((current) => ({ ...current, ...latest }));
      if (latest['cpu.utilization.per_core']) {
        const cores = arrayValue(latest['cpu.utilization.per_core']);
        setCoreHistory((current) =>
          cores.map((core, index) => [
            ...(current[index] ?? []).slice(-(coreHistoryLimit - 1)),
            core,
          ]),
        );
      }
    };
    dashb.watch(FAST_METRICS, { intervalMs: 500 }, update);
    dashb.watch(NORMAL_METRICS, { intervalMs: 1000 }, update);
    dashb.watch(TOTALS, { intervalMs: 60_000 }, update);

    return () => dashb.close();
  }, [clientName, coreHistoryLimit]);

  return { status, values, coreHistory };
}
