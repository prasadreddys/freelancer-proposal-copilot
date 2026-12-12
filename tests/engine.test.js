import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, SAMPLES } from "../src/engine.js";

const profile = { name: "Prasad", skills: ["web3", "content writing", "defi", "smart contracts", "research"], rate: 10 };

test("good job: no high flags, verdict Bid or caution, draft mentions matched skills", () => {
  const r = analyze(SAMPLES.good, profile);
  assert.equal(r.flags.filter((f) => f.severity === "high").length, 0);
  assert.ok(["Bid", "Bid with caution"].includes(r.verdict.call));
  assert.match(r.draft, /Prasad/);
  assert.ok(r.fit.total >= 40, `fit ${r.fit.total}`);
});

test("scam job: telegram, free work, personal data flags, verdict Skip", () => {
  const r = analyze(SAMPLES.scam, profile);
  const ids = r.flags.map((f) => f.id);
  assert.ok(ids.includes("off-platform"), ids.join(","));
  assert.ok(ids.includes("free-work"), ids.join(","));
  assert.ok(ids.includes("personal-data"), ids.join(","));
  assert.equal(r.verdict.call, "Skip");
  for (const f of r.flags) assert.ok(f.phrase.length > 0);
});

test("poor fit job scores below the good job", () => {
  assert.ok(analyze(SAMPLES.poorFit, profile).fit.total < analyze(SAMPLES.good, profile).fit.total);
});

test("unverified payment is flagged even with clean text", () => {
  const r = analyze({ title: "Writer needed", description: "Write 2 articles, deadline 3 days.",
    budget: 100, paymentVerified: false, depositMade: false }, profile);
  assert.ok(r.flags.some((f) => f.id === "unverified"));
});
