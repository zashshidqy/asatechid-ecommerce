#!/usr/bin/env node
/**
 * Production launch checklist for the custom Astro + PostgreSQL backend.
 *
 * Usage:
 *   node --experimental-strip-types scripts/launch-check.ts
 *   node --experimental-strip-types scripts/launch-check.ts --staging
 *
 * `--staging` downgrades missing contact data and local env blockers to wording
 * in logs; production requires the custom backend env variables.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { resolveInquiryContact } from "../src/lib/inquiry/contact.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const staging = process.argv.includes("--staging");
const failures: string[] = [];
const warnings: string[] = [];
const passes: string[] = [];

function fail(message: string): void {
	failures.push(message);
}
function warn(message: string): void {
	warnings.push(message);
}
function pass(message: string): void {
	passes.push(message);
}

function readEnvFile(): Record<string, string> {
	const path = `${root}.env`;
	if (!existsSync(path)) return {};
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, "utf8").split("\n")) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const index = trimmed.indexOf("=");
		if (index === -1) continue;
		const key = trimmed.slice(0, index).trim();
		let value = trimmed.slice(index + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		values[key] = value;
	}
	return values;
}

const env = { ...readEnvFile(), ...process.env };

// --- Session secret ------------------------------------------------------
const sessionSecret = env.SESSION_SECRET?.trim() ?? "";
if (!sessionSecret) {
	fail("SESSION_SECRET is missing (required to sign admin sessions)");
} else if (
	/replace|example|changeme|placeholder/i.test(sessionSecret) ||
	sessionSecret.length < 32
) {
	fail("SESSION_SECRET looks like a placeholder or is shorter than 32 characters");
} else {
	pass("SESSION_SECRET is set and not a placeholder");
}

// --- Public origin -------------------------------------------------------
const siteUrl = env.SITE_URL?.trim() ?? "";
if (!siteUrl) {
	fail("SITE_URL is not set (canonical URLs would follow the request host)");
} else {
	try {
		const parsed = new URL(siteUrl);
		if (parsed.protocol !== "https:") {
			fail(`SITE_URL must use https:// in production (got ${parsed.protocol})`);
		} else if (
			["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(parsed.hostname) ||
			parsed.hostname.endsWith(".example.com") ||
			parsed.hostname === "example.com"
		) {
			fail(`SITE_URL still points at a placeholder host (${parsed.hostname})`);
		} else {
			pass(`SITE_URL is an HTTPS origin (${parsed.origin})`);
		}
	} catch {
		fail("SITE_URL is not a valid absolute URL");
	}
}

// --- Contact channels ----------------------------------------------------
const contact = resolveInquiryContact({
	INQUIRY_WHATSAPP_NUMBER: env.INQUIRY_WHATSAPP_NUMBER,
	INQUIRY_EMAIL: env.INQUIRY_EMAIL,
});
for (const issue of contact.issues) fail(issue);
if (!contact.whatsappNumber && !contact.email) {
	const message =
		"No inquiry channel is configured; product CTAs will stay disabled.";
	if (staging) warn(message);
	else fail(message);
} else {
	pass(
		`Inquiry channels configured: ${[contact.whatsappNumber ? "WhatsApp" : null, contact.email ? "email" : null].filter(Boolean).join(" + ")}`,
	);
}

// --- Database & deployment target ---------------------------------------
const databaseUrl = env.DATABASE_URL?.trim() ?? "";
if (!databaseUrl) {
	const message = "DATABASE_URL is not set (required for PostgreSQL runtime)";
	if (staging) warn(message);
	else fail(message);
} else if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
	fail("DATABASE_URL must be a postgresql:// connection string");
} else {
	try {
		const parsed = new URL(databaseUrl);
		const hasPlaceholderPart =
			parsed.hostname.toLowerCase() === "host" ||
			parsed.username.toLowerCase() === "user" ||
			parsed.password.toLowerCase() === "password" ||
			parsed.pathname.replace(/^\/+/, "").toLowerCase() === "database";
		if (hasPlaceholderPart) {
			fail("DATABASE_URL still contains placeholder values (USER/PASSWORD/HOST/DATABASE)");
		} else if (!parsed.hostname || !parsed.pathname || parsed.pathname === "/") {
			fail("DATABASE_URL must include host and database name");
		} else {
			pass(`DATABASE_URL points at PostgreSQL database (${parsed.hostname}${parsed.pathname})`);
		}
	} catch {
		fail("DATABASE_URL is not a valid URL (special characters in the password must be URL-encoded)");
	}
}

const mediaDir = env.MEDIA_STORAGE_DIR?.trim() ?? "";
if (mediaDir) {
	pass(`MEDIA_STORAGE_DIR is set (${mediaDir})`);
} else {
	warn(
		"MEDIA_STORAGE_DIR is not set; default ./media-library is used. Ensure it is persistent and backed up in cPanel.",
	);
}

const trustProxy = env.TRUST_PROXY?.trim().toLowerCase() ?? "";
if (["1", "true", "yes", "on"].includes(trustProxy)) {
	pass("TRUST_PROXY is enabled (rate limits use X-Forwarded-For behind cPanel)");
} else {
	warn(
		"TRUST_PROXY is not enabled; behind cPanel/LiteSpeed all clients may share one rate-limit bucket. Set TRUST_PROXY=true after verifying the proxy overwrites/appends X-Forwarded-For.",
	);
}

// --- Content fixtures / existing assets ---------------------------------
const seedPath = `${root}seed/seed.json`;
if (!existsSync(seedPath)) {
	warn("seed/seed.json development fixture is missing");
} else {
	const seed = readFileSync(seedPath, "utf8");
	const demoMatches = [...seed.matchAll(/\bDEMO\b/gi)].length;
	if (demoMatches > 0) {
		warn(
			`seed/seed.json contains ${demoMatches} DEMO marker(s) (development fixture; verify production PostgreSQL content is official)`,
		);
	} else {
		pass("seed/seed.json has no DEMO markers");
	}
}

if (existsSync(`${root}public/og-default-demo.png`)) {
	const message =
		"public/og-default-demo.png is still the default social image (DEMO asset); replace it or configure an official seo.defaultOgImage before launch";
	if (staging) warn(message);
	else fail(message);
}

// --- Repository hygiene --------------------------------------------------
function git(args: string[]): string {
	return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

try {
	const tracked = git(["ls-files"]).split("\n");
	const sensitive = tracked.filter(
		(file) =>
			file === ".env" ||
			file.startsWith("data.db") ||
			file.startsWith("uploads/") ||
			file.startsWith("media-library/") ||
			/\.(sqlite|sqlite3|dump)$/i.test(file) ||
			/backup.*\.(sql|tar|gz|zip)$/i.test(file),
	);
	if (sensitive.length > 0) {
		fail(`Sensitive local data is tracked in git: ${sensitive.join(", ")}`);
	} else {
		pass("No database, uploads, media-library, or .env files are tracked in git");
	}

	const history = git(["log", "--all", "--oneline", "--", "data.db*"]);
	if (history) {
		warn(
			"Git history still contains a data.db backup. If this repository is public, purge history and rotate production credentials.",
		);
	}
} catch {
	warn("Could not inspect git tracking state (not a git repository?)");
}

// --- Documentation -------------------------------------------------------
for (const doc of [
	"docs/08-SECURITY.md",
	"docs/09-TESTING.md",
	"docs/10-DEPLOYMENT.md",
	"docs/12-OPEN-DECISIONS.md",
]) {
	if (!existsSync(`${root}${doc}`)) fail(`Missing required document: ${doc}`);
}
if (failures.length === 0) pass("Security, testing, deployment, and open-decisions docs exist");

// --- Output --------------------------------------------------------------
for (const message of passes) console.log(`  ✓ ${message}`);
if (warnings.length > 0) {
	console.log("");
	for (const message of warnings) console.warn(`  ! ${message}`);
}
if (failures.length > 0) {
	console.log("");
	for (const message of failures) console.error(`  ✗ ${message}`);
	console.error(
		`\nLaunch check FAILED (${failures.length} blocker(s), ${warnings.length} warning(s))`,
	);
	process.exitCode = 1;
} else {
	console.log(`\nLaunch check PASSED (${warnings.length} warning(s))`);
}
