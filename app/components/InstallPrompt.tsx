"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { track } from "@vercel/analytics";
import Sheet from "@/components/ui/Sheet";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/* -------------------- deferred prompt -------------------- */

// The browser fires `beforeinstallprompt` once, usually before the footer is on
// screen, so it is kept here from the moment this file loads.
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setDeferredPrompt(event: BeforeInstallPromptEvent | null) {
  deferredPrompt = event;
  listeners.forEach((notify) => notify());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setDeferredPrompt(e as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setDeferredPrompt(null));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/* -------------------- helpers -------------------- */

function isAppInstalled(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  if (window.matchMedia("(display-mode: window-controls-overlay)").matches)
    return true;
  if (
    "standalone" in window.navigator &&
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  )
    return true;
  if (document.referrer.startsWith("android-app://")) return true;
  return false;
}

function isIOSDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  // iPhone, iPad, iPod classic detection
  if (/iP(hone|od|ad)/.test(ua)) return true;
  // iPadOS 13+ reports as Mac with touch support
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true;
  return false;
}

function isInSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  // Safari but not Chrome/Firefox/Edge on iOS
  return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome/.test(ua);
}

/* -------------------- component -------------------- */

export default function InstallPrompt() {
  const prompt = useSyncExternalStore(
    subscribe,
    () => deferredPrompt,
    () => null,
  );
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  const isIOS = isIOSDevice();
  const isSafari = isInSafari();

  const handleInstallClick = useCallback(async () => {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }
    if (!prompt) return;

    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    track("pwa_install", { outcome, platform: "android" });
    setDeferredPrompt(null);
  }, [isIOS, prompt]);

  const handleCloseIOSModal = useCallback(() => {
    setShowIOSInstructions(false);
  }, []);

  if (isAppInstalled() || (!prompt && !isIOS)) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent text-white hover:bg-accent-hover transition-colors text-sm font-medium"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        Instalar app
      </button>

      {/* iOS instructions modal */}
      {showIOSInstructions && (
        <Sheet
          label="Instalar Weather BP"
          onClose={handleCloseIOSModal}
          className="items-end sm:items-center p-4"
          panelClassName="rounded-2xl max-w-sm p-6 self-end sm:self-center"
        >
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Instalar Weather BP
            </h3>
            <button
              onClick={handleCloseIOSModal}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xl leading-none"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>

          {!isSafari ? (
            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-3">
              <p className="font-medium text-amber-600 dark:text-amber-400">
                Para instalar esta app necesitas usar Safari.
              </p>
              <p>
                Abre esta misma URL en Safari y sigue las instrucciones de
                instalación.
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Para instalar esta app en tu dispositivo:
              </p>

              <ol className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-semibold">
                    1
                  </span>
                  <span className="pt-0.5">
                    Pulsa el botón{" "}
                    <strong className="text-[#007AFF]">Compartir</strong>{" "}
                    <svg
                      className="inline w-4 h-4 text-[#007AFF]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>{" "}
                    en la barra de Safari
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-semibold">
                    2
                  </span>
                  <span className="pt-0.5">
                    Desplázate y toca{" "}
                    <strong>&quot;Añadir a pantalla de inicio&quot;</strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-semibold">
                    3
                  </span>
                  <span className="pt-0.5">
                    Pulsa <strong>&quot;Añadir&quot;</strong> arriba a la
                    derecha
                  </span>
                </li>
              </ol>
            </>
          )}

          <button
            onClick={handleCloseIOSModal}
            className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg transition-colors"
          >
            Entendido
          </button>
        </Sheet>
      )}
    </>
  );
}
