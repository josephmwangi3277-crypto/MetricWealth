// MetricWealth interactive UI, projection calculator, and modal controller

const PLATFORM_MODULES = {
  analytics: {
    kicker: "MODULE // ANALYTICS_ENGINE",
    title: "Real-Time Factor & Risk Telemetry",
    badge: "LIVE REBALANCING",
    copy:
      "Track net exposure across equities, fixed income, and alternatives with sub-second drift alerts. MetricWealth automatically rebalances positions when allocation bands cross your custom thresholds.",
    stats: [
      { label: "Tracking Error", value: "0.18%" },
      { label: "Rebalance Latency", value: "< 250ms" },
      { label: "Asset Classes", value: "14 Global" }
    ]
  },
  tax: {
    kicker: "MODULE // TAX_HARVESTER",
    title: "Continuous Wash-Sale-Safe Harvesting",
    badge: "+1.42% AVG ALPHA",
    copy:
      "Every tax lot is scanned daily for harvesting opportunities. Replacement securities preserve your factor exposure while capturing deductible losses without triggering wash-sale rules.",
    stats: [
      { label: "Scan Frequency", value: "Daily" },
      { label: "Wash-Sale Window", value: "30-Day Guard" },
      { label: "Lot Granularity", value: "Tax-Lot Level" }
    ]
  },
  treasury: {
    kicker: "MODULE // TREASURY_SWEEP",
    title: "Automated U.S. T-Bill Ladders",
    badge: "5.15% APY",
    copy:
      "Sweep idle operating cash into rolling 4-week, 8-week, and 13-week Treasury bills. Enjoy institutional custody, same-day liquidity, and automated ERP reconciliation.",
    stats: [
      { label: "Current Yield", value: "5.15% APY" },
      { label: "Settlement", value: "Same-Day Wire" },
      { label: "Custody", value: "SIPC / DTC" }
    ]
  }
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

// Mobile Navigation
const mobileToggle = document.getElementById("mobileToggle");
const navLinks = document.getElementById("navLinks");

if (mobileToggle && navLinks) {
  mobileToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    mobileToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      mobileToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Platform Tabs
const tabButtons = document.querySelectorAll(".tab-btn");
const panelKicker = document.getElementById("panelKicker");
const panelTitle = document.getElementById("panelTitle");
const panelBadge = document.getElementById("panelBadge");
const panelCopy = document.getElementById("panelCopy");
const panelStats = document.getElementById("panelStats");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.tab;
    const data = PLATFORM_MODULES[key];
    if (!data) return;

    tabButtons.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");

    panelKicker.textContent = data.kicker;
    panelTitle.textContent = data.title;
    panelBadge.textContent = data.badge;
    panelCopy.textContent = data.copy;
    panelStats.innerHTML = data.stats
      .map(
        (s) => `
          <div class="stat-box">
            <span>${s.label}</span>
            <strong class="mono">${s.value}</strong>
          </div>
        `
      )
      .join("");
  });
});

// Wealth Projection Calculator
const initialInput = document.getElementById("initialDeposit");
const monthlyInput = document.getElementById("monthlyContribution");
const horizonInput = document.getElementById("horizonYears");
const strategyButtons = document.querySelectorAll(".pill-btn");

const initialOut = document.getElementById("initialDepositOut");
const monthlyOut = document.getElementById("monthlyContributionOut");
const horizonOut = document.getElementById("horizonYearsOut");
const projectedTotalEl = document.getElementById("projectedTotal");
const totalPrincipalEl = document.getElementById("totalPrincipalOut");
const totalReturnsEl = document.getElementById("totalReturnsOut");
const strategyTagEl = document.getElementById("strategyTag");

const calcLinePath = document.getElementById("calcLinePath");
const calcAreaPath = document.getElementById("calcAreaPath");
const calcPrincipalPath = document.getElementById("calcPrincipalPath");

let annualRate = 0.084;
let strategyName = "Balanced";

function updateProjection() {
  const initial = Number(initialInput.value);
  const monthly = Number(monthlyInput.value);
  const years = Number(horizonInput.value);
  const monthlyRate = annualRate / 12;

  initialOut.textContent = formatCurrency(initial);
  monthlyOut.textContent = formatCurrency(monthly);
  horizonOut.textContent = `${years} ${years === 1 ? "Year" : "Years"}`;
  strategyTagEl.textContent = `${strategyName} • ${(annualRate * 100).toFixed(1)}% APY`;

  const balances = [initial];
  const principals = [initial];
  let balance = initial;
  let principal = initial;

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + monthly;
      principal += monthly;
    }
    balances.push(balance);
    principals.push(principal);
  }

  const finalBalance = balances[balances.length - 1];
  const finalPrincipal = principals[principals.length - 1];
  const returns = Math.max(0, finalBalance - finalPrincipal);

  projectedTotalEl.textContent = formatCurrency(finalBalance);
  totalPrincipalEl.textContent = formatCurrency(finalPrincipal);
  totalReturnsEl.textContent = formatCurrency(returns);

  // Render SVG chart (520x200)
  const width = 520;
  const height = 200;
  const padTop = 14;
  const padBottom = 10;
  const maxVal = Math.max(...balances, 1);

  const toCoords = (series) =>
    series.map((val, idx) => {
      const x = (idx / (series.length - 1)) * width;
      const y = height - padBottom - ((val / maxVal) * (height - padTop - padBottom));
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

  const balancePts = toCoords(balances);
  const principalPts = toCoords(principals);

  const lineD = balancePts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
  const areaD = `${lineD} L${width},${height} L0,${height} Z`;
  const principalD = principalPts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");

  calcLinePath.setAttribute("d", lineD);
  calcAreaPath.setAttribute("d", areaD);
  calcPrincipalPath.setAttribute("d", principalD);
}

[initialInput, monthlyInput, horizonInput].forEach((el) => {
  if (el) el.addEventListener("input", updateProjection);
});

strategyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    strategyButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    annualRate = Number(btn.dataset.rate);
    strategyName = btn.dataset.name;
    updateProjection();
  });
});

updateProjection();

// Modal Controller
const modal = document.getElementById("accessModal");
const modalClose = document.getElementById("modalClose");
const modalDone = document.getElementById("modalDone");
const modalForm = document.getElementById("modalForm");
const modalSuccess = document.getElementById("modalSuccess");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalSubtitle = document.getElementById("modalSubtitle");

function openModal(mode) {
  modalForm.hidden = false;
  modalSuccess.hidden = true;
  modalForm.reset();

  if (mode === "demo") {
    modalTag.textContent = "CLIENT PORTAL & DEMO";
    modalTitle.textContent = "Schedule a walkthrough";
    modalSubtitle.textContent = "Connect with our institutional desk for a live MetricWealth product demo.";
  } else {
    modalTag.textContent = "EARLY ACCESS";
    modalTitle.textContent = "Request your MetricWealth account";
    modalSubtitle.textContent = "Enter your details and our onboarding team will send your workspace invite.";
  }

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
  trigger.addEventListener("click", () => openModal(trigger.dataset.openModal));
});

modalClose.addEventListener("click", closeModal);
modalDone.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
});

modalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  modalForm.hidden = true;
  modalSuccess.hidden = false;
});

// Dynamic copyright year
const yearEl = document.getElementById("yearNow");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());
