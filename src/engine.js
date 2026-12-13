// Freelancer Proposal Copilot - rule engine.
// Rules decide flags and score. Drafting is template-based so the demo
// never dies if an AI API is down; AI wording help can layer on top later.

const FLAG_RULES = [
  { id: "off-platform", label: "Off-platform redirect", severity: "high",
    pattern: /\b(telegram|whatsapp|signal|skype)\b|@[a-z0-9_]{4,}\b.*\b(message|contact|dm)\b/i,
    why: "Moving off-platform removes payment protection. This is the top scam pattern." },
  { id: "email-redirect", label: "Contact by personal email", severity: "medium",
    pattern: /\b(email|mail)\s+(me|us)\s+(at|on)\b|[a-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook)\./i,
    why: "Legit clients keep first contact on the platform." },
  { id: "free-work", label: "Asks for free work", severity: "high",
    pattern: /\b(free|unpaid)\s+(sample|trial|test|work|article|design)\b|work for (exposure|free)\b/i,
    why: "Free samples before any funded milestone usually mean no payment at all." },
  { id: "personal-data", label: "Asks for personal data", severity: "high",
    pattern: /\b(passport|aadhaar|pan card|bank (account|details)|otp|seed phrase|private key)\b/i,
    why: "No genuine job needs identity documents or wallet secrets up front." },
  { id: "crypto-payment", label: "Payment outside escrow", severity: "high",
    pattern: /\b(pay|payment|salary)\b[^.]{0,40}\b(usdt|crypto|bitcoin|gift card|wire transfer)\b/i,
    why: "Payment outside platform escrow cannot be recovered if the client vanishes." },
  { id: "vague-scope", label: "Vague scope", severity: "medium",
    pattern: /\b(various tasks|general help|as needed|long[- ]term work|many projects)\b/i,
    why: "No clear deliverable means scope creep and disputed payment." },
  { id: "urgency", label: "Pressure / urgency", severity: "low",
    pattern: /\b(urgent|immediately|asap|today only|limited slots)\b/i,
    why: "Artificial urgency pushes you to bid before checking the client." },
];

export function findRedFlags(job = {}) {
  const text = `${job.title || ""}\n${job.description || ""}`;
  const flags = [];
  for (const rule of FLAG_RULES) {
    const match = text.match(rule.pattern);
    if (match) flags.push({ id: rule.id, label: rule.label, severity: rule.severity,
      phrase: match[0], why: rule.why });
  }
  if (job.paymentVerified === false) flags.push({ id: "unverified", label: "Payment not verified",
    severity: "medium", phrase: "client payment method not verified",
    why: "Unverified clients cannot fund a milestone. Do not start work." });
  if (job.depositMade === false && job.paymentVerified === true) flags.push({
    id: "no-deposit", label: "No deposit made", severity: "low", phrase: "no deposit yet",
    why: "Ask for a funded milestone before starting, even from verified clients." });
  return flags;
}

const words = (s) => new Set(String(s || "").toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean));

export function fitScore(job = {}, profile = {}) {
  const jobWords = words(`${job.title || ""} ${job.description || ""}`);
  const skills = [...new Set((profile.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
  const matched = skills.filter((s) => { const t = [...words(s)]; return t.length > 0 && t.every((w) => jobWords.has(w)); });
  const skillsScore = skills.length ? Math.round(50 * matched.length / skills.length) : 0;

  let budgetScore = 10;
  const budget = Math.max(0, Number(job.budget) || 0), rate = Math.max(0, Number(profile.rate) || 0);
  if (budget > 0 && rate > 0) budgetScore = budget >= rate * 5 ? 25 : budget >= rate * 2 ? 18 : budget >= rate ? 10 : 3;

  const desc = String(job.description || "");
  let clarityScore = 0;
  if (desc.length > 300) clarityScore += 10; else if (desc.length > 120) clarityScore += 6;
  if (/\b(deliver|deadline|words|pages|articles|days|weeks)\b/i.test(desc)) clarityScore += 8;
  if (budget > 0) clarityScore += 7;

  const total = Math.min(100, skillsScore + budgetScore + clarityScore);
  return { total, matchedSkills: matched,
    breakdown: [
      { label: "Skills match", score: skillsScore, max: 50,
        detail: matched.length ? `Matched: ${matched.join(", ")}` : "No profile skills found in the post" },
      { label: "Budget fit", score: budgetScore, max: 25,
        detail: budget ? `Budget ${budget} vs your rate ${rate || "not set"}` : "No budget stated" },
      { label: "Scope clarity", score: clarityScore, max: 25,
        detail: desc.length > 300 ? "Detailed description" : "Short description, ask questions first" },
    ] };
}

export function verdict(fit, flags) {
  const high = flags.filter((f) => f.severity === "high").length;
  if (high >= 1) return { call: "Skip", reason: `${high} high-severity red flag${high > 1 ? "s" : ""}. Protect your bids.` };
  if (fit.total >= 60 && flags.length === 0) return { call: "Bid", reason: "Good fit and no red flags found." };
  if (fit.total >= 40) return { call: "Bid with caution", reason: "Workable fit. Clear the flags in your first message and insist on a funded milestone." };
  return { call: "Skip", reason: "Weak fit for your profile. Save the bid for a better match." };
}

export function proposalDraft(job = {}, profile = {}, fit = { matchedSkills: [] }) {
  const name = String(profile.name || "").trim() || "there";
  const title = String(job.title || "").trim() || "your project";
  const opening = fit.matchedSkills.length
    ? `Hi, I am ${name}. Your project "${title}" matches my work in ${fit.matchedSkills.join(", ")}.`
    : `Hi, I am ${name}. I saw your project "${title}" and want to be upfront about fit before quoting.`;
  return [
    opening,
    ``,
    `I would start by confirming the exact deliverable and deadline with you, then share a first draft for your review before final delivery. You get clear updates at each step, and I only start once a milestone is funded on the platform, which protects both of us.`,
    ``,
    `One question before I quote finally: what does success look like for this project in the first week?`,
    ``,
    `Happy to share relevant samples on request.`,
  ].join("\n");
}

export function analyze(job = {}, profile = {}) {
  const flags = findRedFlags(job);
  const fit = fitScore(job, profile);
  const v = verdict(fit, flags);
  // A Skip verdict means save the bid, so drafting a proposal would
  // contradict the advice. Drafts exist only for Bid and Bid with caution.
  const skip = v.call === "Skip";
  return { flags, fit, verdict: v,
    draft: skip ? "" : proposalDraft(job, profile, fit),
    draftNote: skip ? "No proposal draft for a Skip verdict. Skip means save your bid for a better match, so there is nothing to send." : "" };
}

export const SAMPLES = {
  good: { title: "Web3 content writer for DeFi blog, 4 articles a month",
    description: "We need a writer who knows DeFi and smart contracts to deliver 4 articles of 1200 words each month. Each article has a brief, a deadline of 5 days, and one revision round. Payment through platform milestones, first milestone funded before work starts.",
    budget: 400, paymentVerified: true, depositMade: true },
  scam: { title: "Easy typing work, urgent, high pay",
    description: "Message me on Telegram for details. Send a free sample article first and share your bank details for payment in USDT. Urgent, limited slots, start immediately.",
    budget: 2000, paymentVerified: false, depositMade: false },
  poorFit: { title: "Logo and brand identity for a restaurant chain",
    description: "Need a full logo suite, menu design and brand guidelines delivered in 2 weeks.",
    budget: 30, paymentVerified: true, depositMade: false },
};
