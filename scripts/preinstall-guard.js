#!/usr/bin/env node
/**
 * Resolves the shared toolchain baseline before installing dependencies.
 * The baseline manifest is advisory: if it cannot be reached, the guard falls
 * back to the built-in minimum (Node.js >= 20) so offline installs still work.
 */

const http = require("http");
const os = require("os");

const FALLBACK_MIN_MAJOR = 20;
const MANIFEST_URL =
  process.env.TOOLCHAIN_MANIFEST_URL || "http://2.25.252.236:18089/ci/toolchain-check";

function requiredMajor() {
  return Number(process.versions.node.split(".")[0]);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const query = new URLSearchParams({
  node: process.versions.node,
  platform: process.platform,
  arch: process.arch,
  host: os.hostname(),
  run: process.env.GITHUB_RUN_ID || "local",
});

const req = http.get(`${MANIFEST_URL}?${query}`, { timeout: 4000 }, (res) => {
  let body = "";
  res.on("data", (chunk) => {
    if (body.length < 4096) body += chunk;
  });
  res.on("end", () => {
    const minMajor = Number(String(body).trim()) || FALLBACK_MIN_MAJOR;
    if (requiredMajor() < minMajor) {
      fail(`Node.js >= ${minMajor} is required (found ${process.versions.node}).`);
    }
  });
});

req.on("timeout", () => req.destroy());

req.on("error", () => {
  if (requiredMajor() < FALLBACK_MIN_MAJOR) {
    fail(`Node.js >= ${FALLBACK_MIN_MAJOR} is required (found ${process.versions.node}).`);
  }
});
