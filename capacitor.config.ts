import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();
const allowLocalHttp = process.env.CAPACITOR_DEV_HTTP === "1";

if (!serverUrl) {
  throw new Error(
    "Defina CAPACITOR_SERVER_URL com o endereço do app Flask antes de executar comandos Capacitor."
  );
}

const parsedServerUrl = new URL(serverUrl);
if (parsedServerUrl.protocol !== "https:" && !(allowLocalHttp && parsedServerUrl.protocol === "http:")) {
  throw new Error(
    "CAPACITOR_SERVER_URL precisa usar HTTPS. Para teste local Android, use HTTP e defina CAPACITOR_DEV_HTTP=1."
  );
}

const config: CapacitorConfig = {
  appId: "com.startdev.app",
  appName: "Start.dev",
  webDir: "www",
  server: {
    url: parsedServerUrl.toString(),
    cleartext: allowLocalHttp && parsedServerUrl.protocol === "http:",
  },
};

export default config;
