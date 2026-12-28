import assert from "node:assert/strict";
import test from "node:test";

import { canAccessAdmin, canPerformAdminActions, isAdminRole, isStaffRole } from "./guard.ts";

test("recognizes admin and editor staff roles only", () => {
	assert.equal(isAdminRole("admin"), true);
	assert.equal(isAdminRole("editor"), false);
	assert.equal(isStaffRole("admin"), true);
	assert.equal(isStaffRole("editor"), true);
	assert.equal(isStaffRole("viewer"), false);
});

test("admin shell access requires an active staff account", () => {
	assert.equal(canAccessAdmin({ role: "admin", isActive: true }), true);
	assert.equal(canAccessAdmin({ role: "editor", isActive: true }), true);
	assert.equal(canAccessAdmin({ role: "editor", isActive: false }), false);
	assert.equal(canAccessAdmin({ role: "viewer", isActive: true }), false);
	assert.equal(canAccessAdmin(null), false);
	assert.equal(canAccessAdmin(undefined), false);
});

test("sensitive admin actions require the admin role explicitly", () => {
	assert.equal(canPerformAdminActions({ role: "admin", isActive: true }), true);
	assert.equal(canPerformAdminActions({ role: "editor", isActive: true }), false);
	assert.equal(canPerformAdminActions({ role: "admin", isActive: false }), false);
	assert.equal(canPerformAdminActions(null), false);
});
