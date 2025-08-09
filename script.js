// ==== CONFIG ====
const WORKER_URL = "https://YOUR-WORKER.SUBDOMAIN.workers.dev"; // TODO: replace with your Worker URL
const MODEL = "gpt-4o-mini";

// ==== GLOBAL STATE ====
let allProducts = [];
let selectedIds = new Set();
let chatHistory = [];
const LS_SELECTED_KEY = "rb_selected_products";
const LS_RTL = "rb_rtl";

// ==== DOM ====
const productGrid   = document.getElementById("productGrid");
const selectedList  = document.getElementById("selectedList");
const clearSelected = document.getElementById("clearSelected");
const generateBtn   = document.getElementById("generateBtn");
const categorySel   = document.getElementById("categoryFilter");
const searchInput   = document.getElementById("productSearch");
const chatWindow    = document.getElementById("chatWindow");
const chatForm      = document.getElementById("chatForm");
const chatInput     = document.getElementById("chatInput");
const rtlToggle     = document.getElementById("rtlToggle");
const descModal     = document.getElementById("descModal");
const modalTitle    = document.getElementById("modalTitle");
const modalBody     = document.getElementById("modalBody");
const modalClose    = document.getElementById("modalClose");

// ==== INIT ====
window.addEventListener("DOMContentLoaded", async () => {
  const savedRtl = localStorage.getItem(LS_RTL);
  if (savedRtl === "1") document.documentElement.setAttribute("dir", "rtl");

  const saved = JSON.parse(localStorage.getItem(LS_SELECTED_KEY) || "[]");
  selectedIds = new Set(saved);

  try {
    allProducts = await fetch("./products.json").then(r => r.json());
  } catch (e) {
    console.error("products.json load failed", e);
    allProducts = [];
  }

  renderProducts();
  renderSelected();

  categorySel.addEventListener("change", renderProducts);
  searchInput.addEventListener("input", renderProducts);

  clearSelected.addEventListener("click", () => {
    selectedIds.clear();
    persistSelections();
    renderSelected();
    renderProducts();
  });

  generateBtn.addEventListener("click", onGenerateRoutine);
  chatForm.addEventListener("submit", onChatSubmit);

  rtlToggle.addEventListener("click", () => {
    const isRtl = document.documentElement.getAttribute("dir") === "rtl";
    if (isRtl) {
      document.documentElement.removeAttribute("dir");
      localStorage.setItem(LS_RTL, "0");
    } else {
      document.documentElement.setAttribute("dir", "rtl");
      localStorage.setItem(LS_RTL, "1");
    }
  });

  modalClose?.addEventListener("click", () => descModal.close());
});

// ==== RENDER PRODUCTS ====
function renderProducts() {
  const cat = categorySel.value;
  const q = searchInput.value.trim().toLowerCase();

  let list = allProducts;
  if (cat && cat !== "all") list = list.filter(p => (p.category || "").toLowerCase() === cat);

  if (q) {
    list = list.filter(p => {
      const hay = `${p.name} ${p.brand} ${p.description || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  productGrid.innerHTML = "";
  if (!list.length) {
    productGrid.innerHTML = `<p style="color:#666">No products match your filters.</p>`;
    return;
  }

  for (const p of list) {
    const card = document.createElement("article");
    card.className = "card" + (selectedIds.has(p.id) ? " selected" : "");
    card.dataset.id = p.id;
    card.innerHTML = \`
      <span class="badge">Selected</span>
      <div class="img-wrap">\${p.image ? `<img src="\${p.image}" alt="\${p.name}">` : ""}</div>
      <header>
        <div class="brand">\${sanitize(p.brand || "L’Oréal")}</div>
        <div class="title">\${sanitize(p.name)}</div>
        <div class="meta">\${sanitize(p.category || "")}</div>
      </header>
      <div class="actions">
        <button class="ghost more">More Info</button>
        <button class="primary toggle">\${selectedIds.has(p.id) ? "Unselect" : "Select"}</button>
      </div>
    \`;

    card.querySelector(".more").addEventListener("click", (e) => {
      e.stopPropagation();
      showDescription(p);
    });
    card.querySelector(".toggle").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSelection(p.id);
    });
    card.addEventListener("click", (e) => {
      if (e.target.closest(".actions")) return;
      toggleSelection(p.id);
    });

    productGrid.appendChild(card);
  }
}

// ==== SELECT/UNSELECT ====
function toggleSelection(id) {
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  persistSelections();
  renderSelected();
  renderProducts();
}
function persistSelections() {
  localStorage.setItem(LS_SELECTED_KEY, JSON.stringify([...selectedIds]));
}

// ==== SELECTED LIST ====
function renderSelected() {
  selectedList.innerHTML = "";
  const items = allProducts.filter(p => selectedIds.has(p.id));

  if (!items.length) {
    selectedList.innerHTML = `<span style="color:#666">No products selected.</span>`;
    return;
  }

  for (const p of items) {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.innerHTML = \`
      \${sanitize(p.name)}
      <button title="Remove" aria-label="Remove">✕</button>
    \`;
    pill.querySelector("button").addEventListener("click", () => {
      selectedIds.delete(p.id);
      persistSelections();
      renderSelected();
      renderProducts();
    });
    selectedList.appendChild(pill);
  }
}

// ==== DESCRIPTION MODAL ====
function showDescription(p) {
  const dialog = document.getElementById("descModal");
  document.getElementById("modalTitle").textContent = p.name;
  document.getElementById("modalBody").innerHTML = \`
    <p><strong>Brand:</strong> \${sanitize(p.brand || "")}</p>
    <p><strong>Category:</strong> \${sanitize(p.category || "")}</p>
    <p style="margin-top:8px">\${sanitize(p.description || "No description available.")}</p>
    \${p.link ? `<p style="margin-top:8px"><a href="\${p.link}" target="_blank" rel="noopener">Learn more</a></p>` : ""}
  \`;
  dialog.showModal();
}

// ==== CHAT UI ====
function addMessage(role, content) {
  chatHistory.push({ role, content });
  const msg = document.createElement("div");
  msg.className = \`msg \${role}\`;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;
  msg.appendChild(bubble);
  chatWindow.appendChild(msg);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

async function onGenerateRoutine() {
  const chosen = allProducts.filter(p => selectedIds.has(p.id));
  if (!chosen.length) {
    addMessage("system", "Select at least one product to generate a routine.");
    return;
  }
  addMessage("user", "Generate a routine using my selected products.");
  generateBtn.disabled = true;
  try {
    const reply = await callWorker({
      intent: "generate_routine",
      products: chosen,
      history: chatHistory
    });
    addMessage("assistant", reply);
  } catch (err) {
    console.error(err);
    addMessage("system", "Error generating routine. Please try again.");
  } finally {
    generateBtn.disabled = false;
  }
}

async function onChatSubmit(e) {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = "";
  addMessage("user", text);

  try {
    const reply = await callWorker({
      intent: "follow_up",
      history: chatHistory
    });
    addMessage("assistant", reply);
  } catch (err) {
    console.error(err);
    addMessage("system", "Error. Please try again.");
  }
}

// ==== WORKER CALL ====
async function callWorker(payload) {
  const res = await fetch(WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, ...payload })
  });
  if (!res.ok) throw new Error(\`Worker \${res.status}\`);
  const data = await res.json();
  return data.reply || "";
}

// ==== UTIL ====
function sanitize(str) {
  return String(str).replace(/[<>&]/g, s => ({ "<":"&lt;", ">":"&gt;", "&":"&amp;" }[s]));
}
