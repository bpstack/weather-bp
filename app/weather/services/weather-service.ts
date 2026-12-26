import { z } from "zod";

// Open-Meteo sends null where a model has no value, and may leave a whole
// variable out. Null is kept: turning it into 0 would invent a reading.
const series = z
  .array(z.number().nullable())
  .nullish()
  .transform((v) => v ?? []);
const dates = z
  .array(z.string().nullable())
  .nullish()
  .transform((v) => v ?? []);

const weatherSchema = z.object({
  timezone: z.string(),
  timezone_abbreviation: z.string(),
  utc_offset_seconds: z.number(),
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    wind_speed_10m: z.number(),
    precipitation: z.number(),
    pressure_msl: z.number(),
    weather_code: z.number(),
    cloud_cover: z.number(),
    is_day: z.number(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: series,
    relative_humidity_2m: series,
    apparent_temperature: series,
    precipitation_probability: series,
    precipitation: series,
    weather_code: series,
    cloud_cover: series,
    visibility: series,
    wind_speed_10m: series,
    wind_direction_10m: series,
    wind_gusts_10m: series,
  }),
  minutely_15: z
    .object({ time: z.array(z.string()), precipitation: series })
    .nullish()
    .transform((v) => v ?? undefined),
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: series,
    temperature_2m_min: series,
    apparent_temperature_max: series,
    apparent_temperature_min: series,
    weather_code: series,
    sunrise: dates,
    sunset: dates,
    daylight_duration: series,
    sunshine_duration: series,
    uv_index_max: series,
    precipitation_sum: series,
    rain_sum: series,
    showers_sum: series,
    snowfall_sum: series,
    precipitation_hours: series,
    precipitation_probability_max: series,
    wind_speed_10m_max: series,
    wind_gusts_10m_max: series,
    wind_direction_10m_dominant: series,
  }),
});

export type WeatherData = z.infer<typeof weatherSchema> & {
  cityName: string;
  country: string;
};

interface FetchWeatherArgs {
  latitude: number;
  longitude: number;
  cityName: string;
  country: string;
  days?: 16 | 7;
}

/**
 * Two decimals (~1 km) are finer than the forecast grid. Rounding keeps the
 * device's exact position private, and makes nearby GPS fixes share one URL,
 * so the service worker finds the cached forecast when offline.
 */
export const roundCoord = (value: number) => Math.round(value * 100) / 100;

const BASE_URL = "https://api.open-meteo.com/v1/forecast";

export async function fetchWeather({
  latitude,
  longitude,
  cityName,
  country,
  days = 16,
}: FetchWeatherArgs): Promise<WeatherData> {
  const url = `${BASE_URL}?latitude=${roundCoord(latitude)}&longitude=${roundCoord(longitude)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,pressure_msl,cloud_cover,is_day&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m&minutely_15=precipitation&daily=temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,weather_code,sunrise,sunset,daylight_duration,sunshine_duration,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&forecast_days=${days}&timezone=auto`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) {
    throw new Error("No se pudieron obtener los datos del tiempo");
  }

  const parsed = weatherSchema.parse(await res.json());

  return {
    ...parsed,
    cityName,
    country,
  };
}

const currentTemperatureSchema = z.object({
  current: z.object({ temperature_2m: z.number().nullable() }),
});

/** Current °C for several places in one request, in the order given. */
export async function fetchCurrentTemperatures(
  places: { latitude: number; longitude: number }[],
): Promise<(number | null)[]> {
  const list = (key: "latitude" | "longitude") =>
    places.map((place) => roundCoord(place[key])).join(",");
  const res = await fetch(
    `${BASE_URL}?latitude=${list("latitude")}&longitude=${list("longitude")}&current=temperature_2m`,
    { signal: AbortSignal.timeout(10_000) },
  );
  if (!res.ok) throw new Error("No se pudieron obtener las temperaturas");
  // One place comes back as an object, several as an array.
  const json = await res.json();
  return z
    .array(currentTemperatureSchema)
    .length(places.length)
    .parse(Array.isArray(json) ? json : [json])
    .map((entry) => entry.current.temperature_2m);
}
