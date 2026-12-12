// Optional AI polish layer for Freelancer Proposal Copilot.
//
// The rule engine decides flags, score and verdict. This layer only
// rewords the proposal draft, and only when the user pastes their own
// free Gemini API key. The key is used for one browser request and is
// never stored. Any failure (no key, network error, bad response)
// keeps the template draft, so the tool works with AI fully down.

export const GEMINI_MODEL = "gemini-2.0-flash";
export const GEMINI_ENDPOINT =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export function buildPolishPrompt(job = {}, profile = {}, fit = {}, flags = [], draft = "") {
  const matched = (fit.matchedSkills || []).join(", ") || "none matched";
  const flagText = flags.length
    ? flags.map((f) => `${f.label} (${f.severity})`).join("; ")
    : "none";
  return [
    "Rewrite the freelance proposal draft below so it reads like an experienced human professional wrote it.",
    "",
    "Rules you must follow:",
    "- Use only the facts given here. Never invent experience, clients, results, metrics or samples.",
    "- Keep the funded-milestone protection line. Work starts only after a milestone is funded on the platform.",
    "- Keep one short question asking what success looks like in the first week.",
    "- Plain, confident, active voice. Short sentences. No hype, no buzzwords, no em dashes.",
    "- Maximum 180 words. Output the proposal text only, no preamble and no sign-off name.",
    "",
    `Job title: ${String(job.title || "not given")}`,
    `Job description: ${String(job.description || "not given")}`,
    `Budget: ${Number(job.budget) > 0 ? job.budget : "not stated"}`,
    `Freelancer name: ${String(profile.name || "not given")}`,
    `Matched skills from the freelancer profile: ${matched}`,
    `Red flags the rule engine found: ${flagText}`,
    "",
    "Draft to rewrite:",
    String(draft || ""),
  ].join("\n");
}

export function parsePolishResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((p) => String(p?.text || "")).join("").trim();
}

export async function polishDraft({ apiKey, prompt, fetchImpl = fetch } = {}) {
  const key = String(apiKey || "").trim();
  if (!key) return { ok: false, reason: "no-key", text: "" };
  let res;
  try {
    res = await fetchImpl(GEMINI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: String(prompt || "") }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
      }),
    });
  } catch {
    return { ok: false, reason: "network", text: "" };
  }
  if (!res || !res.ok) return { ok: false, reason: `http-${res?.status || "error"}`, text: "" };
  let data;
  try {
    data = await res.json();
  } catch {
    return { ok: false, reason: "bad-json", text: "" };
  }
  const text = parsePolishResponse(data);
  if (!text) return { ok: false, reason: "empty", text: "" };
  return { ok: true, reason: "ok", text };
}
