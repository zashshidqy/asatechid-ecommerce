import assert from "node:assert/strict";
import test from "node:test";

import {
	isInquiryId,
	parseInquiryListQuery,
	parseInquiryStatusUpdate,
	serializeAdminInquiry,
} from "./admin-inquiries.ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";

test("parseInquiryListQuery applies safe defaults", () => {
	const result = parseInquiryListQuery(new URLSearchParams());
	assert.deepEqual(result, {
		ok: true,
		query: { limit: 20, offset: 0 },
	});
});

test("parseInquiryListQuery accepts valid filters and pagination", () => {
	const result = parseInquiryListQuery(
		new URLSearchParams({ status: "contacted", limit: "50", offset: "40" }),
	);
	assert.deepEqual(result, {
		ok: true,
		query: { status: "contacted", limit: 50, offset: 40 },
	});
});

test("parseInquiryListQuery rejects malformed values", () => {
	assert.equal(
		parseInquiryListQuery(new URLSearchParams({ status: "deleted" })).ok,
		false,
	);
	for (const limit of ["0", "51", "-1", "1.5", "abc"]) {
		assert.equal(
			parseInquiryListQuery(new URLSearchParams({ limit })).ok,
			false,
			`limit ${limit}`,
		);
	}
	for (const offset of ["-1", "1.5", "abc"]) {
		assert.equal(
			parseInquiryListQuery(new URLSearchParams({ offset })).ok,
			false,
			`offset ${offset}`,
		);
	}
});

test("parseInquiryStatusUpdate accepts known statuses only", () => {
	for (const status of ["new", "contacted", "closed", "spam"]) {
		assert.deepEqual(parseInquiryStatusUpdate({ status }), {
			ok: true,
			status,
		});
	}
	assert.equal(parseInquiryStatusUpdate({ status: "archived" }).ok, false);
	assert.equal(parseInquiryStatusUpdate(null).ok, false);
	assert.equal(parseInquiryStatusUpdate([]).ok, false);
	assert.equal(parseInquiryStatusUpdate("new").ok, false);
});

test("isInquiryId validates UUID-shaped ids", () => {
	assert.equal(isInquiryId(VALID_ID), true);
	assert.equal(isInquiryId(VALID_ID.toUpperCase()), true);
	assert.equal(isInquiryId("not-a-uuid"), false);
	assert.equal(isInquiryId(`${VALID_ID}extra`), false);
});

test("serializeAdminInquiry returns ISO timestamps and safe fields", () => {
	const createdAt = new Date("2026-12-26T08:00:00.000Z");
	const updatedAt = new Date("2026-12-26T09:00:00.000Z");
	const item = serializeAdminInquiry({
		id: VALID_ID,
		name: "Pembeli",
		email: null,
		phone: "08123456789",
		message: "Tanya harga",
		productId: null,
		sourceUrl: "/products/contoh",
		status: "new",
		consentAt: null,
		createdAt,
		updatedAt,
	});
	assert.deepEqual(item, {
		id: VALID_ID,
		name: "Pembeli",
		email: null,
		phone: "08123456789",
		message: "Tanya harga",
		productId: null,
		sourceUrl: "/products/contoh",
		status: "new",
		consentAt: null,
		createdAt: "2026-12-26T08:00:00.000Z",
		updatedAt: "2026-12-26T09:00:00.000Z",
	});
});
