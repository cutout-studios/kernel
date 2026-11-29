import { tokenizeValue } from "@cutout/kernel/jsx/token";
import { assertArrayIncludes, assertEquals } from "@std/assert";
import { createMemoryStore } from "./memory.ts";
import type { StorePath } from "./types.ts";

const TEST_GROUP = "document/store";

const tokenizePath = (path: (string | number)[]): StorePath => {
  return path.map(tokenizeValue) as StorePath;
};

Deno.test(`${TEST_GROUP} - createMemoryStore`, () => {
  const [read, write] = createMemoryStore([]);

  const namePath = tokenizePath(["users", 123, "name", "bobadams"]);
  const zipPath = tokenizePath(["users", 123, "address", "zip", 12345]);

  write(namePath);
  write(zipPath);

  assertArrayIncludes(
    read(tokenizePath(["users", 123, "name"]))?.toArray() ?? [],
    [
      tokenizePath(["bobadams"]),
    ],
  );
  assertArrayIncludes(
    read(tokenizePath(["users", 123, "address", "zip"]))?.toArray() ??
      [],
    [tokenizePath([12345])],
  );

  assertEquals(
    read(["users", "nope"].map(tokenizeValue) as StorePath)
      ?.toArray() ?? [],
    [],
  );
});
