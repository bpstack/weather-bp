"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatChartValue,
  niceTicks,
  type ChartData,
} from "@/app/weather/services/chart-data";

const HEIGHT = 200;
const MARGIN = { top: 22, right: 14, bottom: 24, left: 34 };
const MAX_BAR = 24;

export const SERIES_COLORS = ["var(--chart-1)", "var(--chart-2)"];

interface Props {
  data: ChartData;
  /** What the chart shows, for screen readers. */
  label: string;
  /** Colour slot of the first series, so each metric keeps its own. */
  firstColor?: number;
}

/** Width of the element, so SVG text is drawn at its real size. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(200, entry.contentRect.width)),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Rounded at the data end, square on the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export default function SeriesChart({ data, label, firstColor = 0 }: Props) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const { points, series, kind, unit, ticks } = data;
  const color = (i: number) => SERIES_COLORS[(firstColor + i) % 2];

  const all = points.flatMap((p) => p.values.filter((v) => v !== null));
  if (all.length === 0) return null;

  const fromZero = unit !== "°";
  const yTicks = niceTicks(
    fromZero ? 0 : Math.min(...all),
    // Without a floor, a 0.1 mm drizzle would fill the chart like a downpour.
    kind === "bar" ? Math.max(...all, 2) : Math.max(...all),
  );
  const yMin = yTicks[0];
  const yMax = yTicks[yTicks.length - 1];

  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = plotW / points.length;
  const x = (i: number) =>
    MARGIN.left +
    (kind === "bar"
      ? (i + 0.5) * band
      : (i / Math.max(1, points.length - 1)) * plotW);
  const y = (v: number) =>
    MARGIN.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;

  const linePath = (s: number) => {
    let path = "";
    let pen = "M";
    points.forEach((p, i) => {
      const v = p.values[s];
      if (v === null) {
        pen = "M";
        return;
      }
      path += `${pen}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = "L";
    });
    return path;
  };

  // Only the extremes are labelled; the axis, tooltip and table do the rest.
  const last = series.length - 1;
  const indexOf = (target: number) =>
    points.findIndex((p) => p.values[last] === target);
  const lastValues = points
    .map((p) => p.values[last])
    .filter((v) => v !== null);
  const maxAt = indexOf(Math.max(...lastValues));
  const minAt = fromZero ? -1 : indexOf(Math.min(...lastValues));
  const extremes = [...new Set([maxAt, minAt])].filter((i) => i >= 0);

  const pick = (clientX: number, el: Element) => {
    const px = clientX - el.getBoundingClientRect().left - MARGIN.left;
    const i =
      kind === "bar"
        ? Math.floor(px / band)
        : Math.round((px / plotW) * (points.length - 1));
    setActive(Math.min(points.length - 1, Math.max(0, i)));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const end = points.length - 1;
    const from = active ?? 0;
    const next = {
      ArrowRight: active === null ? 0 : Math.min(end, from + 1),
      ArrowLeft: Math.max(0, from - 1),
      Home: 0,
      End: end,
    }[e.key];
    if (e.key === "Escape") setActive(null);
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
  };

  const describe = (i: number) =>
    [
      points[i].label,
      ...series.map(
        (name, s) => `${name} ${formatChartValue(points[i].values[s], unit)}`,
      ),
      points[i].note,
    ]
      .filter(Boolean)
      .join(", ");

  // A new range can be shorter than the one the cursor was on.
  const current = active !== null && active < points.length ? active : null;

  return (
    <div ref={ref} className="relative">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={current ?? 0}
        aria-valuetext={describe(current ?? 0)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setActive(null)}
        className="rounded-lg cursor-crosshair"
        style={{ touchAction: "pan-y" }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${HEIGHT}`}
          style={{ display: "block", width: "100%", height: HEIGHT }}
          fontSize={11}
          fill="var(--color-text-tertiary)"
        >
          {yTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--chart-grid)"
              />
              <text x={MARGIN.left - 8} y={y(tick) + 4} textAnchor="end">
                {tick}
                {unit === "°" ? "°" : ""}
              </text>
            </g>
          ))}
          {ticks.map((tick) => (
            <text
              key={tick.at}
              x={x(tick.at)}
              y={HEIGHT - 6}
              textAnchor="middle"
            >
              {tick.text}
            </text>
          ))}

          {kind === "bar" &&
            points.map((p, i) => {
              const v = p.values[0];
              if (!v) return null;
              const w = Math.min(MAX_BAR, band - 2);
              return (
                <path
                  key={i}
                  d={barPath(x(i) - w / 2, y(v), w, y(yMin) - y(v))}
                  fill={color(0)}
                  opacity={current === null || current === i ? 1 : 0.45}
                />
              );
            })}
          {kind === "line" &&
            series.map((name, s) => (
              <path
                key={name}
                d={linePath(s)}
                fill="none"
                stroke={color(s)}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

          {extremes.map((i) => {
            const v = points[i].values[last] as number;
            const below = i === minAt && i !== maxAt;
            const px = Math.min(
              width - MARGIN.right - 14,
              Math.max(MARGIN.left + 14, x(i)),
            );
            return (
              <g key={i}>
                {kind === "line" && (
                  <circle
                    cx={x(i)}
                    cy={y(v)}
                    r={4}
                    fill={color(last)}
                    stroke="var(--color-layer-1)"
                    strokeWidth={2}
                  />
                )}
                <text
                  x={px}
                  y={y(v) + (below ? 17 : -8)}
                  textAnchor="middle"
                  fontWeight={600}
                  fill="var(--color-text-primary)"
                  // A halo keeps it legible where a line passes behind.
                  stroke="var(--color-layer-1)"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {formatChartValue(v, unit)}
                </text>
              </g>
            );
          })}

          {current !== null && kind === "line" && (
            <g>
              <line
                x1={x(current)}
                x2={x(current)}
                y1={MARGIN.top}
                y2={HEIGHT - MARGIN.bottom}
                stroke="var(--color-text-tertiary)"
              />
              {points[current].values.map(
                (v, s) =>
                  v !== null && (
                    <circle
                      key={s}
                      cx={x(current)}
                      cy={y(v)}
                      r={4}
                      fill={color(s)}
                      stroke="var(--color-layer-1)"
                      strokeWidth={2}
                    />
                  ),
              )}
            </g>
          )}
        </svg>
      </div>

      {current !== null && (
        <div
          aria-hidden="true"
          className="absolute top-0 z-10 pointer-events-none px-3 py-2 rounded-xl bg-layer-1 border border-border shadow-lg text-xs whitespace-nowrap"
          style={
            x(current) < width / 2
              ? { left: x(current) + 12 }
              : { right: width - x(current) + 12 }
          }
        >
          <p className="text-text-tertiary mb-1">{points[current].label}</p>
          {series.map((name, s) => (
            <p key={name} className="flex items-center gap-1.5">
              <span
                className="w-3 h-0.5 rounded-full"
                style={{ background: color(s) }}
              />
              <span className="font-semibold text-text-primary">
                {formatChartValue(points[current].values[s], unit)}
              </span>
              <span className="text-text-secondary">{name}</span>
            </p>
          ))}
          {points[current].note && (
            <p className="text-text-secondary">{points[current].note}</p>
          )}
        </div>
      )}
    </div>
  );
}
