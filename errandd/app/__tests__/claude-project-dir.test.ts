import { expect, test } from "bun:test";
import { homedir } from "node:os";
import { join } from "node:path";
import { claudeProjectDir } from "../../shared/claudeProjectDir";

test("slashes, backslashes and dots in the cwd all become dashes", () => {
  expect(claudeProjectDir("/Users/a/src/my.repo")).toBe(join(homedir(), ".claude", "projects", "-Users-a-src-my-repo"));
  expect(claudeProjectDir("C:\\work\\app.v2")).toBe(join(homedir(), ".claude", "projects", "C:-work-app-v2"));
});

test("defaults to process.cwd()", () => {
  expect(claudeProjectDir()).toBe(claudeProjectDir(process.cwd()));
});
