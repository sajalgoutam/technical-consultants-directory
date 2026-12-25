import { spawn } from "node:child_process";

const isWin = process.platform === "win32";

const backend = spawn(process.execPath, ["server/index.js"], {
  stdio: "inherit",
});

const frontend = isWin
  ? spawn("npm run dev", { stdio: "inherit", shell: true })
  : spawn("npm", ["run", "dev"], { stdio: "inherit" });

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

backend.on("exit", (code) => {
  if (code !== null && code !== 0) {
    console.error(`Backend exited with code ${code}`);
  }
});

frontend.on("exit", (code) => {
  backend.kill();
  process.exit(code ?? 0);
});
