import { analyze, SAMPLES } from "./engine.js";

const $ = (id) => document.getElementById(id);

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
  const job = { title: $("title").value, description: $("description").value,
    budget: Number($("budget").value) || 0,
    paymentVerified: $("paymentVerified").checked, depositMade: $("depositMade").checked };
  const profile = { name: $("name").value,
    skills: $("skills").value.split(","), rate: Number($("rate").value) || 0 };
  const r = analyze(job, profile);
  $("result").hidden = false;
  $("verdict").textContent = r.verdict.call;
  $("verdict").className = r.verdict.call === "Skip" ? "skip" : r.verdict.call === "Bid" ? "bid" : "caution";
  $("verdictReason").textContent = r.verdict.reason;
  $("fitTotal").textContent = r.fit.total;
  $("breakdown").innerHTML = r.fit.breakdown.map((b) =>
    `<li><strong>${b.label}: ${b.score}/${b.max}</strong> - ${b.detail}</li>`).join("");
  $("flags").innerHTML = r.flags.length ? r.flags.map((f) =>
    `<li class="flag ${f.severity}"><strong>${f.label}</strong> (${f.severity}) - triggered by "${f.phrase}". ${f.why}</li>`).join("")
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
  await navigator.clipboard.writeText($("draft").value);
  $("copied").textContent = "Copied. Paste it into the job yourself.";
});
loadSample("good");
