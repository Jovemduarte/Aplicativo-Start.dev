let deferredPrompt = null;
const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.startdev.app";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function isAndroid() {
  return /android/i.test(window.navigator.userAgent);
}

function createInstallModal() {
  if (document.getElementById("pwa-install-modal")) return;

  const modal = document.createElement("dialog");
  modal.id = "pwa-install-modal";
  modal.style.cssText = [
    "margin: auto",
    "width: min(400px, calc(100% - 32px))",
    "padding: 24px",
    "border-radius: 18px",
    "border: 1px solid rgba(137, 102, 203, 0.35)",
    "background: #211c2b",
    "color: #f0edf5",
    "box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55)",
    "font-family: inherit",
  ].join(";");

  const ios = isIos();
  const isSecure = window.isSecureContext;

  let stepsHtml = "";
  if (ios) {
    stepsHtml = `
      <ol style="margin: 14px 0 18px 18px; line-height: 1.7; font-size: 13px; color: #d4c9e6;">
        <li>Toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima) no Safari.</li>
        <li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li>
        <li>Confirme tocando em <strong>Adicionar</strong>.</li>
      </ol>
    `;
  } else {
    stepsHtml = `
      <ol style="margin: 14px 0 18px 18px; line-height: 1.7; font-size: 13px; color: #d4c9e6;">
        <li>Abra o menu do navegador (<strong>⋮</strong> no canto superior direito do Chrome).</li>
        <li>Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
        <li>Confirme para criar o ícone do <strong>Start.dev</strong> no celular.</li>
      </ol>
    `;
  }

  const httpNote = !isSecure
    ? `<p style="margin: 0 0 16px; padding: 10px 12px; border-radius: 10px; background: rgba(99, 102, 241, 0.16); border: 1px solid rgba(129, 140, 248, 0.35); font-size: 12px; line-height: 1.5; color: #c7d2fe;">
        Dica: em rede local (HTTP), o navegador cria o atalho pelo menu <strong>⋮</strong>. Quando publicar com <strong>HTTPS</strong>, o botão abre a instalação automática em 1 clique!
      </p>`
    : "";

  modal.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px;">
      <img src="/static/icons/icon-192.png" alt="Start.dev" style="width: 44px; height: 44px; border-radius: 12px;" />
      <div>
        <strong style="display: block; font-size: 16px;">Instalar Start.dev</strong>
        <span style="font-size: 12px; color: #b4adbf;">Use como aplicativo no celular</span>
      </div>
    </div>
    ${stepsHtml}
    ${httpNote}
    <button type="button" id="close-pwa-modal" style="width: 100%; height: 42px; border: 0; border-radius: 10px; background: #6366f1; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer;">
      Entendi
    </button>
  `;

  document.body.appendChild(modal);
  document.getElementById("close-pwa-modal").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
}

function updateInstallButtons() {
  const buttons = document.querySelectorAll("[data-install-app]");
  buttons.forEach((btn) => {
    if (isStandalone()) {
      btn.style.display = "none";
    } else {
      btn.style.display = "";
    }
  });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  updateInstallButtons();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  updateInstallButtons();
});

document.addEventListener("DOMContentLoaded", () => {
  updateInstallButtons();

  document.querySelectorAll("[data-install-app]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          deferredPrompt = null;
          updateInstallButtons();
        }
        return;
      }
      createInstallModal();
      document.getElementById("pwa-install-modal").showModal();
    });
  });
});
