"use strict";

const catalogNames = {
  scarf: "Easy Scarves Opened",
  neckCap: "Full Neck Cap",
  bonnet: "Silicone Turkish Bonnet",
  bandana: "Tic-Tac Bandana"
};

const billCurrency = "EGP";
const bills = [
  {
    id: "BILL-8047", vendor: "Northstar Textiles", reference: "NS-8047",
    purchase: "PO-1042", receipt: "WH/IN/0412", product: catalogNames.neckCap,
    variant: "021 Gray", priceSource: "https://jamila-eg.com/products/full-neck-cap",
    billedUnits: 48, orderedUnits: 48, receivedUnits: 48, billedRate: 15500, orderedRate: 15500,
    note: "Standard"
  },
  {
    id: "BILL-8048", vendor: "Meridian Apparel", reference: "MS-1720",
    purchase: "PO-1044", receipt: "WH/IN/0417", product: catalogNames.bonnet,
    variant: "003 Off-White", priceSource: "https://jamila-eg.com/products/silicone-turkish-bonnet",
    billedUnits: 64, orderedUnits: 64, receivedUnits: 58, billedRate: 18000, orderedRate: 17500,
    note: "Partial receipt"
  },
  {
    id: "BILL-8049", vendor: "Harbor Accessories", reference: "HP-2111",
    purchase: "PO-1046", receipt: "WH/IN/0422", product: catalogNames.bandana,
    variant: "001 Black", priceSource: "https://jamila-eg.com/products/tic-tac-bandana",
    billedUnits: 100, orderedUnits: 100, receivedUnits: 100, billedRate: 16000, orderedRate: 16000,
    note: "Seen reference"
  }
];

const postedBillReferences = new Map([["Harbor Accessories", new Set(["HP-2111"])]]);

const products = [
  { id: "SKU-410", name: catalogNames.scarf, stock: 38, incoming: 8, leadDays: 12, history: [19, 24, 20, 31, 32, 36] },
  { id: "SKU-520", name: catalogNames.neckCap, stock: 94, incoming: 12, leadDays: 8, history: [20, 23, 18, 24, 20, 22] },
  { id: "SKU-670", name: catalogNames.bonnet, stock: 29, incoming: 14, leadDays: 16, history: [8, 11, 15, 13, 18, 16] }
];

const quotationCatalog = new Map([
  ["SENSOR-12", catalogNames.bandana],
  ["KIT-04", catalogNames.neckCap],
  ["CORE-18", catalogNames.bonnet]
]);

const deals = [
  {
    id: "ZO-1208", customer: "Arcwell Labs", email: "buyer@arcwell.example",
    product: "SENSOR-12", units: 14, price: 13500, currency: "USD", stage: "Closed won"
  },
  {
    id: "ZO-1210", customer: "Cobalt Works", email: "buyer@cobalt.example",
    product: "KIT-04", units: 6, price: 21000, currency: "EUR", stage: "Closed won"
  },
  {
    id: "ZO-1212", customer: "Fable Systems", email: "buyer@fable.example",
    product: "CORE-18", units: 10, price: 32000, currency: "USD", stage: "Closed won"
  }
];

const existingQuotes = new Map([["ZO-1212", "S00211"]]);

const modeDetails = {
  bills: {
    title: "Vendor bill matching",
    platform: "Odoo · Accounts payable",
    description: "Compare a vendor bill with its purchase order and receipt before approving a simulated draft.",
    records: bills
  },
  inventory: {
    title: "Inventory forecast",
    platform: "Odoo · Inventory & purchase",
    description: "Use recent demand and supplier lead times to decide when to suggest a replenishment.",
    records: products
  },
  sync: {
    title: "CRM to ERP handoff",
    platform: "Zoho CRM · Odoo Sales",
    description: "Map a closed-won deal to a simulated Odoo quotation with validation and replay protection.",
    records: deals
  }
};

const requestedMode = new URLSearchParams(window.location.search).get("project");
const mode = Object.hasOwn(modeDetails, requestedMode) ? requestedMode : "bills";
document.documentElement.dataset.demoPlatform = mode === "sync" ? "zoho" : "odoo";
const config = modeDetails[mode];
const demo = document.querySelector("#demo");
const announcement = document.querySelector("#announcement");
const bufferOptions = [3, 7, 10];
const lastEventsToShow = 3;

let state;

function resetState() {
  state = {
    selected: config.records[0].id,
    decisions: new Map(),
    suggestions: new Map(),
    bufferDays: 7,
    events: []
  };
}

function selectedRecord() {
  return config.records.find((record) => record.id === state.selected);
}

function formatMoney(minorUnits, currency = "USD", currencyDisplay = "symbol") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay }).format(minorUnits / 100);
}

function badge(label, tone = "") {
  return `<span class="badge ${tone}">${label}</span>`;
}

function metric(label, value, caption) {
  return `<div class="metric"><span class="metric-label">${label}</span><strong class="metric-value">${value}</strong><span class="metric-caption">${caption}</span></div>`;
}

function queueItem(id, icon, name, subtitle, status) {
  return `<button class="queue-item" type="button" data-record="${id}" aria-pressed="${id === state.selected}">
    <span class="queue-icon" aria-hidden="true">${icon}</span>
    <span><span class="queue-name">${name}</span><span class="queue-sub">${subtitle}</span></span>
    ${status}
  </button>`;
}

function paneHeading(title, suffix) {
  return `<header class="pane-title"><h2>${title}</h2><small>${suffix}</small></header>`;
}

function routePoint(label, value) {
  return `<div class="route-item"><strong>${label}</strong><small>${value}</small></div>`;
}

function action(name, label, disabled = false, secondary = false) {
  return `<button class="action${secondary ? " secondary" : ""}" type="button" data-action="${name}"${disabled ? " disabled" : ""}>${label}</button>`;
}

function recordEvent(message) {
  state.events.push(message);
  announcement.textContent = message;
}

function renderAudit() {
  const entries = state.events.slice(-lastEventsToShow).map((message, index) => {
    const number = state.events.length - Math.min(state.events.length, lastEventsToShow) + index + 1;
    return `<li><code>EVT-${String(number).padStart(2, "0")}</code>${message}</li>`;
  });
  return `<section class="audit" aria-label="Activity log">
    <h2>Activity log</h2><ol>${entries.length ? entries.reverse().join("") : "<li>Waiting for the first action.</li>"}</ol>
  </section>`;
}

function renderBills() {
  const bill = selectedRecord();
  const result = state.decisions.get(bill.id);
  const statuses = [...state.decisions.values()];
  const approved = statuses.filter((entry) => entry.status === "approved").length;
  const blocked = statuses.filter((entry) => entry.status === "blocked").length;
  const status = result
    ? badge(result.label, result.status === "blocked" ? "warn" : "good")
    : badge("Ready to check");
  const detail = result ? result.message : "Run the check to compare quantity, unit price and vendor reference.";

  return `
    <div class="metrics" aria-label="Bill review summary">
      ${metric("Import queue", bills.length, "vendor bills")}
      ${metric("Exceptions", blocked, "blocked by checks")}
      ${metric("Approved", approved, "simulated drafts")}
    </div>
    <div class="work-grid">
      <section class="pane">
        ${paneHeading("Inbox", "Vendor bills")}
        <div class="queue-list">
          ${bills.map((entry) => {
            const decision = state.decisions.get(entry.id);
            const label = decision ? decision.label : entry.note;
            const tone = decision?.status === "blocked" ? "warn" : decision ? "good" : "";
            return queueItem(entry.id, "▤", entry.vendor, `${entry.id} · ${formatMoney(entry.billedUnits * entry.billedRate, billCurrency, "code")}`, badge(label, tone));
          }).join("")}
        </div>
        <p class="queue-footnote">Bill rates use Jamila Scarves’ public retail prices. Suppliers, quantities, and purchase terms are simulated.</p>
      </section>
      <section class="pane">
        ${paneHeading(bill.id, bill.vendor)}
        <div class="pane-body">
          <p class="pane-kicker">Three-way match</p>
          <div class="route">
            ${routePoint("Vendor bill", bill.reference)}
            ${routePoint("Purchase order", bill.purchase)}
            ${routePoint("Goods receipt", bill.receipt)}
          </div>
          <table class="details">
            <thead><tr><th scope="col">Field</th><th scope="col">Bill</th><th scope="col">Order</th><th scope="col">Receipt</th></tr></thead>
            <tbody>
              <tr><th scope="row">Item</th><td>${bill.product}</td><td>${bill.product}</td><td>${bill.product}</td></tr>
              <tr><th scope="row">Quantity</th><td>${bill.billedUnits}</td><td>${bill.orderedUnits}</td><td>${bill.receivedUnits}</td></tr>
              <tr><th scope="row">Unit price</th><td>${formatMoney(bill.billedRate, billCurrency, "code")}</td><td>${formatMoney(bill.orderedRate, billCurrency, "code")}</td><td aria-label="Not applicable">—</td></tr>
            </tbody>
          </table>
          <p class="price-reference"><a href="${bill.priceSource}" target="_blank" rel="noopener noreferrer">Jamila Scarves retail listing</a> · ${bill.variant} · <time datetime="2026-11-27">27 Nov 2026</time></p>
          <p class="result-line" tabindex="-1">${status}<span>${detail}</span></p>
          <div class="actions">
            ${action("match", "Run three-way match", Boolean(result))}
            ${action("approve", "Approve draft", result?.status !== "matched", true)}
          </div>
        </div>
      </section>
    </div>`;
}

function forecast(product) {
  const recent = product.history.slice(-4);
  const daily = recent.reduce((total, value) => total + value, 0) / (recent.length * 7);
  const available = product.stock + product.incoming;
  const coverage = Math.ceil(daily * (product.leadDays + state.bufferDays));
  return {
    weekly: Math.round(daily * 7),
    coverage,
    quantity: Math.max(0, coverage - available)
  };
}

function renderInventory() {
  const product = selectedRecord();
  const prediction = forecast(product);
  const staged = state.suggestions.get(product.id);
  const quantities = [...product.history, prediction.weekly];
  const max = Math.max(...quantities, 1);
  const chartBars = quantities.map((quantity, index) => {
    const projected = index === product.history.length;
    return `<div class="chart-point${projected ? " projected" : ""}">
      <small>${quantity}</small><span class="bar" style="--height:${Math.round(58 * quantity / max)}px"></span>
      <small>${projected ? "Next" : `W${index + 1}`}</small>
    </div>`;
  }).join("");
  const stagedMatches = staged === prediction.quantity;
  const status = prediction.quantity ? badge("Reorder", "warn") : badge("Covered", "good");
  const result = prediction.quantity
    ? `Suggested replenishment <strong>+ ${prediction.quantity} units</strong>. Coverage target is ${prediction.coverage} units.`
    : `The ${prediction.coverage}-unit target is covered by on-hand and inbound stock.`;
  const stagedNote = staged && !stagedMatches ? ` Existing staged suggestion is ${staged} units.` : "";

  return `
    <div class="metrics" aria-label="Inventory planning summary">
      ${metric("Items monitored", products.length, "demo SKUs")}
      ${metric("Below target", products.filter((entry) => forecast(entry).quantity > 0).length, "at this buffer")}
      ${metric("Staged", state.suggestions.size, "reorder suggestions")}
    </div>
    <div class="work-grid">
      <section class="pane">
        ${paneHeading("Inventory watchlist", "Stock by SKU")}
        <div class="queue-list">
          ${products.map((entry) => {
            const projected = forecast(entry);
            const saved = state.suggestions.get(entry.id);
            const status = saved === projected.quantity ? badge("Staged")
              : projected.quantity ? badge(`Reorder ${projected.quantity}`, "warn") : badge("Covered", "good");
            return queueItem(entry.id, "▥", entry.name, `${entry.id} · ${entry.stock} on hand`, status);
          }).join("")}
        </div>
        <p class="queue-footnote">Forecast uses the last four weeks of demand. Inbound units are assumed to arrive within the lead time.</p>
      </section>
      <section class="pane">
        ${paneHeading(product.name, product.id)}
        <div class="pane-body">
          <div class="forecast-band">
            <figure class="chart">
              <figcaption>Weekly demand · Actual and next week</figcaption>
              <div class="chart-columns" role="img" aria-label="${product.history.map((quantity, index) => `Week ${index + 1}, ${quantity} units`).join(". ")}. Next week forecast, ${prediction.weekly} units.">${chartBars}</div>
            </figure>
            <label class="buffer-control">Safety buffer
              <select id="safety-buffer">${bufferOptions.map((days) => `<option value="${days}"${days === state.bufferDays ? " selected" : ""}>${days} days</option>`).join("")}</select>
            </label>
          </div>
          <div class="route inventory-data">
            ${routePoint("On hand", `${product.stock} units`)}
            ${routePoint("Inbound", `${product.incoming} units`)}
            ${routePoint("Lead time", `${product.leadDays} days`)}
          </div>
          <p class="result-line" tabindex="-1">${stagedMatches ? badge("Staged") : status}<span>${result}${stagedNote}</span></p>
          <div class="actions">${action("stage", staged ? "Update suggestion" : "Stage suggestion", !prediction.quantity || stagedMatches)}</div>
        </div>
      </section>
    </div>`;
}

function renderSync() {
  const deal = selectedRecord();
  const decision = state.decisions.get(deal.id);
  const decisions = [...state.decisions.values()];
  const generated = decisions.filter((entry) => entry.status === "created").length;
  const blocked = decisions.filter((entry) => entry.status === "blocked").length;
  const status = decision
    ? badge(decision.label, decision.status === "blocked" ? "warn" : "good")
    : badge("Ready to validate");
  const detail = decision?.message ?? "Validate target currency and check the source deal ID before creating a draft.";

  return `
    <div class="metrics" aria-label="Handoff summary">
      ${metric("Inbound deals", deals.length, "Zoho CRM events")}
      ${metric("Blocked", blocked, "failed validations")}
      ${metric("Drafts created", generated, "this session")}
    </div>
    <div class="work-grid">
      <section class="pane">
        ${paneHeading("Deal queue", "Closed won")}
        <div class="queue-list">
          ${deals.map((entry) => {
            const result = state.decisions.get(entry.id);
            const label = result?.label ?? (existingQuotes.has(entry.id) ? "Replay" : entry.currency);
            const tone = result?.status === "blocked" ? "warn" : result ? "good" : "";
            return queueItem(entry.id, "⇄", entry.customer, `${entry.id} · ${formatMoney(entry.units * entry.price, entry.currency)}`, badge(label, tone));
          }).join("")}
        </div>
        <p class="queue-footnote">The source deal ID is the idempotency key. This sandbox accepts USD and uses a fixed demo product catalog.</p>
      </section>
      <section class="pane">
        ${paneHeading("Sales field mapping", deal.id)}
        <div class="pane-body">
          <p class="pane-kicker">Zoho CRM / Odoo Sales</p>
          <table class="details">
            <thead><tr><th scope="col">Source field</th><th scope="col">Quote field</th><th scope="col">Value</th></tr></thead>
            <tbody>
              <tr><th scope="row">Deal ID</th><td>External reference</td><td>${deal.id}</td></tr>
              <tr><th scope="row">Account</th><td>Customer</td><td>${deal.customer}</td></tr>
              <tr><th scope="row">Contact email</th><td>Buyer email</td><td>${deal.email}</td></tr>
              <tr><th scope="row">Product &amp; qty</th><td>Order line</td><td>${quotationCatalog.get(deal.product) ?? deal.product} × ${deal.units}</td></tr>
              <tr><th scope="row">Currency &amp; value</th><td>Quote subtotal</td><td>${formatMoney(deal.units * deal.price, deal.currency, "code")}</td></tr>
            </tbody>
          </table>
          <p class="result-line" tabindex="-1">${status}<span>${detail}</span></p>
          <div class="actions">
            ${action("validate", "Validate mapping", Boolean(decision))}
            ${action("quote", "Create draft quotation", decision?.status !== "valid", true)}
          </div>
        </div>
      </section>
    </div>`;
}

const renderWorkflows = { bills: renderBills, inventory: renderInventory, sync: renderSync };

function render(focusSelector = "") {
  demo.innerHTML = `
    <header class="page-heading">
      <p class="eyebrow">${config.platform}</p>
      <div class="page-title">
        <h1>${config.title}</h1>
        <button class="reset-button" type="button" data-action="reset">Reset demo</button>
      </div>
      <p>${config.description}</p>
    </header>
    ${renderWorkflows[mode]()}
    ${renderAudit()}
  `;

  if (focusSelector) {
    const target = demo.querySelector(focusSelector);
    const fallback = demo.querySelector(".action:not([disabled])") ?? demo.querySelector(".result-line");
    (target && !target.disabled ? target : fallback)?.focus({ preventScroll: true });
  }
}

function matchBill(bill) {
  if (state.decisions.has(bill.id)) return;
  const issues = [];
  if (postedBillReferences.get(bill.vendor)?.has(bill.reference)) issues.push("Vendor reference already exists.");
  if (bill.billedUnits !== bill.orderedUnits || bill.billedUnits !== bill.receivedUnits) {
    issues.push(`Billed ${bill.billedUnits} units, ordered ${bill.orderedUnits}, received ${bill.receivedUnits}.`);
  }
  if (bill.billedRate !== bill.orderedRate) {
    issues.push(`Unit price differs from the PO by ${formatMoney(Math.abs(bill.billedRate - bill.orderedRate), billCurrency, "code")}.`);
  }
  const result = issues.length
    ? { status: "blocked", label: "Blocked", message: issues.join(" ") }
    : { status: "matched", label: "Matched", message: "Quantity and price match. The vendor reference is unique." };
  state.decisions.set(bill.id, result);
  recordEvent(`${bill.id} · ${result.message}`);
}

function approveBill(bill) {
  if (state.decisions.get(bill.id)?.status !== "matched") return;
  const message = "Reviewer accepted the simulated draft bill.";
  state.decisions.set(bill.id, { status: "approved", label: "Approved", message });
  recordEvent(`${bill.id} · ${message}`);
}

function stageSuggestion(product) {
  const { quantity } = forecast(product);
  if (quantity <= 0 || state.suggestions.get(product.id) === quantity) return;
  state.suggestions.set(product.id, quantity);
  recordEvent(`${product.id} · Staged a ${quantity}-unit reorder suggestion with a ${state.bufferDays}-day buffer.`);
}

function validateDeal(deal) {
  if (state.decisions.has(deal.id)) return;
  let issue = "";
  const existingDraft = existingQuotes.get(deal.id);
  if (existingDraft) issue = `Existing draft ${existingDraft} already uses this source deal ID.`;
  else if (deal.currency !== "USD") issue = `Currency ${deal.currency} is unsupported in this demo. Route for review.`;
  else if (deal.stage !== "Closed won" || !quotationCatalog.has(deal.product) || !Number.isInteger(deal.units) || deal.units <= 0 || deal.price <= 0 || !deal.email.includes("@")) {
    issue = "Deal fields require review before a quotation can be drafted.";
  }

  const result = issue
    ? { status: "blocked", label: "Blocked", message: issue }
    : { status: "valid", label: "Validated", message: "Currency, catalog item and source deal ID passed validation." };
  state.decisions.set(deal.id, result);
  recordEvent(`${deal.id} · ${result.message}`);
}

function createQuote(deal) {
  if (state.decisions.get(deal.id)?.status !== "valid") return;
  const reference = `Q-${deal.id.slice(3)}`;
  const message = `Created simulated draft ${reference} for ${deal.customer}.`;
  state.decisions.set(deal.id, { status: "created", label: "Draft created", message });
  recordEvent(`${deal.id} · ${message}`);
}

const workflows = {
  bills: { match: matchBill, approve: approveBill },
  inventory: { stage: stageSuggestion },
  sync: { validate: validateDeal, quote: createQuote }
};

demo.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const record = button.dataset.record;
  const command = button.dataset.action;

  if (record) {
    state.selected = record;
    render(`[data-record="${record}"]`);
    return;
  }

  if (command === "reset") {
    resetState();
    announcement.textContent = "Demo reset.";
  } else if (Object.hasOwn(workflows[mode], command)) {
    workflows[mode][command](selectedRecord());
  }
  render(`[data-action="${command}"]`);
});

demo.addEventListener("change", (event) => {
  if (event.target.id !== "safety-buffer") return;
  const days = Number(event.target.value);
  if (!bufferOptions.includes(days)) return;
  state.bufferDays = days;
  announcement.textContent = `Inventory forecast updated for a ${days}-day buffer.`;
  render("#safety-buffer");
});

document.querySelector(`[data-mode="${mode}"]`).setAttribute("aria-current", "page");
document.title = `${config.title} | ERP Workbench`;
resetState();
render();
