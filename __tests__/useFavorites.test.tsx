import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { ReactNode } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import type { GeocodingCity } from "@/app/weather/services/city-utils";

const wrapper = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    {children}
  </SWRConfig>
);

const madrid: GeocodingCity = {
  id: 1,
  name: "Madrid",
  latitude: 40.4168,
  longitude: -3.7038,
  country: "España",
  country_code: "ES",
};
const roma = {
  ...madrid,
  id: 2,
  name: "Roma",
  latitude: 41.9,
  longitude: 12.5,
};

// Open-Meteo answers one place with an object and several with an array.
function stubTemperatures(byLatitude: Record<string, number>) {
  const mock = vi.fn(async (url: string) => {
    const latitudes = new URL(url).searchParams.get("latitude")!.split(",");
    const entries = latitudes.map((lat) => ({
      current: { temperature_2m: byLatitude[lat] },
    }));
    return {
      ok: true,
      json: async () => (entries.length === 1 ? entries[0] : entries),
    };
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("useFavorites", () => {
  it("matches each city with its own temperature, in one request", async () => {
    const fetchMock = stubTemperatures({ "40.42": 10, "41.9": 14 });
    const { result } = renderHook(() => useFavorites(), { wrapper });
    act(() => result.current.toggleFavorite(madrid));
    await waitFor(() =>
      expect(result.current.favorites[0].temperature).toBe(10),
    );
    act(() => result.current.toggleFavorite(roma));
    await waitFor(() =>
      expect(
        result.current.favorites.map((f) => [f.city.name, f.temperature]),
      ).toEqual([
        ["Madrid", 10],
        ["Roma", 14],
      ]),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("survives a reload", () => {
    stubTemperatures({ "40.42": 10 });
    const first = renderHook(() => useFavorites(), { wrapper });
    act(() => first.result.current.toggleFavorite(madrid));
    first.unmount();
    const { result } = renderHook(() => useFavorites(), { wrapper });
    expect(result.current.favorites.map((f) => f.city.name)).toEqual([
      "Madrid",
    ]);
  });

  it("recognises a city located by GPS as the one already starred", () => {
    stubTemperatures({ "40.42": 10 });
    const { result } = renderHook(() => useFavorites(), { wrapper });
    act(() => result.current.toggleFavorite(madrid));
    act(() =>
      result.current.toggleFavorite({ ...madrid, id: 999, latitude: 40.46 }),
    );
    expect(result.current.favorites).toHaveLength(0);
  });

  it.each(["not json", '{"a":1}', '[null,{"name":"X"}]'])(
    "ignores damaged storage: %s",
    (stored) => {
      localStorage.setItem("weather-bp-favorites", stored);
      const { result } = renderHook(() => useFavorites(), { wrapper });
      expect(result.current.favorites).toEqual([]);
    },
  );
});
