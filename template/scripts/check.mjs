import { spawn } from "node:child_process";

const env = { ...process.env, DATABASE_URL: "" };

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env, shell: true });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(command + " " + args.join(" ") + " exited " + code));
    });
  });
}

try {
  await run("npx", ["tsc", "--noEmit"]);
  await run("npm", ["test"]);
  await run("npm", ["run", "build"]);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
