import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const appPort = process.env.NSRP_PREVIEW_PORT || "3000";
const dataPort = process.env.NSRP_PREVIEW_DATA_PORT || "3101";
const dataUrl = `http://127.0.0.1:${dataPort}`;
const env = {
  ...process.env,
  NSRP_PREVIEW_PORT: appPort,
  NSRP_PREVIEW_DATA_PORT: dataPort,
  NSRP_PREVIEW_CATALOG_URL: `${dataUrl}/preview/train-lines`,
  NEXT_PUBLIC_SUPABASE_URL: dataUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: "ui-preview-local",
  SUPABASE_SERVICE_ROLE_KEY: "ui-preview-local",
  STORAGE_PROVIDER: "supabase",
};
const children = [
  spawn(process.execPath, [fileURLToPath(new URL("./ui-preview.mjs", import.meta.url))], { env, stdio: "inherit" }),
  spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", appPort], { env, stdio: "inherit" }),
];

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

for (const child of children) {
  child.on("error", (error) => {
    console.error(error);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 0));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
