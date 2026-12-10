import assert from "node:assert/strict";
import test from "node:test";

import {
	isAccess,
	isKnownAssociation,
	isPublic,
	projectRestrictedMetadata,
	resolveAccess,
} from "../src/lib/access.ts";

const base = { id: "e1", status: "published", access: "public" };

test("access values fail closed", () => {
	assert.equal(isAccess("public"), true);
	assert.equal(isAccess("private"), true);
	assert.equal(isAccess("restricted"), true);
	assert.equal(isAccess("PUBLIC"), false);
	assert.equal(isAccess(undefined), false);
	assert.equal(isAccess(null), false);
	assert.equal(isKnownAssociation("experiment"), true);
	assert.equal(isKnownAssociation("standalone"), true);
	assert.equal(isKnownAssociation(""), false);
});

test("experiments: published public is public; other states deny or restrict", () => {
	assert.equal(resolveAccess(base), "public");
	assert.equal(resolveAccess({ ...base, status: "draft" }), "deny");
	assert.equal(resolveAccess({ ...base, status: "scheduled" }), "deny");
	assert.equal(resolveAccess({ ...base, access: "private" }), "private");
	assert.equal(resolveAccess({ ...base, access: "restricted" }), "restricted");
	assert.equal(resolveAccess({ ...base, access: "unknown" }), "deny");
	assert.equal(resolveAccess({ id: "e1", status: "published" }), "deny");
});

test("standalone entries require no parent", () => {
	const standalone = { ...base, associationType: "standalone", parent: { kind: "none" } };
	assert.equal(resolveAccess(standalone), "public");
	assert.equal(
		resolveAccess({
			...standalone,
			parent: { kind: "valid", status: "published", access: "public" },
		}),
		"deny",
	);
	assert.equal(
		resolveAccess({ ...standalone, parent: { kind: "broken" } }),
		"deny",
	);
});

test("associated entries require a published public parent", () => {
	const child = { ...base, associationType: "experiment" };
	const valid = { kind: "valid", status: "published", access: "public" };
	assert.equal(resolveAccess({ ...child, parent: valid }), "public");
	for (const parent of [
		{ kind: "valid", status: "published", access: "private" },
		{ kind: "valid", status: "published", access: "restricted" },
		{ kind: "valid", status: "draft", access: "public" },
		{ kind: "valid", status: "scheduled", access: "public" },
		{ kind: "valid", status: "published", access: "unknown" },
		{ kind: "broken" },
		{ kind: "deleted" },
		{ kind: "unpublished" },
		{ kind: "unknown" },
		{ kind: "none" },
	]) {
		assert.equal(resolveAccess({ ...child, parent }), "deny", JSON.stringify(parent));
	}
	assert.equal(resolveAccess({ ...child }), "deny");
});

test("unknown association and featured never bypass access", () => {
	assert.equal(
		resolveAccess({
			...base,
			associationType: "unknown",
			parent: { kind: "valid", status: "published", access: "public" },
		}),
		"deny",
	);
	assert.equal(isPublic({ ...base, featured: true, access: "private" }), false);
});

test("restricted projection exposes only the metadata allowlist", () => {
	const subject = {
		...base,
		access: "restricted",
		title: "Restricted title",
		slug: "restricted-title",
		experimentNumber: 7,
		tagline: "secret tagline",
		taglinePublicSafe: false,
		content: [{ _type: "block" }],
		references: { experiment: {} },
	};
	const projected = projectRestrictedMetadata(subject);
	assert.deepEqual(Object.keys(projected).sort(), [
		"experimentNumber",
		"notice",
		"slug",
		"tagline",
		"title",
	]);
	assert.equal(projected.tagline, null);
	assert.equal(projected.experimentNumber, 7);
	assert.match(projected.notice, /withheld/);
	assert.equal(
		projectRestrictedMetadata({ ...subject, taglinePublicSafe: true }).tagline,
		"secret tagline",
	);
});
