/**
 * Build a staging-only Wrangler config from Astro's generated deploy config.
 *
 * @astrojs/cloudflare 14 writes dist/server/wrangler.json from wrangler.jsonc
 * but drops `env` blocks. `wrangler deploy --env staging` would therefore use
 * production bindings. This script rewrites only the resource names in the
 * generated config, so a staging deploy cannot touch production D1 or R2.
 *
 * Run after `astro build`, from the repository root.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = `${root}dist/server/wrangler.json`;
const target = `${root}dist/server/wrangler.staging.json`;

const config = JSON.parse(readFileSync(source, "utf8"));
if (config.name !== "greenmohawklabs") {
	throw new Error(`Unexpected build config name: ${config.name}`);
}
if (config.d1_databases?.length !== 1 || config.r2_buckets?.length !== 1) {
	throw new Error("Expected exactly one D1 database and one R2 bucket binding");
}

config.name = "greenmohawklabs-staging";
config.d1_databases[0].database_name = "greenmohawklabs-staging";
config.r2_buckets[0].bucket_name = "greenmohawklabs-media-staging";
// Never let staging claim the production custom domain.
delete config.routes;
delete config.env;

writeFileSync(target, `${JSON.stringify(config, null, "\t")}\n`);
console.log(`Wrote ${target}: name=${config.name}, D1=${config.d1_databases[0].database_name}, R2=${config.r2_buckets[0].bucket_name}`);
