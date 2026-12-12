import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPolishPrompt, parsePolishResponse, polishDraft } from "../src/ai.js";

const job = { title: "Web3 writer", description: "Write 4 DeFi articles, deadline 5 days.", budget: 400 };
const profile = { name: "Prasad", skills: ["web3", "defi"], rate: 10 };
const fit = { matchedSkills: ["web3", "defi"] };
const flags = [{ label: "No deposit made", severity: "low" }];

test("prompt carries job facts and the no-invention guardrails", () => {
  const p = buildPolishPrompt(job, profile, fit, flags, "Hi, I am Prasad.");
  assert.match(p, /Never invent experience/);
  assert.match(p, /funded-milestone/);
  assert.match(p, /Web3 writer/);
  assert.match(p, /web3, defi/);
  assert.match(p, /No deposit made \(low\)/);
  assert.match(p, /Hi, I am Prasad\./);
});

test("prompt handles missing fields without crashing", () => {
  const p = buildPolishPrompt({}, {}, {}, [], "");
  assert.match(p, /not given/);
  assert.match(p, /none matched/);
});

test("parser extracts text and rejects malformed responses", () => {
  assert.equal(parsePolishResponse({ candidates: [{ content: { parts: [{ text: "Hello " }, { text: "world" }] } }] }), "Hello world");
  assert.equal(parsePolishResponse({}), "");
  assert.equal(parsePolishResponse(null), "");
  assert.equal(parsePolishResponse({ candidates: [{ content: { parts: "nope" } }] }), "");
});

test("polish returns the model text on a good response", async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: "Polished proposal." }] } }] }),
  });
  const r = await polishDraft({ apiKey: "test-key", prompt: "x", fetchImpl });
  assert.deepEqual(r, { ok: true, reason: "ok", text: "Polished proposal." });
});

test("polish falls back cleanly: no key, network error, HTTP error, empty text", async () => {
  assert.equal((await polishDraft({ apiKey: "", prompt: "x" })).reason, "no-key");
  const boom = async () => { throw new Error("down"); };
  assert.equal((await polishDraft({ apiKey: "k", prompt: "x", fetchImpl: boom })).reason, "network");
  const http = async () => ({ ok: false, status: 401, json: async () => ({}) });
  assert.equal((await polishDraft({ apiKey: "k", prompt: "x", fetchImpl: http })).reason, "http-401");
  const empty = async () => ({ ok: true, json: async () => ({ candidates: [] }) });
  assert.equal((await polishDraft({ apiKey: "k", prompt: "x", fetchImpl: empty })).reason, "empty");
});
