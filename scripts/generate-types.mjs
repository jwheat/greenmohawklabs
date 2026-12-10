/**
 * Regenerate emdash-env.d.ts from the version-controlled seed without
 * restarting or mutating the running application database.
 *
 * Uses EmDash's own offline type generator (migrate an in-memory DB, apply the
 * seed with --no-content, derive types). Run: node scripts/generate-types.mjs
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// The generator is not a public package export; resolve it from the installed
// package directory instead of depending on an unexported specifier.
const require = createRequire(import.meta.url);
const entry = require.resolve("emdash");
const packageRoot = resolve(dirname(entry), "..");
const generator = resolve(packageRoot, "dist/schema/project-env-types.mjs");
const { generateProjectEnvTypes } = await import(pathToFileURL(generator).href);

const root = fileURLToPath(new URL("..", import.meta.url));
const types = await generateProjectEnvTypes(root);
writeFileSync(new URL("../emdash-env.d.ts", import.meta.url), types, "utf8");
console.log("Wrote emdash-env.d.ts from seed/seed.json");
