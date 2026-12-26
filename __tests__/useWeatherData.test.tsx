import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { ReactNode } from "react";
import { useWeatherData } from "@/hooks/useWeatherData";
import type { GeocodingCity } from "@/app/weather/services/city-utils";
import { makeWeather } from "./fixtures/weather";

const wrapper = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    {children}
  </SWRConfig>
);

const madrid: GeocodingCity = {
  id: 1,
  name: "Madrid",
  latitude: 40.41,
  longitude: -3.7,
  country: "España",
  country_code: "ES",
};

const ok = (temperature: number) => ({
  ok: true,
  json: async () => makeWeather({ current: { temperature_2m: temperature } }),
});

const flush = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useWeatherData", () => {
  it("refreshes on its own while the app stays open", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(ok(20)).mockResolvedValue(ok(25)),
    );
    const { result } = renderHook(() => useWeatherData(madrid), { wrapper });
    await flush();
    expect(result.current.weather?.current.temperature_2m).toBe(20);

    await flush(16 * 60_000);
    expect(result.current.weather?.current.temperature_2m).toBe(25);
  });

  it("keeps the forecast on screen when a refresh fails, then recovers", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(20));
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useWeatherData(madrid), { wrapper });
    await flush();

    await act(async () => {
      await result.current.refresh().catch(() => {});
    });
    expect(result.current.error).toBeDefined();
    expect(result.current.weather?.current.temperature_2m).toBe(20);

    // Offline for a while: it must still be trying when the network is back.
    await flush(10 * 60_000);
    fetchMock.mockResolvedValue(ok(25));
    await flush(2 * 60_000);
    expect(result.current.error).toBeUndefined();
    expect(result.current.weather?.current.temperature_2m).toBe(25);
  });

  it("does not ask again for a new GPS fix in the same place", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok(20));
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = renderHook(({ city }) => useWeatherData(city), {
      wrapper,
      initialProps: { city: madrid },
    });
    await flush();
    rerender({ city: { ...madrid, id: 999, latitude: 40.4102 } });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
