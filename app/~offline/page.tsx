import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sin conexión — Weather BP",
  robots: { index: false },
  description: "No hay conexión en este momento.",
};

/**
 * Fallback served by the service worker when a navigation fails and the route
 * is not cached. It is precached via `additionalPrecacheEntries`, so it must
 * stay static and depend on neither data nor the network.
 */
export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Sin conexión</h1>
      <p className="max-w-sm text-balance opacity-80">
        No se ha podido cargar esta página. La última previsión consultada sigue
        disponible durante 24 horas.
      </p>
      {/* A full navigation, which the service worker answers from its cache;
          <Link> would first ask for data that is not there offline. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="text-accent underline">
        Ver la previsión
      </a>
    </main>
  );
}
