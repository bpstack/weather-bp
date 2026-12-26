"use client";

import { CloudOff, Loader2, RefreshCw } from "lucide-react";

interface Props {
  /** Age of the forecast on screen; null when there is none to show. */
  ageMinutes: number | null;
  onRetry: () => void;
  isRetrying: boolean;
}

function formatAge(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h`;
}

/** Says that the forecast could not be refreshed, and offers to try again. */
export default function DataStatus({ ageMinutes, onRetry, isRetrying }: Props) {
  const hasData = ageMinutes !== null;

  return (
    <div
      role="status"
      className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-[13px] bg-amber-400/10 border-amber-400/35 ${
        hasData ? "mb-4" : "my-8"
      }`}
    >
      <CloudOff
        aria-hidden="true"
        className="w-4 h-4 flex-shrink-0 text-amber-500"
      />
      <p className="flex-1 text-text-primary">
        {hasData
          ? `Datos de hace ${formatAge(ageMinutes)}. No se han podido actualizar.`
          : "No se pudieron obtener los datos del tiempo. Comprueba tu conexión."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium text-text-primary bg-layer-2 hover:bg-layer-3 disabled:opacity-50"
      >
        {isRetrying ? (
          <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />
        )}
        Reintentar
      </button>
    </div>
  );
}
