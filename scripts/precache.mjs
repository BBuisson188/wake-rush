import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const id = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], {
  encoding: "utf8",
}).trim();
writeFileSync("dist/build.json", JSON.stringify({ id }));
const files = {};
for (const name of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (name.isDirectory() || name.name === "sw.js") continue;
  const path = name.parentPath + "/" + name.name;
  files[path.slice(5)] = createHash("sha256")
    .update(readFileSync(path))
    .digest("hex");
}
writeFileSync(
  "dist/sw.js",
  `const id=${JSON.stringify(id)}, files=${JSON.stringify(files)};\n` +
    readFileSync("scripts/worker.js", "utf8"),
);
