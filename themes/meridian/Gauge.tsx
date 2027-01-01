const ARC = 'M13.63 71 A42 42 0 1 1 86.37 71';
const WARNING_PERCENT = 80;
const CRITICAL_PERCENT = 92;

function level(percent: number): string {
  if (percent >= CRITICAL_PERCENT) {
    return 'critical';
  }
  return percent >= WARNING_PERCENT ? 'warning' : 'normal';
}

export function Gauge({ label, percent }: { label: string; percent: number | null }) {
  return (
    <svg className="gauge" viewBox="0 0 100 88" role="img" aria-label={label}>
      <path className="gauge-track" d={ARC} pathLength={100} />
      {percent !== null && (
        <path
          className={`gauge-value gauge-${level(percent)}`}
          d={ARC}
          pathLength={100}
          style={{
            strokeDasharray: `${percent} 200`,
            // A zero-length dash still paints its round cap.
            opacity: percent < 0.5 ? 0 : 1,
          }}
        />
      )}
      <text className="gauge-number" x="50" y="59" textAnchor="middle">
        {percent === null ? '--' : Math.round(percent)}
        <tspan className="gauge-percent" dx="1">
          %
        </tspan>
      </text>
      <text className="gauge-label" x="50" y="84" textAnchor="middle">
        {label}
        <tspan className="gauge-label-percent" dx="3">
          %
        </tspan>
      </text>
    </svg>
  );
}
