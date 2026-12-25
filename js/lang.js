// The language of the game. It is chosen once while the page loads; a change reloads the page.
export const LANG_KEY = "borsa-defteri-lang";

function choose() {
  if (typeof document === "undefined") return process.env.GAME_LANG; // the tests run without a browser
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved) return saved;
  } catch { /* A private window may refuse storage. */ }
  return navigator.language.startsWith("tr") ? "tr" : "en";
}

export const lang = choose() === "en" ? "en" : "tr";

// Both versions of a text stand side by side: t("Nakit", "Cash")
export const t = (turkish, english) => (lang === "en" ? english : turkish);
