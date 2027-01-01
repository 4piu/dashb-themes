import { useEffect, useRef } from 'react';
import { FONT_FAMILY, type Palette } from './palette';

const CELL_ASPECT = 2.4;
/** How much worse an empty slot is than a badly shaped cell. */
const EMPTY_PENALTY = 3;
const MIN_CHART_HEIGHT = 12;

/** Column count whose cells come closest to CELL_ASPECT, avoiding empty slots. */
function columnCount(count: number, width: number, height: number): number {
  let best = 1;
  let bestScore = Infinity;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const aspect = width / columns / (height / rows);
    const empty = (columns * rows - count) / count;
    const score = Math.abs(Math.log(aspect / CELL_ASPECT)) + empty * EMPTY_PENALTY;
    if (score < bestScore) {
      best = columns;
      bestScore = score;
    }
  }
  return best;
}

function drawSparkline(
  ctx: CanvasRenderingContext2D,
  history: number[],
  limit: number,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: Palette,
) {
  const step = width / (limit - 1);
  const points = history.map((value, index) => ({
    x: x + width - (history.length - 1 - index) * step,
    y: y + height * (1 - Math.max(0, Math.min(100, value)) / 100),
  }));

  ctx.fillStyle = palette.grid;
  ctx.fillRect(x, y + height, width, 1);
  if (points.length < 2) {
    return;
  }

  // Level off at every sample: the curve reaches each peak but never exceeds it.
  const last = points[points.length - 1];
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    const middle = (from.x + to.x) / 2;
    ctx.bezierCurveTo(middle, from.y, middle, to.y, to.x, to.y);
  }
  ctx.strokeStyle = palette.load;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineTo(last.x, y + height);
  ctx.lineTo(points[0].x, y + height);
  ctx.closePath();
  ctx.fillStyle = `${palette.load}26`;
  ctx.fill();
}

function draw(canvas: HTMLCanvasElement, cores: number[][], limit: number, palette: Palette) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx || cores.length === 0 || width === 0 || height === 0) {
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const columns = columnCount(cores.length, width, height);
  const rows = Math.ceil(cores.length / columns);
  const gapX = Math.min(16, width * 0.02);
  const gapY = Math.min(10, height * 0.03);
  const cellWidth = (width - gapX * (columns - 1)) / columns;
  const cellHeight = (height - gapY * (rows - 1)) / rows;
  const baseSize = parseFloat(getComputedStyle(canvas).fontSize);
  let fontSize = Math.max(8, Math.min(baseSize, cellHeight * 0.6, cellWidth * 0.28));
  // Give up a little text size if that makes room for the chart.
  const sizeWithChart = (cellHeight - 1 - MIN_CHART_HEIGHT) / 1.1;
  if (sizeWithChart >= fontSize * 0.75) {
    fontSize = Math.min(fontSize, sizeWithChart);
  }
  const smallSize = Math.max(8, Math.min(fontSize * 0.7, Math.max(11, fontSize * 0.5)));

  cores.forEach((history, index) => {
    const x = (index % columns) * (cellWidth + gapX);
    const y = Math.floor(index / columns) * (cellHeight + gapY);
    const baseline = y + fontSize * 0.85;
    ctx.font = `${smallSize}px ${FONT_FAMILY}`;
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.fillText(String(index), x, baseline);
    ctx.textAlign = 'right';
    ctx.fillText('%', x + cellWidth, baseline);
    const percentWidth = ctx.measureText('%').width;
    ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
    ctx.fillStyle = palette.text;
    const value = String(Math.round(history[history.length - 1] ?? 0));
    ctx.fillText(value, x + cellWidth - percentWidth - 1, baseline);

    const chartTop = y + fontSize * 1.1;
    const chartHeight = y + cellHeight - chartTop - 1;
    if (chartHeight >= MIN_CHART_HEIGHT - 0.5) {
      drawSparkline(ctx, history, limit, x, chartTop, cellWidth, chartHeight, palette);
    }
  });
}

type CoreGridProps = { cores: number[][]; limit: number; palette: Palette };

/** All per-core sparklines on one canvas, so many cores stay cheap on old phones. */
export function CoreGrid({ cores, limit, palette }: CoreGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const redraw = () => draw(canvas, cores, limit, palette);
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [cores, limit, palette]);

  return (
    <div className="chart">
      <canvas ref={canvasRef} className="cores-canvas" />
    </div>
  );
}
