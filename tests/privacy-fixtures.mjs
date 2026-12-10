/**
 * Disposable-database privacy proof. Copies the local D1 SQLite, applies the
 * version-controlled seed with --no-content, inserts synthetic fixtures and
 * verifies the access policy against real internal reference edges.
 *
 * Run: node tests/privacy-fixtures.mjs
 * Nothing in the live application or its database is modified.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { resolveAccess, projectRestrictedMetadata } from "../src/lib/access.ts";
import { mapParentEdge, PARENT_EDGE_SQL, RELATION_SLUG } from "../src/lib/parent-adapter.ts";
import { decidePublicEntry, entrySubject, experimentSubject } from "../src/lib/public-content.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");
const dir = mkdtempSync(join(tmpdir(), "gml-privacy-"));
for (const file of readdirSync(source)) copyFileSync(join(source, file), join(dir, file));
const dbFile = readdirSync(dir).find((f) => f.endsWith(".sqlite") && !f.startsWith("metadata"));
const dbPath = join(dir, dbFile);
console.log(`Disposable DB: ${dbPath}`);

execFileSync(
	"npx",
	[
		"emdash",
		"seed",
		"--database",
		dbPath,
		"--on-conflict",
		"update",
		"--no-content",
		"--cwd",
		root,
	],
	{ cwd: root, stdio: "pipe" },
);

const db = new DatabaseSync(dbPath);
const relationId = db
	.prepare("SELECT id FROM _emdash_relations WHERE slug = ?")
	.get(RELATION_SLUG)?.id;
assert.ok(relationId, "relation must exist after seed");

const experiments = [
	["exp_public", "exp-public", "published", "public", "gp_public", null],
	["exp_private", "exp-private", "published", "private", "gp_private", null],
	["exp_restricted", "exp-restricted", "published", "restricted", "gp_restricted", null],
	["exp_draft", "exp-draft", "draft", "public", "gp_draft", null],
	["exp_deleted", "exp-deleted", "published", "public", "gp_deleted", "2026-01-01T00:00:00.000Z"],
	["exp_unknown", "exp-unknown", "published", "mystery", "gp_unknown", null],
];
const insertExperiment = db.prepare(
	`INSERT INTO ec_experiments (id, slug, status, access, translation_group, title, experiment_number, deleted_at)
	 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
for (const [id, slug, status, access, group, deletedAt] of experiments) {
	insertExperiment.run(id, slug, status, access, group, `Experiment ${id}`, 1, deletedAt);
}

const entries = [
	// id, association, access, status, parent group (null = no edge)
	["standalone_none", "standalone", "public", "published", null],
	["standalone_with_parent", "standalone", "public", "published", "gp_public"],
	["assoc_public", "experiment", "public", "published", "gp_public"],
	["assoc_private_parent", "experiment", "public", "published", "gp_private"],
	["assoc_restricted_parent", "experiment", "public", "published", "gp_restricted"],
	["assoc_draft_parent", "experiment", "public", "published", "gp_draft"],
	["assoc_deleted_parent", "experiment", "public", "published", "gp_deleted"],
	["assoc_unknown_parent", "experiment", "public", "published", "gp_unknown"],
	["assoc_missing_edge", "experiment", "public", "published", null],
	["assoc_broken_edge", "experiment", "public", "published", "gp_missing"],
	["private_entry", "standalone", "private", "published", null],
	["restricted_entry", "standalone", "restricted", "published", null],
	["unknown_access", "standalone", "bogus", "published", null],
	["draft_entry", "standalone", "public", "draft", null],
	["featured_private", "standalone", "private", "published", null],
];
const insertEntry = db.prepare(
	`INSERT INTO ec_entries (id, slug, status, access, association_type, translation_group, title, featured)
	 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertEdge = db.prepare(
	`INSERT INTO _emdash_content_references (id, relation_id, parent_group, child_group, sort_order)
	 VALUES (?, ?, ?, ?, 0)`,
);
for (const [id, association, access, status, parentGroup] of entries) {
	insertEntry.run(id, id, status, access, association, `g_${id}`, `Entry ${id}`, id === "featured_private" ? 1 : 0);
	if (parentGroup) insertEdge.run(`edge_${id}`, relationId, parentGroup, `g_${id}`);
}

const expected = new Map([
	["standalone_none", "public"],
	["standalone_with_parent", "deny"],
	["assoc_public", "public"],
	["assoc_private_parent", "deny"],
	["assoc_restricted_parent", "deny"],
	["assoc_draft_parent", "deny"],
	["assoc_deleted_parent", "deny"],
	["assoc_unknown_parent", "deny"],
	["assoc_missing_edge", "deny"],
	["assoc_broken_edge", "deny"],
	["private_entry", "private"],
	["restricted_entry", "restricted"],
	["unknown_access", "deny"],
	["draft_entry", "deny"],
	["featured_private", "private"],
]);

const edgeQuery = db.prepare(PARENT_EDGE_SQL);
let failures = 0;
for (const [id, association, access, status] of entries) {
	const row = edgeQuery.get({ relationSlug: RELATION_SLUG, childId: id });
	const parent = mapParentEdge(row);
	const subject = {
		id,
		status,
		access,
		associationType: association,
		parent,
		title: `Entry ${id}`,
	};
	const actual = resolveAccess(subject);
	const want = expected.get(id);
	if (actual !== want) {
		failures++;
		console.error(`FAIL ${id}: expected ${want}, got ${actual}`, row);
	} else {
		console.log(`ok ${id} -> ${actual} (parent ${parent.kind})`);
	}
}

// Experiments and restricted metadata projection.
const expPublic = { id: "exp_public", slug: "exp-public", status: "published", data: { title: "EXP", access: "public", experiment_number: 0, tagline: "t", tagline_public_safe: false } };
assert.equal(resolveAccess(experimentSubject(expPublic)), "public");
assert.equal(resolveAccess(experimentSubject({ ...expPublic, status: "draft" })), "deny");
const restrictedSubject = experimentSubject({
	...expPublic,
	data: { ...expPublic.data, access: "restricted" },
});
const decision = decidePublicEntry(restrictedSubject, expPublic);
assert.equal(decision.outcome, "restricted");
assert.deepEqual(Object.keys(decision.metadata).sort(), ["experimentNumber", "notice", "slug", "tagline", "title"]);
assert.equal(decision.metadata.tagline, null);
assert.equal(decision.metadata.experimentNumber, 0);
assert.equal(projectRestrictedMetadata({ ...restrictedSubject, taglinePublicSafe: true }).tagline, "t");

// Repeat application must not create duplicates.
execFileSync("npx", ["emdash", "seed", "--database", dbPath, "--on-conflict", "update", "--no-content", "--cwd", root], {
	cwd: root,
	stdio: "pipe",
});
assert.equal(db.prepare("SELECT COUNT(*) n FROM _emdash_collections").get().n, 4);
assert.equal(db.prepare("SELECT COUNT(*) n FROM _emdash_relations WHERE slug = ?").get(RELATION_SLUG).n, 1);

db.close();
rmSync(dir, { recursive: true, force: true });
if (failures > 0) process.exitCode = 1;
console.log(`Privacy fixtures: ${entries.length - failures}/${entries.length} passed; repeat seed verified; temp DB removed.`);
