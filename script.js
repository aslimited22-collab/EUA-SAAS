/**
 * SlimPathMD pre-lander
 * Runs a short qualification quiz and, on the final step, redirects
 * to the Medvi intake form preserving affiliate / tracking parameters.
 *
 * Change AFFILIATE_URL below if your affiliate link ever changes.
 * Any query parameters present on the pre-lander URL are forwarded
 * to the affiliate URL, with defaults filled in as a safety net.
 */

const AFFILIATE_URL = "https://glp.medvi.org/intakeform.php";

// Defaults taken from the original affiliate link supplied by the publisher.
// If the pre-lander URL includes the same param, the pre-lander value wins.
const DEFAULT_PARAMS = {
  oid: "5",
  affid: "74",
  sub1: "",
  sub2: "special1",
  sub3: "{{ad.id}}",
  sub4: "",
  sub5: "",
  toclid: "",
  form: "",
  pub: "74",
  uid: "58",
  transaction_id: "",
  tid: "",
  afid: "74",
  page: "dc1"
};

const quizEl = document.getElementById("quiz");
const progressBar = document.getElementById("progressBar");

const state = {
  step: 0,
  answers: {}
};

const steps = [
  {
    id: "goal",
    type: "choice",
    title: "What's your main weight loss goal?",
    sub: "We'll tailor your plan based on your answer.",
    options: [
      { v: "20+",  t: "Lose more than 20 lbs" },
      { v: "10-20", t: "Lose 10 – 20 lbs" },
      { v: "<10",  t: "Lose less than 10 lbs" },
      { v: "maintain", t: "Maintain & feel better" }
    ]
  },
  {
    id: "gender",
    type: "choice",
    title: "Which best describes you?",
    sub: "Your body responds differently to GLP-1s based on biology.",
    options: [
      { v: "female", t: "Female" },
      { v: "male", t: "Male" },
      { v: "other", t: "Prefer not to say" }
    ]
  },
  {
    id: "age",
    type: "choice",
    title: "What's your age range?",
    sub: "You must be 18+ to qualify.",
    options: [
      { v: "18-29", t: "18 – 29" },
      { v: "30-44", t: "30 – 44" },
      { v: "45-59", t: "45 – 59" },
      { v: "60+", t: "60 +" }
    ]
  },
  {
    id: "body",
    type: "body",
    title: "Your height and weight",
    sub: "We use this to estimate your BMI — required for eligibility."
  },
  {
    id: "tried",
    type: "choice",
    title: "Have you tried losing weight before?",
    sub: "There's no wrong answer — we'll meet you where you are.",
    options: [
      { v: "many", t: "Yes, many times" },
      { v: "some", t: "Yes, a few times" },
      { v: "first", t: "This is my first attempt" }
    ]
  },
  {
    id: "ready",
    type: "choice",
    title: "If approved, how soon would you start?",
    sub: "Most approved members start within 3–5 business days.",
    options: [
      { v: "now", t: "As soon as possible" },
      { v: "month", t: "Within a month" },
      { v: "exploring", t: "Just exploring for now" }
    ]
  },
  {
    id: "match",
    type: "match"
  }
];

function setProgress() {
  const pct = Math.min(100, Math.round(((state.step) / (steps.length - 1)) * 100));
  progressBar.style.width = pct + "%";
}

function render() {
  setProgress();
  const s = steps[state.step];
  if (s.type === "choice")    return renderChoice(s);
  if (s.type === "body")      return renderBody(s);
  if (s.type === "match")     return renderMatch();
}

function renderChoice(s) {
  quizEl.innerHTML = `
    <h2 class="q-title">${s.title}</h2>
    <p class="q-sub">${s.sub}</p>
    <div class="options">
      ${s.options.map(o => `
        <button class="opt" data-v="${o.v}">${o.t}</button>
      `).join("")}
    </div>
    <div class="nav">
      ${state.step > 0 ? '<button class="btn btn-ghost" id="backBtn">← Back</button>' : '<span></span>'}
      <span></span>
    </div>
  `;
  quizEl.querySelectorAll(".opt").forEach(btn => {
    btn.addEventListener("click", () => {
      state.answers[s.id] = btn.dataset.v;
      next();
    });
  });
  wireBack();
}

function renderBody(s) {
  const a = state.answers;
  quizEl.innerHTML = `
    <h2 class="q-title">${s.title}</h2>
    <p class="q-sub">${s.sub}</p>
    <div class="row">
      <div class="field">
        <label for="ft">Height (feet)</label>
        <input id="ft" type="number" min="3" max="8" inputmode="numeric" placeholder="5" value="${a.ft ?? ''}" />
      </div>
      <div class="field">
        <label for="in">Height (inches)</label>
        <input id="in" type="number" min="0" max="11" inputmode="numeric" placeholder="7" value="${a.in ?? ''}" />
      </div>
    </div>
    <div class="field" style="margin-top:12px">
      <label for="lbs">Current weight (lbs)</label>
      <input id="lbs" type="number" min="70" max="700" inputmode="numeric" placeholder="180" value="${a.lbs ?? ''}" />
    </div>
    <div class="nav">
      <button class="btn btn-ghost" id="backBtn">← Back</button>
      <button class="btn btn-primary" id="nextBtn">Continue →</button>
    </div>
  `;
  wireBack();
  document.getElementById("nextBtn").addEventListener("click", () => {
    const ft  = parseInt(document.getElementById("ft").value, 10);
    const ine = parseInt(document.getElementById("in").value, 10);
    const lbs = parseInt(document.getElementById("lbs").value, 10);
    if (!ft || isNaN(ine) || !lbs) {
      alert("Please fill in your height and weight to continue.");
      return;
    }
    state.answers.ft = ft;
    state.answers.in = ine;
    state.answers.lbs = lbs;
    const heightIn = ft * 12 + ine;
    const bmi = (lbs / (heightIn * heightIn)) * 703;
    state.answers.bmi = bmi.toFixed(1);
    next();
  });
}

function renderMatch() {
  quizEl.innerHTML = `
    <div class="loading">
      <h2 class="q-title">Finding your match…</h2>
      <p class="q-sub">Reviewing your answers against our qualification criteria.</p>
      <div class="loader"></div>
      <p id="loadingMsg" class="q-sub" style="min-height:24px">Checking eligibility…</p>
    </div>
  `;
  const msgs = [
    "Checking eligibility…",
    "Matching you with a licensed provider…",
    "Reserving your intake slot…"
  ];
  const msgEl = document.getElementById("loadingMsg");
  let i = 0;
  const t = setInterval(() => {
    i++;
    if (i >= msgs.length) {
      clearInterval(t);
      showResult();
      return;
    }
    msgEl.textContent = msgs[i];
  }, 900);
}

function showResult() {
  const bmi = parseFloat(state.answers.bmi || "0");
  const qualifies = bmi >= 25 || state.answers.goal === "20+" || state.answers.goal === "10-20";
  const headline = qualifies
    ? "Good news — you may qualify!"
    : "You may still be a candidate.";
  const body = qualifies
    ? "Based on your answers you likely meet the criteria to speak with a licensed provider. Complete your secure intake to confirm your prescription options."
    : "A licensed provider can still review your case. Finish your secure intake to see your full options.";

  quizEl.innerHTML = `
    <h2 class="q-title" style="color:var(--brand)">${headline}</h2>
    <p class="q-sub">${body}</p>
    <ul class="bullets" style="margin:16px 0 22px">
      <li>Secure medical intake (HIPAA)</li>
      <li>Reviewed by a U.S. licensed provider</li>
      <li>If approved, ships to your door</li>
    </ul>
    <button class="btn btn-primary" id="goBtn" style="width:100%;font-size:18px;padding:18px">Continue to Secure Intake →</button>
    <p class="micro" style="text-align:center;margin-top:10px">Your answers are kept confidential.</p>
  `;
  document.getElementById("goBtn").addEventListener("click", redirectToOffer);

  // Auto-redirect after a short pause for users who don't click.
  setTimeout(redirectToOffer, 6000);
}

function next() {
  state.step = Math.min(state.step + 1, steps.length - 1);
  render();
}
function back() {
  state.step = Math.max(state.step - 1, 0);
  render();
}
function wireBack() {
  const b = document.getElementById("backBtn");
  if (b) b.addEventListener("click", back);
}

function buildAffiliateUrl() {
  const incoming = new URLSearchParams(window.location.search);
  const params = new URLSearchParams();

  // Start with defaults
  Object.entries(DEFAULT_PARAMS).forEach(([k, v]) => params.set(k, v));

  // Override with anything present on the current URL (utm, sub, fbclid, etc.)
  incoming.forEach((v, k) => params.set(k, v));

  // Attach a couple of soft signals from the quiz (useful for your own analytics via sub4/sub5).
  if (!incoming.has("sub4") && state.answers.goal) {
    params.set("sub4", "goal_" + state.answers.goal);
  }
  if (!incoming.has("sub5") && state.answers.bmi) {
    params.set("sub5", "bmi_" + state.answers.bmi);
  }

  return AFFILIATE_URL + "?" + params.toString();
}

function redirectToOffer() {
  const url = buildAffiliateUrl();
  window.location.href = url;
}

// Kick off
render();
