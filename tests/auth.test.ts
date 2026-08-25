import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, passwordStrengthError } from "../src/lib/domain/password.ts";
import { createSessionToken, verifySessionToken } from "../src/lib/domain/session.ts";

const SECRET = "test-secret-value-that-is-long-enough-for-hmac";

/* ------------------------------------------------------------- passwords -- */

test("a correct password verifies against its hash", async () => {
  const hash = await hashPassword("Correct-Horse-9");
  assert.equal(await verifyPassword("Correct-Horse-9", hash), true);
});

test("a wrong password is rejected", async () => {
  const hash = await hashPassword("Correct-Horse-9");
  assert.equal(await verifyPassword("correct-horse-9", hash), false);
  assert.equal(await verifyPassword("", hash), false);
});

test("the plaintext password never appears in the stored hash", async () => {
  const hash = await hashPassword("SuperSecret-2026");
  assert.ok(!hash.includes("SuperSecret"));
  assert.ok(hash.startsWith("scrypt$"));
});

test("the same password hashes differently each time (unique salt)", async () => {
  const a = await hashPassword("Repeat-Me-123");
  const b = await hashPassword("Repeat-Me-123");
  assert.notEqual(a, b);
  assert.equal(await verifyPassword("Repeat-Me-123", a), true);
  assert.equal(await verifyPassword("Repeat-Me-123", b), true);
});

test("malformed stored hashes are rejected rather than throwing", async () => {
  for (const bad of ["", "not-a-hash", "scrypt$1$2$3", "bcrypt$1$8$1$YQ==$YQ==", "scrypt$x$8$1$YQ==$YQ=="]) {
    assert.equal(await verifyPassword("anything", bad), false);
  }
});

test("weak passwords are rejected at creation time", () => {
  assert.match(passwordStrengthError("short1A")!, /at least 10/);
  assert.match(passwordStrengthError("alllowercase1")!, /uppercase/);
  assert.match(passwordStrengthError("ALLUPPERCASE1")!, /lowercase/);
  assert.match(passwordStrengthError("NoDigitsHere")!, /number/);
  assert.equal(passwordStrengthError("Str0ngEnough!"), null);
});

/* -------------------------------------------------------------- sessions -- */

test("a signed session round-trips with its claims intact", () => {
  const token = createSessionToken({ sub: 7, email: "a@b.com", role: "superadmin" }, SECRET);
  const payload = verifySessionToken(token, SECRET);
  assert.equal(payload?.sub, 7);
  assert.equal(payload?.email, "a@b.com");
  assert.equal(payload?.role, "superadmin");
});

test("unauthorized access is blocked: no token means no session", () => {
  assert.equal(verifySessionToken(undefined, SECRET), null);
  assert.equal(verifySessionToken(null, SECRET), null);
  assert.equal(verifySessionToken("", SECRET), null);
  assert.equal(verifySessionToken("garbage", SECRET), null);
  assert.equal(verifySessionToken("a.b.c", SECRET), null);
});

test("a token signed with a different secret is rejected", () => {
  const token = createSessionToken({ sub: 1, email: "a@b.com", role: "admin" }, "other-secret");
  assert.equal(verifySessionToken(token, SECRET), null);
});

test("tampering with the payload invalidates the signature", () => {
  const token = createSessionToken({ sub: 1, email: "a@b.com", role: "admin" }, SECRET);
  const [body, signature] = token.split(".");

  // Forge a superadmin payload but keep the original signature.
  const forged = Buffer.from(
    JSON.stringify({
      sub: 1,
      email: "a@b.com",
      role: "superadmin",
      iat: 0,
      exp: 9999999999,
    }),
  )
    .toString("base64url");

  assert.equal(verifySessionToken(`${forged}.${signature}`, SECRET), null);
  // The untampered token still works, proving the test targets the forgery.
  assert.ok(verifySessionToken(`${body}.${signature}`, SECRET));
});

test("an expired session is rejected", () => {
  const now = 1_000_000;
  const token = createSessionToken({ sub: 1, email: "a@b.com", role: "admin" }, SECRET, 60, now);
  assert.ok(verifySessionToken(token, SECRET, now + 59));
  assert.equal(verifySessionToken(token, SECRET, now + 61), null);
});

test("a session with an unknown role is rejected", () => {
  const token = createSessionToken(
    { sub: 1, email: "a@b.com", role: "participant" as "admin" },
    SECRET,
  );
  assert.equal(verifySessionToken(token, SECRET), null);
});

test("verification fails closed when the server secret is missing", () => {
  const token = createSessionToken({ sub: 1, email: "a@b.com", role: "admin" }, SECRET);
  assert.equal(verifySessionToken(token, ""), null);
});
