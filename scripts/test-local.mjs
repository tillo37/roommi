import { execFileSync } from "node:child_process";

function run(...args) {
  execFileSync("pnpm", args, { stdio: "inherit" });
}
const cli = ["dlx", "supabase@3.6.0"];
// Keep CLI output private because start and status both print local credentials.
execFileSync("pnpm", [...cli, "start"], { stdio: ["ignore", "ignore", "inherit"] });
run(...cli, "migration", "up", "--local");
const local = JSON.parse(execFileSync("pnpm", [...cli, "status", "-o", "json"], { encoding: "utf8" }));
if (local.API_URL !== "http://127.0.0.1:56321" || !local.ANON_KEY) throw Error("Expected Roommi's local Supabase stack");
Object.assign(process.env, {
  ROOMMI_LOCAL_KEY: local.ANON_KEY,
  // Lets the database test appoint an admin. The app itself never receives this key.
  ROOMMI_LOCAL_SERVICE_KEY: local.SERVICE_ROLE_KEY ?? "",
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: local.ANON_KEY,
  DATA_BACKEND: "mock",
  ANTHROPIC_API_KEY: "",
  ANTHROPIC_AUTH_TOKEN: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  ENABLE_DEMO_AI: "false",
  ENABLE_GOOGLE: "false",
});
run("test");
run("build");
run("exec", "playwright", "test");
