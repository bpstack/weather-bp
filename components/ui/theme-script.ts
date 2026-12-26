export const THEME_STORAGE_KEY = "weather-bp-theme";

/**
 * Runs in <head>, before the first paint: without it a dark-theme user sees a
 * light page until the JavaScript bundle loads.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
