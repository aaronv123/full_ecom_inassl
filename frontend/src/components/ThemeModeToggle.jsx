import { useEffect, useState } from "react";
import "./ThemeModeToggle.css";

const themeStorageKey = "shopbyte-theme";

function ThemeModeToggle() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark"
  );
  const isDarkMode = theme === "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem(themeStorageKey, theme);
    } catch (error) {
      console.error("Could not save the color theme preference.", error);
    }
  }, [theme]);

  return (
    <div className="theme-mode-control">
      <span className="theme-mode-label">
        {isDarkMode ? "Dark mode" : "Light mode"}
      </span>
      <button
        type="button"
        className={`theme-mode-switch ${isDarkMode ? "is-night" : "is-light"}`}
        role="switch"
        aria-checked={isDarkMode}
        aria-label="Dark theme"
        title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() =>
          setTheme((current) => current === "dark" ? "light" : "dark")
        }
      >
        <span className="theme-mode-knob" aria-hidden="true">
          {isDarkMode ? (
            <svg viewBox="0 0 24 24">
              <path d="M19.2 15.1A8 8 0 0 1 8.9 4.8 8.1 8.1 0 1 0 19.2 15.1Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          )}
        </span>
      </button>
    </div>
  );
}

export default ThemeModeToggle;
