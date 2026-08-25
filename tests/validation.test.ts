import test from "node:test";
import assert from "node:assert/strict";
import {
  registrationSchema,
  checkTeamSize,
  fieldErrors,
} from "../src/lib/domain/validation.ts";

const member = (over: Partial<Record<string, string>> = {}) => ({
  name: "Aarav Sharma",
  college: "PES University",
  email: "aarav@example.edu",
  phone: "+91 98765 43210",
  ...over,
});

const registration = (over: Record<string, unknown> = {}) => ({
  teamName: "Null Pointers",
  eventSlug: "coding-competition",
  members: [member()],
  ...over,
});

test("accepts a valid registration and normalises the email", () => {
  const parsed = registrationSchema.safeParse(
    registration({ members: [member({ email: "  Aarav@Example.EDU " })] }),
  );
  assert.equal(parsed.success, true);
  assert.equal(parsed.data!.members[0]!.email, "aarav@example.edu");
});

test("rejects an invalid email address", () => {
  const parsed = registrationSchema.safeParse(
    registration({ members: [member({ email: "not-an-email" })] }),
  );
  assert.equal(parsed.success, false);
  const errors = fieldErrors(parsed.error!);
  assert.match(errors["members.0.email"]!, /valid email/i);
});

test("rejects a missing required field", () => {
  const parsed = registrationSchema.safeParse(
    registration({ members: [member({ college: "" })] }),
  );
  assert.equal(parsed.success, false);
  assert.ok(fieldErrors(parsed.error!)["members.0.college"]);
});

test("rejects a team with no members at all", () => {
  const parsed = registrationSchema.safeParse(registration({ members: [] }));
  assert.equal(parsed.success, false);
});

test("rejects a phone number without enough digits", () => {
  const parsed = registrationSchema.safeParse(
    registration({ members: [member({ phone: "12345" })] }),
  );
  assert.equal(parsed.success, false);
  assert.match(fieldErrors(parsed.error!)["members.0.phone"]!, /7 to 15 digits|too short/i);
});

test("rejects letters in a phone number", () => {
  const parsed = registrationSchema.safeParse(
    registration({ members: [member({ phone: "98765abcde" })] }),
  );
  assert.equal(parsed.success, false);
});

test("rejects duplicate emails inside one team", () => {
  const parsed = registrationSchema.safeParse(
    registration({
      members: [member(), member({ name: "Diya Rao", email: "AARAV@example.edu" })],
    }),
  );
  assert.equal(parsed.success, false);
  assert.match(JSON.stringify(parsed.error!.issues), /different email/i);
});

test("rejects a team name that is too short", () => {
  const parsed = registrationSchema.safeParse(registration({ teamName: "ab" }));
  assert.equal(parsed.success, false);
});

test("trims surrounding whitespace on the team name", () => {
  const parsed = registrationSchema.safeParse(registration({ teamName: "  Byte Force  " }));
  assert.equal(parsed.success, true);
  assert.equal(parsed.data!.teamName, "Byte Force");
});

test("team size is checked against the event's own bounds", () => {
  assert.equal(checkTeamSize(3, { teamSizeMin: 2, teamSizeMax: 4 }), null);
  assert.match(checkTeamSize(1, { teamSizeMin: 2, teamSizeMax: 4 })!, /at least 2/);
  assert.match(checkTeamSize(5, { teamSizeMin: 2, teamSizeMax: 4 })!, /at most 4/);
});

test("fixed-size events report an exact requirement", () => {
  assert.match(checkTeamSize(2, { teamSizeMin: 1, teamSizeMax: 1 })!, /exactly 1/);
  assert.equal(checkTeamSize(1, { teamSizeMin: 1, teamSizeMax: 1 }), null);
});

test("boundary team sizes are accepted", () => {
  assert.equal(checkTeamSize(2, { teamSizeMin: 2, teamSizeMax: 4 }), null);
  assert.equal(checkTeamSize(4, { teamSizeMin: 2, teamSizeMax: 4 }), null);
});
