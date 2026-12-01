import argon2 from "argon2";
import dotenv from "dotenv";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { ensureAuthSchema, passwordPolicyError } from "../src/auth.js";
import { getPool, sql } from "../src/config/db.js";

dotenv.config({ path: "backend/.env" });
dotenv.config({ path: "../backend/.env" });

const [nameArg, emailArg] = process.argv.slice(2);
const rl = createInterface({ input: stdin, output: stdout });
const ask = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

async function readSecret(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal so the password can be entered without echo.");
  }
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (key) => {
      if (key === "\u0003") { cleanup(); reject(new Error("Cancelled.")); return; }
      if (key === "\r" || key === "\n") { cleanup(); resolve(value); return; }
      if (key === "\u007f" || key === "\b") value = value.slice(0, -1);
      else if (key >= " ") value += key;
    };
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");
    };
    stdin.on("data", onData);
  });
}

try {
  const name = (nameArg || await ask("Administrator name: ")).trim();
  const email = (emailArg || await ask("Administrator email: ")).trim().toLowerCase();
  const password = await readSecret("Initial password (input hidden): ");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("A name and valid email address are required.");
  const policyError = passwordPolicyError(password);
  if (policyError) throw new Error(policyError);

  await ensureAuthSchema();
  const pool = await getPool();
  const exists = await pool.request().input("Email", sql.NVarChar(320), email)
    .query("SELECT UserId FROM dbo.AppUsers WHERE Email=@Email");
  if (exists.recordset.length) throw new Error("An account already exists for that email. Use Settings to manage existing accounts.");
  const hash = await argon2.hash(password, { type: argon2.argon2id });
  await pool.request().input("Name", sql.NVarChar(200), name).input("Email", sql.NVarChar(320), email)
    .input("Hash", sql.NVarChar(255), hash).input("Role", sql.NVarChar(50), "Super Admin")
    .query("INSERT dbo.AppUsers(FullName,Email,PasswordHash,RoleName,PasswordChangedAt) VALUES(@Name,@Email,@Hash,@Role,SYSUTCDATETIME())");
  console.log(`Created initial Super Admin account for ${email}. The password was stored as an Argon2id hash.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
