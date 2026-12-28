const communityThemeKey = "mimo-theme";
const communityThemeToggle = document.getElementById("community-theme-toggle");
const communityThemeMeta = document.querySelector('meta[name="theme-color"]');

function communityPreferredTheme() {
  try {
    const storedTheme = localStorage.getItem(communityThemeKey);
    if (storedTheme === "light" || storedTheme === "dark") return storedTheme;
  } catch (error) {
    console.error("Não foi possível ler a preferência de tema salva.", error);
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyCommunityTheme(theme, persist = false) {
  document.documentElement.dataset.theme = theme;
  communityThemeToggle.textContent = theme === "dark" ? "☀" : "☾";
  communityThemeToggle.setAttribute("aria-label", `Ativar tema ${theme === "dark" ? "claro" : "escuro"}`);
  communityThemeMeta.content = theme === "dark" ? "#17141e" : "#f6f4fb";
  if (!persist) return;

  try {
    localStorage.setItem(communityThemeKey, theme);
  } catch (error) {
    console.error("Não foi possível salvar a preferência de tema.", error);
  }
}

applyCommunityTheme(communityPreferredTheme());
communityThemeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyCommunityTheme(nextTheme, true);
});

document.querySelectorAll("form[data-confirm]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});
