import { describe, it, expect } from "vitest";
import {
  buildChartData,
  formatChartValue,
  niceTicks,
} from "@/app/weather/services/chart-data";
import { makeWeather } from "./fixtures/weather";

// Two full days from midnight, as Open-Meteo sends them; the value is the
// position in the series, so a shifted window is easy to spot.
const HOURS = Array.from({ length: 48 }, (_, i) => i);
const weather = makeWeather({
  current: { time: "2026-08-04T12:15" },
  hourly: {
    time: HOURS.map(
      (i) =>
        `2026-08-0${4 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`,
    ),
    temperature_2m: HOURS,
    precipitation: HOURS.map(() => 0),
    precipitation_probability: HOURS.map(() => 40),
    wind_speed_10m: HOURS,
    wind_gusts_10m: HOURS.map((i) => (i === 13 ? null : i * 2)),
  },
  daily: {
    time: ["2026-08-04", "2026-08-05"],
    precipitation_sum: [3.2, null],
    precipitation_probability_max: [80, null],
  },
});

describe("buildChartData", () => {
  it("starts the 24 h view at the current hour, not at midnight", () => {
    const { points } = buildChartData(weather, "temperature", "24h", "C");
    expect(points).toHaveLength(24);
    expect(points[0]).toMatchObject({ label: "mar 4, 12:00", values: [12] });
    expect(points[23]).toMatchObject({ label: "mié 5, 11:00", values: [35] });
  });

  it("converts to the unit the user chose", () => {
    const { points } = buildChartData(weather, "temperature", "24h", "F");
    expect(points[8].values[0]).toBe(68); // 20 °C
  });

  it("adds rain up by day over a week, and keeps missing days as gaps", () => {
    const data = buildChartData(weather, "rain", "7d", "C");
    expect(data.kind).toBe("bar");
    expect(data.points).toEqual([
      { label: "mar 4", values: [3.2], note: "80% de probabilidad" },
      { label: "mié 5", values: [null], note: undefined },
    ]);
  });

  it("pairs wind with its gusts and never invents a missing one", () => {
    const { series, points } = buildChartData(weather, "wind", "24h", "C");
    expect(series).toEqual(["Viento", "Ráfagas"]);
    expect(points[1].values).toEqual([13, null]);
  });
});

describe("niceTicks", () => {
  it.each([
    [0, 11],
    [-7.3, 4.1],
    [0, 0.6],
    [22, 22],
    [98, 104],
  ])("encloses %s to %s in a few even steps", (min, max) => {
    const ticks = niceTicks(min, max);
    expect(ticks[0]).toBeLessThanOrEqual(min);
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.length).toBeLessThanOrEqual(7);
  });
});

describe("formatChartValue", () => {
  it("keeps a decimal for rain only", () => {
    expect(formatChartValue(0.44, " mm")).toBe("0.4 mm");
    expect(formatChartValue(12.6, "°")).toBe("13°");
    expect(formatChartValue(null, " mm")).toBe("-");
  });
});
