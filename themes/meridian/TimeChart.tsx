import { useEffect, useRef } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { FONT_FAMILY, type Palette } from './palette';
import { HISTORY_SECONDS, type History } from './useHistory';

type TimeChartProps = {
  history: History;
  series: readonly { metric: string; color: string }[];
  palette: Palette;
  /** Top of the y axis for the largest visible value. */
  yMax: (dataMax: number) => number;
  yLabel: (value: number) => string;
};

const TIME_AXIS_MIN_HEIGHT = 90;

function toData(history: History, series: TimeChartProps['series']): uPlot.AlignedData {
  return [
    history.times,
    ...series.map(({ metric }) => history.series[metric] ?? history.times.map(() => null)),
  ];
}

/** Smoothed area chart of the last two minutes. */
export function TimeChart({ history, series, palette, yMax, yLabel }: TimeChartProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<uPlot | null>(null);
  const historyRef = useRef(history);

  useEffect(() => {
    historyRef.current = history;
    plotRef.current?.setData(toData(history, series));
  }, [history, series]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    // Axis sizes depend on the panel's font size and height, so a resize
    // rebuilds the plot instead of stretching it.
    const build = () => {
      plotRef.current?.destroy();
      plotRef.current = null;
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width < 20 || height < 20) {
        return;
      }
      const fontSize = Math.max(9, parseFloat(getComputedStyle(host).fontSize) * 0.72);
      const showTime = height >= TIME_AXIS_MIN_HEIGHT;
      const axis = {
        stroke: palette.muted,
        font: `${fontSize}px ${FONT_FAMILY}`,
        ticks: { show: false },
        grid: { stroke: palette.grid, width: 1 },
      };
      const options: uPlot.Options = {
        width,
        height,
        padding: [fontSize * 0.7, 2, showTime ? 0 : fontSize * 0.7, 0],
        legend: { show: false },
        cursor: { show: false },
        scales: {
          x: {
            time: false,
            range: (_plot, _min, max) => {
              const end = max ?? HISTORY_SECONDS;
              return [end - HISTORY_SECONDS, end];
            },
          },
          y: { range: (_plot, _min, max) => [0, yMax(max ?? 0)] },
        },
        axes: [
          {
            ...axis,
            show: showTime,
            size: fontSize * 1.8,
            gap: fontSize * 0.4,
            splits: (_plot, _axis, min, max) => [min, (min + max) / 2, max],
            values: () => ['', '1 min ago', ''],
          },
          {
            ...axis,
            size: fontSize * 3.6,
            gap: fontSize * 0.5,
            splits: (_plot, _axis, min, max) => [min, (min + max) / 2, max],
            values: (_plot, splits) => splits.map(yLabel),
          },
        ],
        series: [
          {},
          ...series.map(({ color }) => ({
            stroke: color,
            fill: `${color}26`,
            width: 2,
            // Monotone cubic: smooth, but never rises above the real samples.
            paths: uPlot.paths.spline?.(),
            points: { show: false },
          })),
        ],
      };
      plotRef.current = new uPlot(options, toData(historyRef.current, series), host);
    };

    build();
    const observer = new ResizeObserver(build);
    observer.observe(host);
    return () => {
      observer.disconnect();
      plotRef.current?.destroy();
      plotRef.current = null;
    };
  }, [series, palette, yMax, yLabel]);

  return (
    <div className="chart">
      <div ref={hostRef} className="chart-host" />
    </div>
  );
}
