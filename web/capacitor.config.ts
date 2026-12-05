import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.rayfolio.app",
  appName: "RAYFOLIO",
  webDir: "out",
  backgroundColor: "#F4FBF7",
  android: {
    // Bank alerts come from the native notification listener, not the web layer.
    allowMixedContent: false,
  },
};

export default config;
