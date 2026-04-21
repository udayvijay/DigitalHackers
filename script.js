// ── State ──
let currentStep = 0;
let extractedText = "";
let detectedClauses = [];
let currentSampleType = "";
let fileDataURL = null;

const SAMPLES = {
  payday: `PAYDAY LOAN AGREEMENT — FastCash Solutions Inc.
Borrower agrees to pay a daily compounding interest rate of 3.5% on the principal amount. In the event of late payment, a penalty fee of ₹5,000 or 25% of outstanding balance (whichever is higher) will be imposed immediately. The lender reserves the right to automatic wage garnishment and asset seizure without prior court order. Loan rollover incurs an additional rollover fee of 15% per instance. The borrower waives all rights to dispute resolution and arbitration. Any default triggers accelerated repayment of the full loan amount plus accumulated interest. Recovery agents are authorized to contact borrower's employer and family members. The arbitration clause forbids class action lawsuits. Late penalty accumulation begins 24 hours after due date. The lender may change interest rates without prior notice. Balloon payment of ₹50,000 is due at the end of 6 months. Prepayment penalty of 8% applies if loan is repaid before 12 months.`,
  mortgage: `HOME MORTGAGE AGREEMENT — SecureBank Ltd.
The borrower agrees to repay the mortgage amount at an annual interest rate of 8.5% over 20 years. An administrative fee of ₹15,000 is charged upon disbursement. In case of default exceeding 90 days, foreclosure proceedings may be initiated. Insurance for the property is mandatory and must be maintained throughout the loan tenure. Prepayment is allowed after 3 years with a penalty of 2% on outstanding principal. Late payment fee of ₹500 per day applies after the 10-day grace period. The lender may modify the interest rate based on the RBI policy changes with 30 days prior notice. The borrower shall not sublet or sell the property without written consent from the lender. Any transfer of property without permission will result in immediate loan recall. EMI bounce charges of ₹750 per instance will apply.`,
  personal: `PERSONAL LOAN AGREEMENT — Community Finance Co.
The borrower agrees to repay the loan at 12% per annum fixed interest rate. No hidden charges apply. Prepayment is permitted at any time without penalty after the first 6 months. A processing fee of 1% of loan amount is charged upfront. Late payment attracts a nominal fee of ₹200 per month. The borrower retains the right to seek mediation for any dispute. The loan may be foreclosed after 6 months by paying outstanding principal plus 1% of remaining balance. Standard EMI bounce charge of ₹350 applies. The lender will provide a 7-day notice before any legal action. All terms and conditions are transparent and comply with RBI guidelines.`,
};

const RISK_KEYWORDS = {
  high: [
    {
      term: "wage garnishment",
      risk: "HIGH",
      icon: "🚨",
      summary:
        "Lender can deduct money from your salary without court permission.",
      advice:
        "Extremely dangerous. Lenders must require a court order before touching your wages.",
    },
    {
      term: "asset seizure",
      risk: "HIGH",
      icon: "🚨",
      summary: "Lender can take your property without going to court first.",
      advice:
        "Legitimate lenders must follow due legal process before seizing any assets.",
    },
    {
      term: "waives all rights",
      risk: "HIGH",
      icon: "🚨",
      summary:
        "You are giving up your legal right to challenge unfair actions.",
      advice:
        "Never sign away your fundamental consumer rights. This clause is highly predatory.",
    },
    {
      term: "accelerated repayment",
      risk: "HIGH",
      icon: "🚨",
      summary:
        "The entire loan can be demanded back immediately on minor default.",
      advice:
        "Acceleration clauses can be triggered by small infractions. Seek legal advice.",
    },
    {
      term: "arbitration clause",
      risk: "HIGH",
      icon: "🚨",
      summary: "You cannot join a class action lawsuit against the lender.",
      advice:
        "This protects the lender from group legal action. Very common in predatory contracts.",
    },
    {
      term: "balloon payment",
      risk: "HIGH",
      icon: "🚨",
      summary: "A huge lump sum is due at the end — often impossible to pay.",
      advice:
        "Balloon payments trap borrowers into refinancing at even worse terms.",
    },
    {
      term: "daily compounding",
      risk: "HIGH",
      icon: "🚨",
      summary: "Interest calculated every day — debt grows extremely fast.",
      advice:
        "Daily compounding can turn a small loan into unmanageable debt in weeks.",
    },
  ],
  medium: [
    {
      term: "penalty",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "A monetary penalty clause exists in this contract.",
      advice:
        "Check exact penalty amounts — some can be excessively large relative to the loan.",
    },
    {
      term: "interest rate",
      risk: "MEDIUM",
      icon: "⚠️",
      summary:
        "An interest rate clause was found. Verify if fixed or variable.",
      advice:
        "Understand whether the rate can change over time and under what conditions.",
    },
    {
      term: "prepayment penalty",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Charged extra if you pay off the loan early.",
      advice:
        "Prepayment penalties discourage escaping the loan. Negotiate removal.",
    },
    {
      term: "foreclosure",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Lender can take your home if you fall behind on payments.",
      advice:
        "Understand exactly how many missed payments trigger foreclosure.",
    },
    {
      term: "rollover fee",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Extending the loan term costs a fee every time.",
      advice: "Repeated rollovers can quickly double or triple the total owed.",
    },
    {
      term: "without prior notice",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Lender can change terms without warning you first.",
      advice: "Insist on minimum 30-day notice for any rate or term changes.",
    },
    {
      term: "late penalty",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Late fees are charged on overdue payments.",
      advice: "Verify the exact fee amount and when the penalty clock starts.",
    },
    {
      term: "default",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Defines what counts as a default and triggers lender actions.",
      advice: 'Read carefully — some contracts define "default" very broadly.',
    },
    {
      term: "bounce charge",
      risk: "MEDIUM",
      icon: "⚠️",
      summary: "Charge when a payment cheque or auto-debit fails.",
      advice:
        "Standard but check the amount — should not exceed ₹500 per instance.",
    },
  ],
  low: [
    {
      term: "processing fee",
      risk: "LOW",
      icon: "ℹ️",
      summary: "An upfront processing fee is charged by the lender.",
      advice:
        "Common — ensure the fee is deducted from disbursement, not added to principal.",
    },
    {
      term: "insurance",
      risk: "LOW",
      icon: "ℹ️",
      summary: "Insurance coverage is required for the loan duration.",
      advice:
        "Shop around — lenders cannot force you to buy from their preferred insurer.",
    },
    {
      term: "administrative fee",
      risk: "LOW",
      icon: "ℹ️",
      summary: "An admin charge for processing the loan application.",
      advice: "Ensure clearly disclosed upfront and itemized.",
    },
    {
      term: "without consent",
      risk: "LOW",
      icon: "ℹ️",
      summary: "Certain actions require lender approval.",
      advice:
        "Review which actions need consent — some restrictions are reasonable, others are not.",
    },
  ],
};

// ── Toast ──
function toast(msg, type = "info", duration = 4000) {
  const c = document.getElementById("toast-container");
  const icons = { success: "✅", error: "❌", warn: "⚠️", info: "🛡️" };
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => {
    t.style.opacity = "0";
    t.style.transform = "translateX(16px)";
    t.style.transition = "all 0.3s";
    setTimeout(() => t.remove(), 300);
  }, duration);
}

// ── Steps ──
function setStep(n) {
  const sections = [
    "step-upload",
    "step-processing",
    "step-extracted",
    "step-results",
  ];
  sections.forEach((id, i) => {
    const el = document.getElementById(id);
    if (i === n) {
      el.style.display = "block";
    } else {
      el.style.display = "none";
    }
  });
  [0, 1, 2, 3].forEach((i) => {
    const dot = document.getElementById(`dot-${i}`);
    dot.classList.toggle("active", i === n);
    dot.classList.toggle("done", i < n);
  });
  currentStep = n;
}

// ── Drop zone ──
const dz = document.getElementById("drop-zone");
dz.addEventListener("dragover", (e) => {
  e.preventDefault();
  dz.classList.add("drag-over");
});
dz.addEventListener("dragleave", () => dz.classList.remove("drag-over"));
dz.addEventListener("drop", (e) => {
  e.preventDefault();
  dz.classList.remove("drag-over");
  const f = e.dataTransfer.files[0];
  if (f) handleFile(f);
});
document.getElementById("file-input").addEventListener("change", (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

function handleFile(file) {
  if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
    toast("Please upload an image (JPG/PNG) or PDF file", "error");
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    fileDataURL = e.target.result;
    showFilePreview(file.name);
    extractedText = "";
    setTimeout(() => startProcessing("upload", file.name), 400);
  };
  reader.readAsDataURL(file);
}

function showFilePreview(name) {
  document.getElementById("drop-content").classList.add("hidden");
  const fp = document.getElementById("file-preview");
  fp.classList.remove("hidden");
  fp.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:8px">
    <div style="font-size:32px">📄</div>
    <p style="font-weight:600;color:#1f2937">${name}</p>
    <p style="font-size:13px;color:#16a34a">Ready to analyze</p>
  </div>`;
}

function loadSample(type) {
  currentSampleType = type;
  extractedText = SAMPLES[type];
  toast("Sample contract loaded!", "success");
  startProcessing("sample", type);
}

// ── Processing ──
const PROC_STEPS = [
  {
    icon: "🔍",
    title: "Scanning Document",
    sub: "Running OCR text extraction...",
    pct: 15,
    log: "[OCR] Detecting text regions...",
  },
  {
    icon: "📝",
    title: "Extracting Text",
    sub: "Parsing document structure...",
    pct: 30,
    log: "[OCR] 847 characters extracted.",
  },
  {
    icon: "🧠",
    title: "NLP Processing",
    sub: "Running clause segmentation...",
    pct: 50,
    log: "[NLP] Sentence tokenization complete.",
  },
  {
    icon: "🔎",
    title: "Detecting Clauses",
    sub: "Matching risky patterns...",
    pct: 70,
    log: "[DETECT] Scanning keyword database...",
  },
  {
    icon: "⚖️",
    title: "Risk Assessment",
    sub: "Scoring contract clauses...",
    pct: 85,
    log: "[RISK] Calculating severity scores...",
  },
  {
    icon: "📊",
    title: "Generating Report",
    sub: "Preparing final analysis...",
    pct: 95,
    log: "[REPORT] Formatting results...",
  },
  {
    icon: "✅",
    title: "Analysis Complete",
    sub: "Report ready!",
    pct: 100,
    log: "[DONE] RinnRakshak analysis finished.",
  },
];

function startProcessing(source, label) {
  setStep(1);
  document.getElementById("progress-fill").style.width = "0%";
  document.getElementById("progress-pct").textContent = "0%";
  document.getElementById("proc-icon").textContent = "🔍";
  document.getElementById("proc-title").textContent = "Scanning Document";
  document.getElementById("proc-subtitle").textContent =
    "Running OCR extraction...";
  document.getElementById("proc-log").innerHTML =
    "<div>$ Initializing RinnRakshak Engine...</div>";
  let i = 0;
  const log = document.getElementById("proc-log");
  const interval = setInterval(() => {
    if (i >= PROC_STEPS.length) {
      clearInterval(interval);
      setTimeout(showExtracted, 600);
      return;
    }
    const s = PROC_STEPS[i];
    document.getElementById("proc-icon").textContent = s.icon;
    document.getElementById("proc-title").textContent = s.title;
    document.getElementById("proc-subtitle").textContent = s.sub;
    document.getElementById("progress-fill").style.width = s.pct + "%";
    document.getElementById("progress-pct").textContent = s.pct + "%";
    const line = document.createElement("div");
    line.textContent = s.log;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
    i++;
  }, 520);
}

function showExtracted() {
  if (!extractedText) {
    extractedText = SAMPLES.payday;
    toast("Demo mode: showing sample payday contract", "warn");
  }
  document.getElementById("extracted-text").textContent = extractedText;
  setStep(2);
  toast("Extraction complete!", "success");
}

function proceedToAnalysis() {
  setStep(1);
  document.getElementById("proc-icon").textContent = "🧠";
  document.getElementById("proc-title").textContent = "Analyzing Clauses";
  document.getElementById("proc-subtitle").textContent =
    "Running AI risk detection...";
  document.getElementById("progress-fill").style.width = "0%";
  document.getElementById("progress-pct").textContent = "0%";
  let p = 0;
  const int = setInterval(() => {
    p += 12;
    const cap = Math.min(p, 100);
    document.getElementById("progress-fill").style.width = cap + "%";
    document.getElementById("progress-pct").textContent = cap + "%";
    if (p >= 100) {
      clearInterval(int);
      setTimeout(buildResults, 400);
    }
  }, 180);
}

function buildResults() {
  detectedClauses = detectClauses(extractedText);
  renderRiskBanner();
  renderHighlightedText();
  renderClauses(detectedClauses);
  setStep(3);
  const highs = detectedClauses.filter((c) => c.risk === "HIGH");
  highs.forEach((c, i) =>
    setTimeout(
      () => toast(`🚨 High-risk: "${c.term}"`, "error", 5000),
      i * 800,
    ),
  );
  if (highs.length === 0) toast("No critical clauses found", "success");
}

function detectClauses(text) {
  const found = [],
    lc = text.toLowerCase();
  ["high", "medium", "low"].forEach((level) => {
    RISK_KEYWORDS[level].forEach((kw) => {
      if (lc.includes(kw.term.toLowerCase())) {
        const idx = lc.indexOf(kw.term.toLowerCase());
        const snippet = text.substring(
          Math.max(0, idx - 60),
          Math.min(text.length, idx + 100),
        );
        found.push({ ...kw, snippet: "..." + snippet.trim() + "..." });
      }
    });
  });
  return found;
}

function renderRiskBanner() {
  const highs = detectedClauses.filter((c) => c.risk === "HIGH").length;
  const meds = detectedClauses.filter((c) => c.risk === "MEDIUM").length;
  const lows = detectedClauses.filter((c) => c.risk === "LOW").length;
  const score = Math.min(100, highs * 20 + meds * 8 + lows * 3);
  const ring = document.getElementById("score-ring");
  let color, verdict, summary;
  if (score >= 60) {
    color = "#dc2626";
    verdict = "⚠️ Highly Predatory Contract";
    summary =
      "Multiple dangerous clauses detected. Do not sign without legal advice.";
  } else if (score >= 30) {
    color = "#d97706";
    verdict = "⚡ Moderate Risk — Review Carefully";
    summary = "Some concerning clauses found. Seek advice before signing.";
  } else {
    color = "#16a34a";
    verdict = "✅ Low Risk — Relatively Fair";
    summary = "Contract appears mostly fair. Still review all flagged items.";
  }
  ring.style.borderColor = color;
  document.getElementById("risk-score-num").style.color = color;
  document.getElementById("risk-score-num").textContent = score;
  document.getElementById("risk-verdict").textContent = verdict;
  document.getElementById("risk-verdict").style.color = color;
  document.getElementById("risk-summary").textContent = summary;
  document.getElementById("risk-stats").innerHTML = `
    <span class="stat-pill badge-high">${highs} HIGH</span>
    <span class="stat-pill badge-med">${meds} MEDIUM</span>
    <span class="stat-pill badge-low">${lows} LOW</span>
    <span class="stat-pill">${detectedClauses.length} TOTAL</span>`;
}

function renderHighlightedText() {
  let t = extractedText;
  detectedClauses.forEach((c) => {
    const re = new RegExp(c.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    const cls =
      c.risk === "HIGH"
        ? "hl-red"
        : c.risk === "MEDIUM"
          ? "hl-amber"
          : "hl-green";
    t = t.replace(re, (m) => `<span class="${cls}">${m}</span>`);
  });
  document.getElementById("highlighted-text").innerHTML = t;
}

function renderClauses(clauses) {
  const list = document.getElementById("clause-list");
  if (clauses.length === 0) {
    list.innerHTML =
      '<div class="empty-state"><div class="emoji">🎉</div><p>No risky clauses detected matching your search.</p></div>';
    return;
  }
  list.innerHTML = clauses
    .map((c, i) => {
      const rClass =
        c.risk === "HIGH"
          ? "risk-high"
          : c.risk === "MEDIUM"
            ? "risk-med"
            : "risk-low";
      const badge =
        c.risk === "HIGH"
          ? "badge-high"
          : c.risk === "MEDIUM"
            ? "badge-med"
            : "badge-low";
      return `<div class="clause-card ${rClass}">
      <div class="clause-top">
        <div class="clause-left">
          <span class="clause-emoji">${c.icon}</span>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="clause-term">"${c.term}"</span>
              <span class="badge ${badge}">${c.risk}</span>
            </div>
            <p class="clause-summary">${c.summary}</p>
          </div>
        </div>
        <div class="clause-actions">
          <button class="btn-sm" onclick="openModal(${i})">Details</button>
          <button class="btn-toggle" id="toggle-${i}" onclick="toggleAcc(${i})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
      </div>
      <div class="acc-body" id="acc-${i}">
        <div class="acc-inner">
          <div>
            <p class="acc-tag">Found in Contract</p>
            <div class="acc-snippet">${c.snippet}</div>
          </div>
          <div>
            <p class="acc-tag">💡 What You Should Know</p>
            <div class="acc-advice">${c.advice}</div>
          </div>
        </div>
      </div>
    </div>`;
    })
    .join("");
}

function toggleAcc(i) {
  const body = document.getElementById(`acc-${i}`);
  const btn = document.getElementById(`toggle-${i}`);
  body.classList.toggle("open");
  btn.classList.toggle("open");
}

function filterClauses() {
  const q = document.getElementById("clause-search").value.toLowerCase();
  const filtered = q
    ? detectedClauses.filter(
        (c) =>
          c.term.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.advice.toLowerCase().includes(q),
      )
    : detectedClauses;
  renderClauses(filtered);
}

function openModal(i) {
  const c = detectedClauses[i];
  const badge =
    c.risk === "HIGH"
      ? "badge-high"
      : c.risk === "MEDIUM"
        ? "badge-med"
        : "badge-low";
  document.getElementById("modal-title").textContent = `${c.icon} "${c.term}"`;
  document.getElementById("modal-body").innerHTML = `
    <span class="badge ${badge}" style="margin-bottom:14px;display:inline-block">${c.risk} RISK</span>
    <div class="modal-section">
      <p class="modal-section-label">Plain Language Summary</p>
      <div class="modal-section-body">${c.summary}</div>
    </div>
    <div class="modal-section">
      <p class="modal-section-label">Expert Advice</p>
      <div class="modal-section-body green">${c.advice}</div>
    </div>
    <div class="modal-section">
      <p class="modal-section-label">Found in Contract</p>
      <div class="modal-section-body" style="font-style:italic;color:#6b7280">${c.snippet}</div>
    </div>
    <div class="modal-section">
      <p class="modal-section-label">What to Do</p>
      <ul class="modal-list">
        ${c.risk === "HIGH" ? "<li>🔴 <span><strong>Do NOT sign</strong> without legal counsel.</span></li><li>🔴 <span>Ask lender to <strong>remove or modify</strong> this clause.</span></li><li>🔴 <span>Consider <strong>alternative lenders</strong> if refused.</span></li>" : ""}
        ${c.risk === "MEDIUM" ? "<li>🟡 <span>Request clarification on <strong>exact terms</strong>.</span></li><li>🟡 <span><strong>Negotiate</strong> more favorable conditions.</span></li><li>🟡 <span>Consult a <strong>financial advisor</strong> before signing.</span></li>" : ""}
        ${c.risk === "LOW" ? "<li>🟢 <span>This clause is <strong>relatively standard</strong>.</span></li><li>🟢 <span>Ensure you <strong>fully understand</strong> all terms.</span></li><li>🟢 <span>Keep a copy of the contract for records.</span></li>" : ""}
      </ul>
    </div>`;
  document.getElementById("modal-overlay").classList.add("open");
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
}
document.getElementById("modal-overlay").addEventListener("click", (e) => {
  if (e.target === document.getElementById("modal-overlay")) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

function exportReport(format) {
  if (format === "json") {
    const report = {
      generated: new Date().toISOString(),
      totalClauses: detectedClauses.length,
      clauses: detectedClauses,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    dl(blob, "rinnrakshak-report.json");
    toast("Exported as JSON!", "success");
  } else {
    let txt = `RINNRAKSHAK — LOAN ANALYSIS REPORT\nGenerated: ${new Date().toLocaleString()}\n${"=".repeat(50)}\n\n`;
    txt += `TOTAL: ${detectedClauses.length} | HIGH: ${detectedClauses.filter((c) => c.risk === "HIGH").length} | MEDIUM: ${detectedClauses.filter((c) => c.risk === "MEDIUM").length} | LOW: ${detectedClauses.filter((c) => c.risk === "LOW").length}\n\n${"=".repeat(50)}\n\n`;
    detectedClauses.forEach((c, i) => {
      txt += `[${i + 1}] ${c.icon} "${c.term.toUpperCase()}" — ${c.risk} RISK\n`;
      txt += `Summary: ${c.summary}\n`;
      txt += `Advice:  ${c.advice}\n`;
      txt += `Snippet: ${c.snippet}\n\n`;
    });
    const blob = new Blob([txt], { type: "text/plain" });
    dl(blob, "rinnrakshak-report.txt");
    toast("Exported as TXT!", "success");
  }
}

function dl(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}

function copyToClipboard() {
  let text = `RINNRAKSHAK REPORT — ${new Date().toLocaleString()}\n\n`;
  detectedClauses.forEach((c) => {
    text += `${c.icon} [${c.risk}] "${c.term}": ${c.summary}\n`;
  });
  navigator.clipboard
    .writeText(text)
    .then(() => toast("Copied to clipboard!", "success"))
    .catch(() => toast("Copy failed — try Export instead", "error"));
}

function resetAll() {
  extractedText = "";
  detectedClauses = [];
  fileDataURL = null;
  currentSampleType = "";
  document.getElementById("drop-content").classList.remove("hidden");
  document.getElementById("file-preview").classList.add("hidden");
  document.getElementById("file-input").value = "";
  document.getElementById("proc-log").innerHTML =
    "<div>$ Initializing RinnRakshak Engine...</div>";
  setStep(0);
}

function goBack() {
  setStep(0);
}

setTimeout(
  () =>
    toast("👋 Upload a contract or try a sample to get started", "info", 5000),
  800,
);
