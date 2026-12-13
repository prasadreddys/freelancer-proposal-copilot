import { analyze, SAMPLES } from "./engine.js";
import { buildPolishPrompt, polishDraft } from "./ai.js";

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function loadSample(key) {
  const s = SAMPLES[key];
  $("title").value = s.title;
  $("description").value = s.description;
  $("budget").value = s.budget;
  $("paymentVerified").checked = s.paymentVerified;
  $("depositMade").checked = s.depositMade;
  run();
}

let lastAnalysis = null;

function run() {
  if (!$("title").value.trim() && !$("description").value.trim()) {
    $("result").hidden = false;
    $("verdict").textContent = "Add a job post first";
    $("verdict").className = "caution";
    $("verdictReason").textContent = "Paste a job title or description, or load a sample.";
    $("fitTotal").textContent = "0";
    $("breakdown").innerHTML = ""; $("flags").innerHTML = "";
    $("draft").value = ""; $("draft").placeholder = "";
    $("approved").checked = false; $("approved").disabled = false; $("polish").disabled = false;
    $("copy").disabled = true; $("copied").textContent = "";
    lastAnalysis = null; $("promptPreview").textContent = ""; $("polishStatus").textContent = "";
    return;
  }
  const job = { title: $("title").value, description: $("description").value,
    budget: Math.max(0, Number($("budget").value) || 0),
    paymentVerified: $("paymentVerified").checked, depositMade: $("depositMade").checked };
  const profile = { name: $("name").value,
    skills: $("skills").value.split(","), rate: Math.max(0, Number($("rate").value) || 0) };
  const r = analyze(job, profile);
  const skip = r.verdict.call === "Skip";
  lastAnalysis = { job, profile, fit: r.fit, flags: r.flags, verdict: r.verdict };
  $("promptPreview").textContent = skip
    ? "No AI prompt on a Skip verdict: there is no draft to polish."
    : buildPolishPrompt(job, profile, r.fit, r.flags, r.draft);
  $("polishStatus").textContent = skip ? r.draftNote : "";
  $("result").hidden = false;
  $("verdict").textContent = r.verdict.call;
  $("verdict").className = r.verdict.call === "Skip" ? "skip" : r.verdict.call === "Bid" ? "bid" : "caution";
  $("verdictReason").textContent = r.verdict.reason;
  $("fitTotal").textContent = r.fit.total;
  $("breakdown").innerHTML = r.fit.breakdown.map((b) =>
    `<li><strong>${esc(b.label)}: ${b.score}/${b.max}</strong> - ${esc(b.detail)}</li>`).join("");
  $("flags").innerHTML = r.flags.length ? r.flags.map((f) =>
    `<li class="flag ${esc(f.severity)}"><strong>${esc(f.label)}</strong> (${esc(f.severity)}) - triggered by "${esc(f.phrase)}". ${esc(f.why)}</li>`).join("")
    : "<li>No red flags found. Still insist on a funded milestone.</li>";
  $("draft").value = r.draft;
  $("draft").placeholder = skip ? r.draftNote : "";
  $("approved").checked = false;
  $("approved").disabled = skip;
  $("polish").disabled = skip;
  $("copy").disabled = true;
  $("copied").textContent = skip ? "Skip verdict: no draft to copy. Save your bid." : "";
}

document.querySelectorAll("[data-sample]").forEach((b) =>
  b.addEventListener("click", () => loadSample(b.dataset.sample)));
$("analyze").addEventListener("click", run);
$("polish").addEventListener("click", async () => {
  if (!lastAnalysis) { $("polishStatus").textContent = "Analyze a job first."; return; }
  if (lastAnalysis.verdict && lastAnalysis.verdict.call === "Skip") {
    $("polishStatus").textContent = "No draft to polish on a Skip verdict."; return;
  }
  const prompt = buildPolishPrompt(lastAnalysis.job, lastAnalysis.profile,
    lastAnalysis.fit, lastAnalysis.flags, $("draft").value);
  $("promptPreview").textContent = prompt;
  $("polish").disabled = true;
  $("polishStatus").textContent = "Polishing...";
  const r = await polishDraft({ apiKey: $("geminiKey").value, prompt });
  $("polish").disabled = false;
  if (r.ok) {
    $("draft").value = r.text;
    // AI output must pass the human gate again: reset approval.
    $("approved").checked = false;
    $("copy").disabled = true;
    $("polishStatus").textContent = "AI polish applied. Review and edit it, then tick the approval box.";
  } else {
    $("polishStatus").textContent = r.reason === "no-key"
      ? "Add your free Gemini key to polish. The template draft above already works without it."
      : `AI polish unavailable (${r.reason}). Template draft kept, nothing lost.`;
  }
});
$("approved").addEventListener("change", (e) => { $("copy").disabled = !e.target.checked; });
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("draft").value);
    $("copied").textContent = "Copied. Paste it into the job yourself.";
  } catch {
    $("draft").select();
    $("copied").textContent = "Copy blocked by the browser. The draft is selected, press Ctrl+C.";
  }
});
// Editing inputs after analysis makes the result stale: require re-review.
for (const id of ["name", "skills", "rate", "title", "description", "budget", "paymentVerified", "depositMade"]) {
  $(id).addEventListener("input", () => {
    if (!$("result").hidden) $("copied").textContent = "Inputs changed. Click Analyze job again before copying.";
    $("approved").checked = false;
    $("copy").disabled = true;
  });
}
loadSample("good");
