import type { CapacitorConfig } from "@capacitor/cli";
import app from "./app.json";
const config: CapacitorConfig = {
  appName: app.title,
  appId: app.appId,
  webDir: "dist",
  backgroundColor: "#c6e1d2",
  ios: { contentInset: "never" },
  android: { allowMixedContent: false },
};
export default config;
