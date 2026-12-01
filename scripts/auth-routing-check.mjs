import assert from "node:assert/strict";
import process from "node:process";
import { chromium } from "playwright";

const base = process.env.UI_BASE_URL || "http://127.0.0.1:5173";
const browser = await chromium.launch({ channel: process.env.UI_BROWSER || "msedge", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15_000);
  page.setDefaultNavigationTimeout(20_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 401, json: { ok: false, code: "AUTH_REQUIRED" } }));
  await page.goto(`${base}/inventory/purchase-order`, { waitUntil: "domcontentloaded" });
  console.log("Checking protected direct route");
  await page.waitForURL(`${base}/login`);
  await page.locator('input[type="password"]').waitFor();
  assert.equal(new URL(page.url()).pathname, "/login");
  await page.getByLabel("Username / Email").waitFor();
  await page.getByRole("button", { name: /sign in/i }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS: protected route redirects to usable login form without frontend exceptions");
} finally {
  await browser.close();
}
