"use client";

import { useMemo, useState } from "react";
import {
  buildChartData,
  formatChartValue,
  type ChartMetric,
  type ChartRange,
} from "@/app/weather/services/chart-data";
import type { WeatherData } from "@/app/weather/services/weather-service";
import SeriesChart, {
  SERIES_COLORS,
} from "@/components/weather/charts/SeriesChart";

interface Props {
  weather: WeatherData;
  tempUnit: "C" | "F";
}

const METRICS: { id: ChartMetric; text: string }[] = [
  { id: "temperature", text: "Temperatura" },
  { id: "rain", text: "Lluvia" },
  { id: "wind", text: "Viento" },
];
const RANGES: { id: ChartRange; text: string; spoken: string }[] = [
  { id: "24h", text: "24 h", spoken: "próximas 24 horas" },
  { id: "7d", text: "7 días", spoken: "próximos 7 días" },
];

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; text: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-full bg-layer-2 p-1 gap-1"
    >
      {options.map(({ id, text }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap ${
            value === id
              ? "bg-accent text-white shadow-sm"
              : "text-text-tertiary hover:text-text-primary"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default function WeatherCharts({ weather, tempUnit }: Props) {
  const [metric, setMetric] = useState<ChartMetric>("temperature");
  const [range, setRange] = useState<ChartRange>("24h");
  const [showTable, setShowTable] = useState(false);

  const data = useMemo(
    () => buildChartData(weather, metric, range, tempUnit),
    [weather, metric, range, tempUnit],
  );
  const values = data.points.flatMap((p) => p.values);
  const hasData = values.some((v) => v !== null);
  const isDry = metric === "rain" && hasData && values.every((v) => !v);
  const metricText = METRICS.find((m) => m.id === metric)!.text;
  const rangeText = RANGES.find((r) => r.id === range)!.spoken;
  // Temperature is the warm hue everywhere; rain and wind start at the blue.
  const firstColor = metric === "temperature" ? 1 : 0;

  return (
    <section
      aria-labelledby="charts-title"
      className="py-6 border-t border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)]"
    >
      <h2
        id="charts-title"
        className="font-semibold text-text-tertiary uppercase mb-4"
        style={{ fontSize: 11.5, letterSpacing: "0.09em" }}
      >
        Evolución
      </h2>
      <div className="flex flex-col sm:flex-row sm:justify-between gap-3 mb-4">
        <Segmented
          label="Dato"
          options={METRICS}
          value={metric}
          onChange={setMetric}
        />
        <Segmented
          label="Periodo"
          options={RANGES}
          value={range}
          onChange={setRange}
        />
      </div>

      <div className="glass-card p-4 sm:p-5">
        <div className="flex items-center gap-4 mb-3 text-[13px] text-text-secondary">
          {data.series.length > 1 ? (
            data.series.map((name, i) => (
              <span key={name} className="flex items-center gap-1.5">
                <span
                  className="w-4 h-0.5 rounded-full"
                  style={{ background: SERIES_COLORS[i] }}
                />
                {name}
              </span>
            ))
          ) : (
            <span>{data.series[0]}</span>
          )}
          <span className="text-text-tertiary">
            {data.unit === "°" ? `°${tempUnit}` : data.unit.trim()}
            {metric === "rain" && (range === "7d" ? " por día" : " por hora")}
          </span>
        </div>

        {isDry || !hasData ? (
          <p className="flex items-center justify-center h-[200px] text-sm text-text-secondary">
            {isDry
              ? `Sin lluvia prevista en ${range === "7d" ? "los" : "las"} ${rangeText}`
              : "No hay datos para este periodo"}
          </p>
        ) : (
          <>
            <SeriesChart
              // Remount per view: the cursor belongs to the previous one.
              key={`${metric}-${range}`}
              data={data}
              label={`${metricText}, ${rangeText}`}
              firstColor={firstColor}
            />
            <button
              type="button"
              aria-expanded={showTable}
              onClick={() => setShowTable(!showTable)}
              className="mt-3 py-2 text-[13px] font-medium text-accent hover:underline"
            >
              {showTable ? "Ocultar tabla" : "Ver como tabla"}
            </button>
            {showTable && (
              <div
                className="mt-2 max-h-80 overflow-y-auto rounded-xl border border-border bg-layer-1"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "var(--color-layer-3) transparent",
                }}
                tabIndex={0}
                role="region"
                aria-label={`Tabla: ${metricText}, ${rangeText}`}
              >
                <table className="w-full text-[13px] text-left tabular-nums">
                  <thead className="sticky top-0 bg-layer-1 text-text-tertiary shadow-[0_1px_0_var(--color-border)]">
                    <tr>
                      <th className="pl-4 py-3 font-medium">Momento</th>
                      {data.series.map((name) => (
                        <th
                          key={name}
                          className="pr-5 py-3 font-medium text-right"
                        >
                          {name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-text-primary">
                    {data.points.map((point) => (
                      <tr
                        key={point.label}
                        className="border-t first:border-t-0 border-border"
                      >
                        <th className="pl-4 py-2.5 font-normal text-text-secondary">
                          {point.label}
                        </th>
                        {point.values.map((v, i) => (
                          <td
                            key={data.series[i]}
                            className="pr-5 py-2.5 font-medium text-right"
                          >
                            {formatChartValue(v, data.unit)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
