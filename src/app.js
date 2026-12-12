import { analyze, SAMPLES } from "./engine.js";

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

function run() {
  if (!$("title").value.trim() && !$("description").value.trim()) {
    $("result").hidden = false;
    $("verdict").textContent = "Add a job post first";
    $("verdict").className = "caution";
    $("verdictReason").textContent = "Paste a job title or description, or load a sample.";
    $("fitTotal").textContent = "0";
    $("breakdown").innerHTML = ""; $("flags").innerHTML = "";
    $("draft").value = ""; $("approved").checked = false;
    $("copy").disabled = true; $("copied").textContent = "";
    return;
  }
  const job = { title: $("title").value, description: $("description").value,
    budget: Math.max(0, Number($("budget").value) || 0),
    paymentVerified: $("paymentVerified").checked, depositMade: $("depositMade").checked };
  const profile = { name: $("name").value,
    skills: $("skills").value.split(","), rate: Math.max(0, Number($("rate").value) || 0) };
  const r = analyze(job, profile);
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
  $("approved").checked = false;
  $("copy").disabled = true;
  $("copied").textContent = "";
}

document.querySelectorAll("[data-sample]").forEach((b) =>
  b.addEventListener("click", () => loadSample(b.dataset.sample)));
$("analyze").addEventListener("click", run);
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
