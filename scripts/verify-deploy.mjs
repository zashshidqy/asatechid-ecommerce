#!/usr/bin/env node
// Verifikasi deployment cPanel setelah aplikasi Node dijalankan Passenger.
//
// Pemakaian:
//   node scripts/verify-deploy.mjs https://securesystem.id
//   node scripts/verify-deploy.mjs http://127.0.0.1:4399 --skip-dns
//
// Skrip ini TIDAK mengubah apa pun di server. Ia hanya membaca status DNS,
// status HTTP, dan header keamanan, lalu mencetak PASS/FAIL.

import { resolve4, resolveNs } from "node:dns/promises";

const args = process.argv.slice(2);
const skipDns = args.includes("--skip-dns");
const target = args.find((a) => /^https?:\/\//.test(a)) ?? "https://securesystem.id";
const base = target.replace(/\/+$/, "");
const origin = new URL(base);
const host = origin.hostname;

const timeoutMs = 20000;
const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

function isLocal(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".local");
}

async function checkDns() {
  if (skipDns) {
    console.log("[SKIP] DNS — dilewati (--skip-dns)");
    return;
  }
  if (isLocal(host)) {
    console.log("[SKIP] DNS — host lokal");
    return;
  }

  try {
    const [a, ns] = await Promise.all([
      resolve4(host).catch(() => []),
      resolveNs(host).catch(() => []),
    ]);
    record("DNS A record", a.length > 0, a.length ? a.join(", ") : "tidak ada A record (NXDOMAIN?)");
    record("DNS nameserver", ns.length > 0, ns.length ? ns.join(", ") : "tidak ada NS");
    if (a.length === 0) {
      console.log("      -> Domain belum menyajikan zone. Cek status domain di registrar (clientHold?) sebelum lanjut.");
    }
  } catch (error) {
    record("DNS lookup", false, String(error));
  }
}

async function fetchPath(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(base + path, {
      redirect: "manual",
      signal: controller.signal,
      headers: { "user-agent": "asatech-deploy-check/1.0" },
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function checkHttps() {
  try {
    const response = await fetchPath("/");
    record("HTTPS + sertifikat", true, `status ${response.status}`);
    record("Halaman utama (/)", response.status === 200, `status ${response.status}`);

    const headers = response.headers;
    const expected = [
      ["content-security-policy", "CSP"],
      ["x-frame-options", "X-Frame-Options"],
      ["x-content-type-options", "nosniff"],
      ["referrer-policy", "Referrer-Policy"],
      ["permissions-policy", "Permissions-Policy"],
    ];
    for (const [key, label] of expected) {
      record(`Header ${label}`, Boolean(headers.get(key)), headers.get(key)?.slice(0, 60) ?? "tidak ada");
    }
  } catch (error) {
    record("HTTPS + sertifikat", false, String(error));
    console.log("      -> Kalau error sertifikat/handshake, jalankan AutoSSL di cPanel dulu.");
  }
}

async function checkPaths() {
  const cases = [
    { path: "/sitemap.xml", expect: [200], label: "sitemap.xml" },
    { path: "/robots.txt", expect: [200], label: "robots.txt" },
    { path: "/api/health", expect: [200], label: "health PostgreSQL" },
    { path: "/admin", expect: [302, 303, 307, 308], label: "admin (redirect ke login)" },
    { path: "/admin/login", expect: [200], label: "login admin" },
    { path: "/api/admin/products", expect: [401], label: "API admin wajib sesi" },
  ];

  for (const testCase of cases) {
    try {
      const response = await fetchPath(testCase.path);
      record(
        testCase.label,
        testCase.expect.includes(response.status),
        `status ${response.status}${response.headers.get("location") ? ` -> ${response.headers.get("location")}` : ""}`,
      );
    } catch (error) {
      record(testCase.label, false, String(error));
    }
  }
}

console.log(`Memeriksa ${base}\n`);
await checkDns();
await checkHttps();
await checkPaths();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan PASS`);

if (failed.length > 0) {
  console.log("\nYang perlu dibereskan:");
  for (const item of failed) console.log(`  - ${item.name}: ${item.detail}`);
  process.exitCode = 1;
} else {
  console.log("Deployment sehat.");
}
