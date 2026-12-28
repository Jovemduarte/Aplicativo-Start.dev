const launchScreen = document.getElementById("app-launch-screen");

if (launchScreen && window.matchMedia("(max-width: 620px)").matches) {
  const message = launchScreen.querySelector(".launch-screen-message");
  const retryButton = launchScreen.querySelector("[data-launch-retry]");
  const startedAt = performance.now();
  let isReady = false;

  const timeoutId = window.setTimeout(() => {
    if (isReady) return;

    launchScreen.classList.add("has-error");
    launchScreen.setAttribute("role", "alert");
    launchScreen.setAttribute("aria-live", "assertive");
    message.textContent = "A conexão está demorando. Verifique sua internet e tente novamente.";
    retryButton.hidden = false;
  }, 15000);

  window.addEventListener("startdev:ready", () => {
    if (isReady) return;

    isReady = true;
    window.clearTimeout(timeoutId);
    retryButton.hidden = true;
    launchScreen.classList.remove("has-error");
    window.setTimeout(() => {
      launchScreen.classList.add("is-hidden");
      launchScreen.setAttribute("aria-hidden", "true");
    }, Math.max(0, 600 - (performance.now() - startedAt)));
  }, { once: true });

  retryButton.addEventListener("click", () => window.location.reload());
}
