import assert from "node:assert/strict";
import test from "node:test";

import {
	parseAuthorInput,
	parseAuthorListQuery,
	serializeAuthor,
} from "./admin-authors.ts";

test("parseAuthorInput validates and normalizes an author", () => {
	const result = parseAuthorInput({
		displayName: "  Tim Redaksi  ",
		slug: "  tim-redaksi  ",
		bio: "  Menulis tentang keamanan.  ",
		avatarUrl: " /media/avatar.jpg ",
	});
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.deepEqual(result.data, {
		displayName: "Tim Redaksi",
		slug: "tim-redaksi",
		bio: "Menulis tentang keamanan.",
		avatarUrl: "/media/avatar.jpg",
	});

	const minimal = parseAuthorInput({
		displayName: "Penulis",
		slug: "penulis",
	});
	assert.equal(minimal.ok, true);
	if (minimal.ok) {
		assert.equal(minimal.data.bio, null);
		assert.equal(minimal.data.avatarUrl, null);
	}
});

test("parseAuthorInput rejects invalid input", () => {
	const invalid = parseAuthorInput({
		displayName: "",
		slug: "Bad Slug",
		avatarUrl: "javascript:alert(1)",
	});
	assert.equal(invalid.ok, false);
	if (!invalid.ok) {
		assert.ok(invalid.errors.displayName);
		assert.ok(invalid.errors.slug);
		assert.ok(invalid.errors.avatarUrl);
	}
	assert.equal(parseAuthorInput(null).ok, false);
	assert.equal(parseAuthorInput([]).ok, false);
});

test("parseAuthorListQuery parses pagination and search", () => {
	const parsed = parseAuthorListQuery(new URLSearchParams("q=tim&limit=50&offset=10"));
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		assert.deepEqual(parsed.query, { search: "tim", limit: 50, offset: 10 });
	}
	assert.equal(parseAuthorListQuery(new URLSearchParams("limit=101")).ok, false);
	assert.equal(parseAuthorListQuery(new URLSearchParams("offset=-1")).ok, false);
	assert.equal(parseAuthorListQuery(new URLSearchParams(`q=${"a".repeat(101)}`)).ok, false);
});

test("serializeAuthor exposes author fields", () => {
	assert.deepEqual(
		serializeAuthor({
			id: "author-1",
			displayName: "Tim",
			slug: "tim",
			bio: null,
			avatarUrl: null,
		}),
		{
			id: "author-1",
			displayName: "Tim",
			slug: "tim",
			bio: null,
			avatarUrl: null,
		},
	);
});
