/**
 * Regression: site loaders expose the slug as `entry.id`, but relation edges
 * join on the database ULID in `entry.data.id`. Passing the slug makes every
 * real associated entry look parentless and lets an inconsistent standalone
 * entry look public.
 *
 * Run: node --test tests/loaders.test.mjs
 * Uses a disposable copy of the live D1; nothing in the application changes.
 */
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { PARENT_EDGE_SQL } from "../src/lib/parent-adapter.ts";
import { nativeDatabaseId } from "../src/lib/public-loaders.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");
const dir = mkdtempSync(join(tmpdir(), "gml-loaders-"));
for (const file of readdirSync(source)) copyFileSync(join(source, file), join(dir, file));
const dbFile = readdirSync(dir).find((f) => f.endsWith(".sqlite") && !f.startsWith("metadata"));
const db = new DatabaseSync(join(dir, dbFile));

const relationId = db
	.prepare("SELECT id FROM _emdash_relations WHERE slug = ?")
	.get("experiment_entries")?.id;
assert.ok(relationId, "relation must exist in the seeded database");

const experimentId = "loader_test_experiment";
const experimentGroup = "g_loader_test_experiment";
db.prepare(
	`INSERT INTO ec_experiments (id, slug, status, access, translation_group, title, experiment_number)
	 VALUES (?, ?, 'published', 'public', ?, 'Loader Test Experiment', 1)`,
).run(experimentId, "loader-test-experiment", experimentGroup);

const ulid = "01LOADERTEST0000000000000001";
const slug = "loader-slug-test";
const group = "g_loader_slug_test";
db.prepare(
	`INSERT INTO ec_entries (id, slug, status, access, association_type, translation_group, title)
	 VALUES (?, ?, 'published', 'public', 'experiment', ?, 'Loader Test Entry')`,
).run(ulid, slug, group);
db.prepare(
	`INSERT INTO _emdash_content_references (id, relation_id, parent_group, child_group, sort_order)
	 VALUES (?, ?, ?, ?, 0)`,
).run("loader_test_edge", relationId, experimentGroup, group);

const entry = {
	id: slug,
	slug,
	status: "published",
	data: { id: ulid, access: "public", association_type: "experiment", title: "Loader Test Entry" },
};

assert.equal(nativeDatabaseId(entry), ulid, "loader must use the database ULID, not the slug");
const edgeQuery = db.prepare(PARENT_EDGE_SQL);
assert.ok(
	edgeQuery.get({ relationSlug: "experiment_entries", childId: nativeDatabaseId(entry) }),
	"the real parent edge is found by ULID",
);
assert.equal(
	edgeQuery.get({ relationSlug: "experiment_entries", childId: entry.id }),
	undefined,
	"the slug must not be used to resolve relation edges",
);

db.close();
rmSync(dir, { recursive: true, force: true });
console.log("Loader relation id: 2/2 assertions passed; disposable DB removed.");
