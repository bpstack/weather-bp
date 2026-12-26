export type GeocodingCity = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
  continent?: string;
};

// Every ISO 3166-1 country; Turkey, Cyprus and the Caucasus sit where most
// Spanish-language weather sites put them.
const CONTINENT_COUNTRIES: Record<string, string> = {
  Europa:
    "AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK",
  América:
    "AG AI AR AW BB BL BM BO BQ BR BS BZ CA CL CO CR CU CW DM DO EC FK GD GF GL GP GT GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PM PR PY SR SV SX TC TT US UY VC VE VG VI",
  Asia: "AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
  Oceanía:
    "AS AU CC CK CX FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS",
  África:
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW",
};

const countryToContinent = new Map(
  Object.entries(CONTINENT_COUNTRIES).flatMap(([continent, codes]) =>
    codes.split(" ").map((code) => [code, continent] as const),
  ),
);

export const getContinent = (countryCode: string): string =>
  countryToContinent.get(countryCode) ?? "Otros";

const popularCities: GeocodingCity[] = [
  {
    id: 1,
    name: "Madrid",
    latitude: 40.4168,
    longitude: -3.7038,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 2,
    name: "Barcelona",
    latitude: 41.3874,
    longitude: 2.1686,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 3,
    name: "Valencia",
    latitude: 39.4699,
    longitude: -0.3763,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 4,
    name: "Sevilla",
    latitude: 37.3891,
    longitude: -5.9845,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 5,
    name: "Málaga",
    latitude: 36.7213,
    longitude: -4.4214,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 6,
    name: "Bilbao",
    latitude: 43.263,
    longitude: -2.935,
    country: "España",
    country_code: "ES",
    continent: "Europa",
  },
  {
    id: 7,
    name: "París",
    latitude: 48.8566,
    longitude: 2.3522,
    country: "Francia",
    country_code: "FR",
    continent: "Europa",
  },
  {
    id: 8,
    name: "Londres",
    latitude: 51.5074,
    longitude: -0.1278,
    country: "Reino Unido",
    country_code: "GB",
    continent: "Europa",
  },
  {
    id: 9,
    name: "Roma",
    latitude: 41.9028,
    longitude: 12.4964,
    country: "Italia",
    country_code: "IT",
    continent: "Europa",
  },
  {
    id: 10,
    name: "Berlín",
    latitude: 52.52,
    longitude: 13.405,
    country: "Alemania",
    country_code: "DE",
    continent: "Europa",
  },
  {
    id: 11,
    name: "Nueva York",
    latitude: 40.7128,
    longitude: -74.006,
    country: "Estados Unidos",
    country_code: "US",
    continent: "América",
  },
  {
    id: 12,
    name: "Los Ángeles",
    latitude: 34.0522,
    longitude: -118.2437,
    country: "Estados Unidos",
    country_code: "US",
    continent: "América",
  },
  {
    id: 13,
    name: "Toronto",
    latitude: 43.6532,
    longitude: -79.3832,
    country: "Canadá",
    country_code: "CA",
    continent: "América",
  },
  {
    id: 14,
    name: "Ciudad de México",
    latitude: 19.4326,
    longitude: -99.1332,
    country: "México",
    country_code: "MX",
    continent: "América",
  },
  {
    id: 15,
    name: "Buenos Aires",
    latitude: -34.6037,
    longitude: -58.3816,
    country: "Argentina",
    country_code: "AR",
    continent: "América",
  },
  {
    id: 16,
    name: "São Paulo",
    latitude: -23.5505,
    longitude: -46.6333,
    country: "Brasil",
    country_code: "BR",
    continent: "América",
  },
  {
    id: 17,
    name: "Tokio",
    latitude: 35.6762,
    longitude: 139.6503,
    country: "Japón",
    country_code: "JP",
    continent: "Asia",
  },
  {
    id: 18,
    name: "Pekín",
    latitude: 39.9042,
    longitude: 116.4074,
    country: "China",
    country_code: "CN",
    continent: "Asia",
  },
  {
    id: 19,
    name: "Seúl",
    latitude: 37.5665,
    longitude: 126.978,
    country: "Corea del Sur",
    country_code: "KR",
    continent: "Asia",
  },
  {
    id: 20,
    name: "Bangkok",
    latitude: 13.7563,
    longitude: 100.5018,
    country: "Tailandia",
    country_code: "TH",
    continent: "Asia",
  },
  {
    id: 21,
    name: "Dubái",
    latitude: 25.2048,
    longitude: 55.2708,
    country: "Emiratos Árabes",
    country_code: "AE",
    continent: "Asia",
  },
  {
    id: 22,
    name: "Singapur",
    latitude: 1.3521,
    longitude: 103.8198,
    country: "Singapur",
    country_code: "SG",
    continent: "Asia",
  },
  {
    id: 23,
    name: "Sídney",
    latitude: -33.8688,
    longitude: 151.2093,
    country: "Australia",
    country_code: "AU",
    continent: "Oceanía",
  },
  {
    id: 24,
    name: "Melbourne",
    latitude: -37.8136,
    longitude: 144.9631,
    country: "Australia",
    country_code: "AU",
    continent: "Oceanía",
  },
  {
    id: 25,
    name: "Auckland",
    latitude: -36.8485,
    longitude: 174.7633,
    country: "Nueva Zelanda",
    country_code: "NZ",
    continent: "Oceanía",
  },
  {
    id: 26,
    name: "Ciudad del Cabo",
    latitude: -33.9249,
    longitude: 18.4241,
    country: "Sudáfrica",
    country_code: "ZA",
    continent: "África",
  },
  {
    id: 27,
    name: "El Cairo",
    latitude: 30.0444,
    longitude: 31.2357,
    country: "Egipto",
    country_code: "EG",
    continent: "África",
  },
  {
    id: 28,
    name: "Marrakech",
    latitude: 31.6295,
    longitude: -7.9811,
    country: "Marruecos",
    country_code: "MA",
    continent: "África",
  },
];

export const getPopularCities = () => popularCities;

interface GeolocationResult {
  city: GeocodingCity;
  error?: never;
}

interface GeolocationError {
  city?: never;
  error: string;
}

export type GeolocationResponse = GeolocationResult | GeolocationError;

// Distance in km between two coordinates (haversine).
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Checks a city read back from storage: old or edited data must not crash. */
export function isStoredCity(value: unknown): value is GeocodingCity {
  const city = value as GeocodingCity | null;
  return (
    typeof city?.name === "string" &&
    Number.isFinite(city.latitude) &&
    Number.isFinite(city.longitude)
  );
}

/**
 * Whether two entries are the same city. Ids do not tell: a GPS fix gets a new
 * one each time, and its position is the device's, not the city centre's.
 */
export function isSameCity(a: GeocodingCity, b: GeocodingCity): boolean {
  return (
    a.name === b.name &&
    haversineKm(a.latitude, a.longitude, b.latitude, b.longitude) < 25
  );
}

/**
 * Moves shorter than this keep the current city: it respects Nominatim's usage
 * limits and avoids churn from position jitter.
 */
export const MIN_MOVE_KM = 2;

// Reverse geocode coordinates into a GeocodingCity (Nominatim/OpenStreetMap).
// Falls back to a coords-only "Mi ubicación" city when the lookup fails.
export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<GeocodingCity> {
  const fallback: GeocodingCity = {
    id: Date.now(),
    name: "Mi ubicación",
    latitude,
    longitude,
    country: "Desconocido",
    country_code: "XX",
    continent: "Otros",
  };

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=es`,
      { signal: AbortSignal.timeout(5_000) },
    );

    if (!response.ok) return fallback;

    const data = await response.json();
    const address = data.address || {};

    const cityName =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      "Mi ubicación";
    const country = address.country || "Desconocido";
    const countryCode = (address.country_code || "XX").toUpperCase();

    return {
      id: Date.now(),
      name: cityName,
      latitude,
      longitude,
      country,
      country_code: countryCode,
      continent: getContinent(countryCode),
    };
  } catch {
    return fallback;
  }
}

// Standard GeolocationPositionError codes. Reading them off the caught value
// instead is unsafe: anything that is not a GeolocationPositionError has
// neither `code` nor these constants, so `switch (undefined)` matches
// `case undefined` — the first branch — and blames the user's permissions.
const GEOLOCATION_ERROR = {
  PERMISSION_DENIED: 1,
  POSITION_UNAVAILABLE: 2,
  TIMEOUT: 3,
} as const;

function isGeolocationError(err: unknown): err is GeolocationPositionError {
  return typeof (err as GeolocationPositionError | null)?.code === "number";
}

/**
 * Locates the device. `known` is the last located city: if the device has not
 * left it, it is returned as is, without asking Nominatim again.
 */
export async function getUserLocation(
  known?: GeocodingCity | null,
): Promise<GeolocationResponse> {
  if (!navigator.geolocation) {
    return { error: "Tu navegador no soporta geolocalización" };
  }

  try {
    const position = await new Promise<GeolocationPosition>(
      (resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes cache
        });
      },
    );

    const { latitude, longitude } = position.coords;
    if (
      known &&
      haversineKm(known.latitude, known.longitude, latitude, longitude) <
        MIN_MOVE_KM
    ) {
      return { city: known };
    }
    return { city: await reverseGeocode(latitude, longitude) };
  } catch (err) {
    // Anything that is not a geolocation failure (a bug in this block, a
    // TypeError…) must not be dressed up as a permissions problem.
    if (!isGeolocationError(err)) {
      return { error: "No se pudo obtener la ubicación" };
    }

    const isPWA =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    switch (err.code) {
      case GEOLOCATION_ERROR.PERMISSION_DENIED:
        return {
          error: isPWA
            ? "Permiso denegado. Ve a Ajustes > Apps > Weather BP > Permisos > Ubicación para activarlo."
            : "Permiso denegado. Haz clic en el icono de candado en la barra de direcciones para activar la ubicación.",
        };
      case GEOLOCATION_ERROR.POSITION_UNAVAILABLE:
        return {
          error: "Ubicación no disponible. Verifica que el GPS esté activado.",
        };
      case GEOLOCATION_ERROR.TIMEOUT:
        return { error: "Tiempo de espera agotado. Intenta de nuevo." };
      default:
        return { error: "No se pudo obtener la ubicación" };
    }
  }
}
