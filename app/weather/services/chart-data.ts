import type { WeatherData } from "./weather-service";
import { formatValue, parseLocalDate } from "./weather-utils";

export type ChartMetric = "temperature" | "rain" | "wind";
export type ChartRange = "24h" | "7d";

export interface ChartPoint {
  /** Full moment, for the tooltip and the table: "sáb 26, 14:00". */
  label: string;
  /** One value per series; null leaves a gap. */
  values: (number | null)[];
  /** Extra reading for the tooltip, such as the rain probability. */
  note?: string;
}

export interface ChartData {
  kind: "line" | "bar";
  unit: string;
  series: string[];
  points: ChartPoint[];
  /** Axis labels: position in points, fractions allowed. */
  ticks: { at: number; text: string }[];
}

const DAY = 24;

function weekday(date: string): string {
  return parseLocalDate(date).toLocaleDateString("es-ES", { weekday: "short" });
}

function momentLabel(time: string): string {
  const date = time.slice(0, 10);
  return `${weekday(date)} ${Number(date.slice(8))}, ${time.slice(11, 16)}`;
}

const toUnit = (celsius: number | null, tempUnit: "C" | "F") =>
  celsius === null || tempUnit === "C" ? celsius : (celsius * 9) / 5 + 32;

export function buildChartData(
  weather: WeatherData,
  metric: ChartMetric,
  range: ChartRange,
  tempUnit: "C" | "F",
): ChartData {
  const { hourly, daily } = weather;

  // Hourly rain over a week is 168 slivers, most of them empty: totals per day
  // answer the question better.
  if (metric === "rain" && range === "7d") {
    const days = daily.time.slice(0, 7);
    return {
      kind: "bar",
      unit: " mm",
      series: ["Precipitación"],
      points: days.map((date, i) => ({
        label: `${weekday(date)} ${Number(date.slice(8))}`,
        values: [daily.precipitation_sum[i] ?? null],
        note: probabilityNote(daily.precipitation_probability_max[i]),
      })),
      ticks: days.map((date, at) => ({ at, text: weekday(date) })),
    };
  }

  const currentHour = weather.current.time.slice(0, 13);
  const start =
    range === "7d"
      ? 0
      : Math.max(
          0,
          hourly.time.findIndex((time) => time.slice(0, 13) === currentHour),
        );
  const times = hourly.time.slice(
    start,
    start + (range === "7d" ? 7 * DAY : DAY),
  );
  const at = (values: (number | null)[], i: number) =>
    values[start + i] ?? null;

  const ticks =
    range === "7d"
      ? times.flatMap((time, i) =>
          i % DAY === 0
            ? [{ at: i + DAY / 2, text: weekday(time.slice(0, 10)) }]
            : [],
        )
      : times.flatMap((time, i) =>
          Number(time.slice(11, 13)) % 6 === 0
            ? [{ at: i, text: time.slice(11, 16) }]
            : [],
        );

  const points = (read: (i: number) => Omit<ChartPoint, "label">) =>
    times.map((time, i) => ({ label: momentLabel(time), ...read(i) }));

  switch (metric) {
    case "temperature":
      return {
        kind: "line",
        unit: "°",
        series: ["Temperatura"],
        points: points((i) => ({
          values: [toUnit(at(hourly.temperature_2m, i), tempUnit)],
        })),
        ticks,
      };
    case "rain":
      return {
        kind: "bar",
        unit: " mm",
        series: ["Precipitación"],
        points: points((i) => ({
          values: [at(hourly.precipitation, i)],
          note: probabilityNote(at(hourly.precipitation_probability, i)),
        })),
        ticks,
      };
    case "wind":
      return {
        kind: "line",
        unit: " km/h",
        series: ["Viento", "Ráfagas"],
        points: points((i) => ({
          values: [at(hourly.wind_speed_10m, i), at(hourly.wind_gusts_10m, i)],
        })),
        ticks,
      };
  }
}

function probabilityNote(value: number | null | undefined) {
  return value == null ? undefined : `${value}% de probabilidad`;
}

/** Whole units, except rain, where 0.4 mm is worth telling from 0. */
export function formatChartValue(value: number | null, unit: string): string {
  if (value === null || unit !== " mm") return formatValue(value, unit);
  return `${Math.round(value * 10) / 10}${unit}`;
}

/** Round axis values that enclose [min, max], about four steps apart. */
export function niceTicks(min: number, max: number): number[] {
  const span = max - min || 1;
  const rough = span / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(6)),
  );
}
