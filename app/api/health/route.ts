import { unstable_cache } from "next/cache";

type Json = Record<string, unknown> | null;

const SERVICES: Record<
  string,
  { url: string; isValid: (data: Json) => boolean; headers?: HeadersInit }
> = {
  weather: {
    url: "https://api.open-meteo.com/v1/forecast?latitude=40.42&longitude=-3.70&current=temperature_2m",
    isValid: (data) =>
      typeof (data?.current as Json)?.temperature_2m === "number",
  },
  air_quality: {
    url: "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=40.42&longitude=-3.70&current=european_aqi",
    isValid: (data) =>
      typeof (data?.current as Json)?.european_aqi === "number",
  },
  geocoding: {
    url: "https://geocoding-api.open-meteo.com/v1/search?name=Madrid&count=1&language=es&format=json",
    isValid: (data) => Array.isArray(data?.results) && data.results.length > 0,
  },
  geocoding_osm: {
    url: "https://nominatim.openstreetmap.org/reverse?lat=40.42&lon=-3.70&format=json&accept-language=es",
    isValid: (data) =>
      typeof data?.lat === "string" && typeof data?.lon === "string",
    headers: { "User-Agent": "WeatherBP/1.0 (https://weather.stackbp.es)" },
  },
};

async function checkService({
  url,
  isValid,
  headers,
}: (typeof SERVICES)[string]) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    const latency_ms = Date.now() - start;
    if (!res.ok) {
      return { status: "error", latency_ms, error: `HTTP ${res.status}` };
    }
    return isValid(await res.json())
      ? { status: "ok", latency_ms }
      : { status: "error", latency_ms, error: "Respuesta inválida" };
  } catch (err) {
    return {
      status: "error",
      latency_ms: Date.now() - start,
      error: err instanceof Error ? err.message : "Error desconocido",
    };
  }
}

// The endpoint is public: without a cache, every hit would send four requests
// to third parties. Failures are cached too, or an outage would lift the limit.
const checkAll = unstable_cache(
  async () => ({
    timestamp: new Date().toISOString(),
    services: Object.fromEntries(
      await Promise.all(
        Object.entries(SERVICES).map(async ([name, service]) => [
          name,
          await checkService(service),
        ]),
      ),
    ) as Record<string, Awaited<ReturnType<typeof checkService>>>,
  }),
  ["health"],
  { revalidate: 60 },
);

// The result is cached, not the response: the check must not run at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  const { timestamp, services } = await checkAll();
  const results = Object.values(services);
  const failCount = results.filter((s) => s.status === "error").length;
  const status =
    failCount === 0 ? "ok" : failCount === results.length ? "down" : "degraded";

  return Response.json(
    { status, timestamp, services },
    { status: status === "ok" ? 200 : 503 },
  );
}
