import { defineConfig } from "@playwright/test";
function server(port: number, backend: string) {
  return {
    command: "pnpm start --hostname 127.0.0.1 --port " + port,
    url: "http://127.0.0.1:" + port + (backend === "mock" ? "/" : "/login"),
    env: { DATA_BACKEND: backend, ENABLE_DEMO_AI: "false" },
  };
}
export default defineConfig({
  testDir: "e2e",
  timeout: 60000,
  workers: 2,
  use: { baseURL: "http://127.0.0.1:3187", channel: process.env.PW_CHANNEL, trace: "retain-on-failure" },
  webServer: [server(3187, "mock"), ...(process.env.ROOMMI_LOCAL_KEY ? [server(3188, "supabase")] : [])],
});
