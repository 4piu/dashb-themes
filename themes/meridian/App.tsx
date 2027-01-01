import { type ReactNode, useEffect, useState } from 'react';
import {
  bytesValue,
  clampPercent,
  type FormattedValue,
  integerValue,
  numberValue,
  rateValue,
} from '../../shared/format';
import { statusNotice } from '../../shared/statusNotice';
import { ThemeMenu } from '../../shared/ThemeMenu';
import { useDashbMetrics } from '../../shared/useDashbMetrics';
import { useThemeMenu } from '../../shared/useThemeMenu';
import { CoreGrid } from './CoreGrid';
import { Gauge } from './Gauge';
import { type Palette, PALETTES, type Scheme } from './palette';
import { TimeChart } from './TimeChart';
import { type History, useHistory } from './useHistory';

const SCHEME_KEY = 'meridian-scheme';
const CORE_HISTORY_LIMIT = 60;
const MIN_RATE_AXIS = 128 * 1024;
const HISTORY_METRICS = [
  'cpu.utilization',
  'gpu.utilization',
  'disk.read_rate',
  'disk.write_rate',
  'network.receive_rate',
  'network.send_rate',
] as const;

// Chart props are built once per scheme: a new identity rebuilds the plot.
function chartSeries(palette: Palette) {
  const pair = (incoming: string, outgoing: string) => [
    { metric: incoming, color: palette.incoming },
    { metric: outgoing, color: palette.outgoing },
  ];
  return {
    cpu: [{ metric: 'cpu.utilization', color: palette.load }],
    gpu: [{ metric: 'gpu.utilization', color: palette.load }],
    disk: pair('disk.read_rate', 'disk.write_rate'),
    network: pair('network.receive_rate', 'network.send_rate'),
  };
}
const SERIES = { dark: chartSeries(PALETTES.dark), light: chartSeries(PALETTES.light) };

const percentMax = () => 100;
const percentLabel = (value: number) => `${value}%`;

function rateMax(dataMax: number): number {
  return 2 ** Math.ceil(Math.log2(Math.max(MIN_RATE_AXIS, dataMax)));
}

function rateLabel(value: number): string {
  if (value === 0) {
    return '0';
  }
  const units = ['K', 'M', 'G'];
  let scaled = value / 1024;
  let unit = 0;
  while (scaled >= 1024 && unit < units.length - 1) {
    scaled /= 1024;
    unit += 1;
  }
  return `${scaled}${units[unit]}`;
}

function loadScheme(): Scheme {
  try {
    return localStorage.getItem(SCHEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const isMissing = (value: FormattedValue) => value.digits.startsWith('-');

/** At most four characters, so that large digits fit: 307.7 becomes 308. */
function shortDigits({ digits }: FormattedValue): string {
  return digits.includes('.') && digits.length > 4 ? String(Math.round(Number(digits))) : digits;
}

function Value({ value }: { value: FormattedValue }) {
  return (
    <span className="value">
      {isMissing(value) ? '--' : shortDigits(value)}
      {!isMissing(value) && value.unit ? <small>{value.unit}</small> : null}
    </span>
  );
}

/** A label. Phones show the unit here instead of after the value. */
function Tag({ label, value }: { label: string; value: FormattedValue }) {
  return (
    <span className="tag">
      {label}
      {!isMissing(value) && value.unit ? <small>{value.unit}</small> : null}
    </span>
  );
}

function Stats({ items }: { items: [label: string, value: FormattedValue][] }) {
  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>
            <Tag label={label} value={value} />
          </dt>
          <dd>
            <Value value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Panel({ name, title, children }: { name: string; title: string; children: ReactNode }) {
  return (
    <section className={`panel panel-${name}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

type RatePanelProps = {
  name: string;
  title: string;
  incoming: [label: string, value: number | null];
  outgoing: [label: string, value: number | null];
  history: History;
  series: { metric: string; color: string }[];
  palette: Palette;
};

function RatePanel({ name, title, incoming, outgoing, history, series, palette }: RatePanelProps) {
  return (
    <Panel name={name} title={title}>
      <div className="rates">
        {[incoming, outgoing].map(([label, value], index) => (
          <span key={label} className="rate">
            <i style={{ background: series[index].color }} />
            <Tag label={label} value={rateValue(value)} />
            <Value value={rateValue(value)} />
          </span>
        ))}
      </div>
      <TimeChart
        history={history}
        series={series}
        palette={palette}
        yMax={rateMax}
        yLabel={rateLabel}
      />
    </Panel>
  );
}

function App() {
  const [scheme, setScheme] = useState<Scheme>(loadScheme);
  const menu = useThemeMenu();
  const { values, coreHistory, status } = useDashbMetrics(
    'dashb-meridian-theme',
    CORE_HISTORY_LIMIT,
  );
  const history = useHistory(values, HISTORY_METRICS);

  const notice = statusNotice(status);
  const palette = PALETTES[scheme];
  const series = SERIES[scheme];
  const metric = (name: string) => numberValue(values[name]);
  const percentOf = (used: number | null, total: number | null) =>
    used !== null && total ? clampPercent((used / total) * 100) : null;

  useEffect(() => {
    document.documentElement.dataset.scheme = scheme;
  }, [scheme]);

  const toggleScheme = () => {
    const next = scheme === 'dark' ? 'light' : 'dark';
    setScheme(next);
    menu.close();
    try {
      localStorage.setItem(SCHEME_KEY, next);
    } catch {
      // Private browsing: the choice just lasts until the page is closed.
    }
  };

  const percentChart = { history, palette, yMax: percentMax, yLabel: percentLabel };
  const vramUsed = metric('gpu.memory.used');
  const vramTotal = metric('gpu.memory.total');
  const memory = [
    { label: 'RAM', prefix: 'memory' },
    { label: 'Swap', prefix: 'swap' },
  ].map(({ label, prefix }) => ({
    label,
    used: metric(`${prefix}.used`),
    total: metric(`${prefix}.total`),
    percent: clampPercent(metric(`${prefix}.utilization`)),
  }));

  return (
    <main className="screen" {...menu.screenProps}>
      <Panel name="cpu" title="CPU">
        <div className="summary">
          <Gauge label="Load" percent={clampPercent(metric('cpu.utilization'))} />
          <Stats
            items={[
              ['Temp', integerValue(metric('cpu.temperature'), '°C')],
              ['Power', integerValue(metric('cpu.power'), 'W')],
              ['Clock', integerValue(metric('cpu.clock'), 'MHz')],
            ]}
          />
        </div>
        <TimeChart {...percentChart} series={series.cpu} />
      </Panel>

      <Panel name="cores" title="Cores">
        <CoreGrid cores={coreHistory} limit={CORE_HISTORY_LIMIT} palette={palette} />
      </Panel>

      <Panel name="gpu" title="GPU">
        <div className="summary">
          <Gauge label="Load" percent={clampPercent(metric('gpu.utilization'))} />
          <Gauge label="VRAM" percent={percentOf(vramUsed, vramTotal)} />
          <Stats
            items={[
              ['Temp', integerValue(metric('gpu.temperature'), '°C')],
              ['Power', integerValue(metric('gpu.power'), 'W')],
              ['Clock', integerValue(metric('gpu.clock'), 'MHz')],
            ]}
          />
        </div>
        <TimeChart {...percentChart} series={series.gpu} />
      </Panel>

      <Panel name="memory" title="Memory">
        {memory.map(({ label, used, total, percent }) => (
          <div key={label} className="summary">
            <Gauge label={label} percent={percent ?? percentOf(used, total)} />
            <Stats
              items={[
                ['Used', bytesValue(used)],
                ['Total', bytesValue(total)],
              ]}
            />
          </div>
        ))}
      </Panel>

      <div className="io">
        <RatePanel
          name="disk"
          title="Disk"
          incoming={['Read', metric('disk.read_rate')]}
          outgoing={['Write', metric('disk.write_rate')]}
          history={history}
          series={series.disk}
          palette={palette}
        />
        <RatePanel
          name="network"
          title="Network"
          incoming={['Down', metric('network.receive_rate')]}
          outgoing={['Up', metric('network.send_rate')]}
          history={history}
          series={series.network}
          palette={palette}
        />
      </div>

      {notice && (
        <div className="connection" role="status">
          <strong>{notice.title}</strong>
          {notice.hint && <p>{notice.hint}</p>}
        </div>
      )}

      {menu.isOpen && (
        <ThemeMenu className="menu" buttonClassName="menu-button" onClose={menu.close}>
          <button className="menu-button" type="button" onClick={toggleScheme}>
            {scheme === 'dark' ? 'Use light colors' : 'Use dark colors'}
          </button>
        </ThemeMenu>
      )}
    </main>
  );
}

export default App;
