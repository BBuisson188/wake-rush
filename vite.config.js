import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const build = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], {
  encoding: "utf8",
}).trim();
export default {
  base: "/wake-rush/",
  define: {
    BUILD: JSON.stringify(build),
    NOTES: JSON.stringify(
      readFileSync("CHANGELOG.md", "utf8").split("## ")[1].trim(),
    ),
  },
  build: { target: "safari17", chunkSizeWarningLimit: 600 },
};
