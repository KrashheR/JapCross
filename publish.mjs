import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const temp = mkdtempSync(join(tmpdir(), "bonus-pages-"));
const dist = resolve("dist");
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    env: { ...process.env, GIT_INDEX_FILE: join(temp, "index") },
  }).trim();

try {
  git("fetch", "origin", "gh-pages");
  const parent = git("rev-parse", "FETCH_HEAD");
  writeFileSync(join(dist, ".nojekyll"), "");
  git("-C", dist, "--work-tree=" + dist, "add", "-f", "--", ".");
  const tree = git("write-tree");
  if (tree === git("rev-parse", parent + "^{tree}")) {
    console.log("No changes to publish.");
  } else {
    const commit = git("commit-tree", tree, "-p", parent, "-m", "Publish Bonus Gift");
    git("push", "origin", commit + ":refs/heads/gh-pages");
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
