const toast = document.getElementById("toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

const sidebar = document.getElementById("sidebar");
document.getElementById("mobileMenu").addEventListener("click", () => sidebar.classList.toggle("open"));
document.addEventListener("click", (event) => {
  if (window.innerWidth <= 850 && sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) && !event.target.closest("#mobileMenu")) {
    sidebar.classList.remove("open");
  }
});

const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const modalConfirm = document.getElementById("modalConfirm");
function openModal(title, description) {
  modalTitle.textContent = title;
  modalDescription.textContent = description;
  modalBackdrop.hidden = false;
  modalConfirm.focus();
}
function closeModal() { modalBackdrop.hidden = true; }
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalCancel").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (event) => { if (event.target === modalBackdrop) closeModal(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });

// Page navigation: the invoice workspace is a real page inside the existing dashboard.
const dashboardPage = document.getElementById("dashboardPage");
const invoicePage = document.getElementById("invoicePage");
function activatePage(page) {
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.page === page));
  dashboardPage.hidden = page !== "Dashboard";
  invoicePage.hidden = page !== "Invoices";
  sidebar.classList.remove("open");
  if (page === "Invoices") {
    refreshInvoicePreview();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (page === "Dashboard") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Dashboard overview");
    return;
  }
  const descriptions = {
    "Sales": "Record sales and review completed purchases.",
    "Receipts": "Generate receipts and review payments received.",
    "Customers": "Keep customer contacts and purchase history in one place.",
    "Products & Inventory": "Manage product details, categories and stock.",
    "Procurement": "Track client sourcing requests, vehicle budgets and delivery progress.",
    "Reports": "Review sales, revenue, expenses and outstanding balances.",
    "Transactions": "Search and review your business transactions.",
    "Settings": "Manage business details, preferences and system settings."
  };
  openModal(page, descriptions[page] || "This section is being prepared.");
}
document.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", () => activatePage(link.dataset.page)));
document.querySelectorAll("[data-page-link]").forEach((button) => button.addEventListener("click", () => activatePage(button.dataset.pageLink)));

const actionDescriptions = {
  "New Sale": "The sales workspace will let you record a customer purchase, add items and capture payment.",
  "Create Invoice": "Open the invoice editor to enter customer details, add products or services, calculate the balance and print a professional invoice.",
  "Generate Receipt": "The receipt workspace will create a numbered receipt for a payment received. The receipt template will be added as a separate module.",
  "Add Customer": "A customer form will store contact information and transaction history.",
  "Add Product": "A product form will store the item name, category, selling price and stock details.",
  "Vehicle Sourcing": "The procurement workspace will track vehicle requests, client budgets, deposits and delivery progress."
};
document.querySelectorAll(".quick-action").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "Create Invoice") {
      activatePage("Invoices");
      return;
    }
    openModal(action, actionDescriptions[action] || "This workspace is being prepared.");
  });
});
modalConfirm.addEventListener("click", () => { showToast("This workspace will be developed in the next stage."); closeModal(); });

document.querySelectorAll(".period-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".period-tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    showToast(`Performance period: ${tab.textContent.trim()}`);
  });
});
document.getElementById("dateRange").addEventListener("change", (event) => {
  const labels = { month: "November 2026", week: "This week", today: "Today" };
  showToast(`Reporting period selected: ${labels[event.target.value]}`);
});
document.getElementById("globalSearch").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLowerCase();
  const rows = document.querySelectorAll(".transaction-row");
  let matches = 0;
  rows.forEach((row) => {
    const visible = row.textContent.toLowerCase().includes(query);
    row.style.display = visible ? "grid" : "none";
    if (visible) matches++;
  });
  if (query && matches === 0) showToast("No matching recent transactions.");
});
document.getElementById("notificationButton").addEventListener("click", () => openModal("Notifications", "You are all caught up. New invoice reminders and payment alerts will appear here."));
document.getElementById("profileButton").addEventListener("click", () => openModal("Administrator profile", "Profile settings and account security controls will be available here."));
document.getElementById("logoutButton").addEventListener("click", () => openModal("Sign out", "Authentication will be connected when we build the secure account system."));
document.getElementById("contactButton").addEventListener("click", () => openModal("Contact LIEUTENANT STORE", "Confirm your public phone number, email address and website before publishing the business contact details."));

// Invoice builder
const itemEditorList = document.getElementById("itemEditorList");
const invoiceFieldIds = [
  "invoiceNumber", "invoiceCurrency", "invoiceDate", "invoiceDueDate", "customerName", "customerPhone",
  "customerEmail", "customerAddress", "discountRate", "deliveryFee", "vatRate", "amountPaid", "paymentMethod",
  "paymentStatus", "invoiceNote"
];
const invoiceFields = Object.fromEntries(invoiceFieldIds.map((id) => [id, document.getElementById(id)]));

function localDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function makeInvoiceNumber() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
  const key = `lse-invoice-sequence-${datePart}`;
  const next = Number(localStorage.getItem(key) || 0) + 1;
  localStorage.setItem(key, String(next));
  return `LSE-INV-${datePart}-${String(next).padStart(3,"0")}`;
}
function formatMoney(value) {
  const currency = invoiceFields.invoiceCurrency.value || "₦";
  const safe = Number.isFinite(value) ? value : 0;
  return `${currency}${safe.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}
function addInvoiceItem(item = {}) {
  const row = document.createElement("div");
  row.className = "item-editor-row";
  row.innerHTML = `
    <label class="item-name">Product / service<input class="item-title" type="text" placeholder="e.g. Toyota Camry 2021" value=""></label>
    <label class="item-quantity">Qty<input class="item-qty" type="number" min="0" step="1" value="1"></label>
    <label class="item-price">Unit price<input class="item-unit-price" type="number" min="0" step="0.01" value="0"></label>
    <button class="item-remove" type="button" aria-label="Remove item">×</button>
    <label class="item-description">Description (optional)<input class="item-detail" type="text" placeholder="Condition, model, size or other details" value=""></label>`;
  row.querySelector(".item-title").value = item.title || "";
  row.querySelector(".item-qty").value = item.quantity ?? 1;
  row.querySelector(".item-unit-price").value = item.price ?? 0;
  row.querySelector(".item-detail").value = item.description || "";
  row.addEventListener("input", refreshInvoicePreview);
  row.querySelector(".item-remove").addEventListener("click", () => {
    row.remove();
    if (!itemEditorList.children.length) addInvoiceItem();
    refreshInvoicePreview();
  });
  itemEditorList.appendChild(row);
  refreshInvoicePreview();
}
function collectItems() {
  return [...itemEditorList.querySelectorAll(".item-editor-row")].map((row) => ({
    title: row.querySelector(".item-title").value.trim(),
    quantity: Math.max(0, Number(row.querySelector(".item-qty").value) || 0),
    price: Math.max(0, Number(row.querySelector(".item-unit-price").value) || 0),
    description: row.querySelector(".item-detail").value.trim()
  }));
}
function safeText(value, fallback) { return value && value.trim() ? value.trim() : fallback; }
function refreshInvoicePreview() {
  if (!invoiceFields.invoiceNumber) return;
  const items = collectItems();
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const discountRate = Math.min(100, Math.max(0, Number(invoiceFields.discountRate.value) || 0));
  const discount = subtotal * discountRate / 100;
  const delivery = Math.max(0, Number(invoiceFields.deliveryFee.value) || 0);
  const vatRate = Math.min(100, Math.max(0, Number(invoiceFields.vatRate.value) || 0));
  const vat = Math.max(0, subtotal - discount + delivery) * vatRate / 100;
  const grandTotal = Math.max(0, subtotal - discount + delivery + vat);
  const amountPaid = Math.max(0, Number(invoiceFields.amountPaid.value) || 0);
  const balance = Math.max(0, grandTotal - amountPaid);
  const currency = invoiceFields.invoiceCurrency.value || "₦";

  document.getElementById("previewInvoiceNumber").textContent = invoiceFields.invoiceNumber.value || "—";
  document.getElementById("previewInvoiceDate").textContent = formatDate(invoiceFields.invoiceDate.value);
  document.getElementById("previewDueDate").textContent = formatDate(invoiceFields.invoiceDueDate.value);
  document.getElementById("previewCustomerName").textContent = safeText(invoiceFields.customerName.value, "Customer name");
  document.getElementById("previewCustomerPhone").textContent = safeText(invoiceFields.customerPhone.value, "Phone number");
  document.getElementById("previewCustomerEmail").textContent = safeText(invoiceFields.customerEmail.value, "Email address");
  document.getElementById("previewCustomerAddress").textContent = safeText(invoiceFields.customerAddress.value, "Billing address");
  document.getElementById("previewPaymentMethod").textContent = invoiceFields.paymentMethod.value;
  document.getElementById("previewSubtotal").textContent = formatMoney(subtotal);
  document.getElementById("previewDiscountRate").textContent = discountRate;
  document.getElementById("previewDiscount").textContent = `−${formatMoney(discount)}`;
  document.getElementById("previewDelivery").textContent = formatMoney(delivery);
  document.getElementById("previewVatRate").textContent = vatRate;
  document.getElementById("previewVat").textContent = formatMoney(vat);
  document.getElementById("previewGrandTotal").textContent = formatMoney(grandTotal);
  document.getElementById("previewAmountPaid").textContent = formatMoney(amountPaid);
  document.getElementById("previewBalanceDue").textContent = formatMoney(balance);
  document.querySelectorAll(".currency-label").forEach((node) => node.textContent = currency);

  const tbody = document.getElementById("previewItemsBody");
  tbody.replaceChildren();
  const populated = items.filter((item) => item.title || item.description || item.price > 0);
  if (!populated.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "empty-invoice-row";
    td.textContent = "Your invoice items will appear here.";
    tr.appendChild(td);
    tbody.appendChild(tr);
  } else {
    populated.forEach((item, index) => {
      const tr = document.createElement("tr");
      const values = [String(index + 1)];
      const serial = document.createElement("td"); serial.textContent = values[0]; tr.appendChild(serial);
      const icon = document.createElement("td"); icon.className = "paper-item-icon"; icon.textContent = "▣"; tr.appendChild(icon);
      const desc = document.createElement("td"); desc.className = "paper-description";
      const title = document.createElement("strong"); title.textContent = item.title || "Product / service";
      const detail = document.createElement("small"); detail.textContent = item.description || "—";
      desc.append(title, detail); tr.appendChild(desc);
      [String(item.quantity), formatMoney(item.price), formatMoney(item.quantity * item.price)].forEach((value) => {
        const td = document.createElement("td"); td.textContent = value; tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }
  const note = document.getElementById("previewNote");
  if (invoiceFields.invoiceNote.value.trim()) {
    note.hidden = false;
    note.textContent = `Note: ${invoiceFields.invoiceNote.value.trim()}`;
  } else {
    note.hidden = true;
    note.textContent = "";
  }
  const status = document.querySelector(".preview-status");
  status.textContent = invoiceFields.paymentStatus.value.toUpperCase();
  status.classList.toggle("is-paid", invoiceFields.paymentStatus.value === "Paid");
}

function setNewInvoiceDefaults() {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 14);
  invoiceFields.invoiceNumber.value = makeInvoiceNumber();
  invoiceFields.invoiceDate.value = localDateString(today);
  invoiceFields.invoiceDueDate.value = localDateString(due);
  invoiceFields.invoiceCurrency.value = "₦";
  invoiceFields.customerName.value = "";
  invoiceFields.customerPhone.value = "";
  invoiceFields.customerEmail.value = "";
  invoiceFields.customerAddress.value = "";
  invoiceFields.discountRate.value = 0;
  invoiceFields.deliveryFee.value = 0;
  invoiceFields.vatRate.value = 0;
  invoiceFields.amountPaid.value = 0;
  invoiceFields.paymentMethod.value = "Bank Transfer";
  invoiceFields.paymentStatus.value = "Unpaid";
  invoiceFields.invoiceNote.value = "";
  itemEditorList.replaceChildren();
  addInvoiceItem();
  refreshInvoicePreview();
}

invoiceFieldIds.forEach((id) => {
  const field = invoiceFields[id];
  field.addEventListener("input", refreshInvoicePreview);
  field.addEventListener("change", refreshInvoicePreview);
});
document.getElementById("addInvoiceItem").addEventListener("click", () => addInvoiceItem());
document.getElementById("backToDashboard").addEventListener("click", () => activatePage("Dashboard"));
function printInvoice() {
  refreshInvoicePreview();
  window.print();
}
document.getElementById("printInvoiceTop").addEventListener("click", printInvoice);
document.getElementById("printInvoiceBottom").addEventListener("click", printInvoice);
document.getElementById("resetInvoice").addEventListener("click", () => {
  if (confirm("Clear this invoice and start a new one?")) {
    setNewInvoiceDefaults();
    showToast("A new blank invoice is ready.");
  }
});
document.getElementById("saveInvoiceDraft").addEventListener("click", () => {
  const draft = Object.fromEntries(invoiceFieldIds.map((id) => [id, invoiceFields[id].value]));
  draft.items = collectItems();
  localStorage.setItem("lieutenant-current-invoice-draft", JSON.stringify(draft));
  showToast("Invoice draft saved on this device.");
});
function loadInvoiceDraft() {
  const raw = localStorage.getItem("lieutenant-current-invoice-draft");
  if (!raw) return false;
  try {
    const draft = JSON.parse(raw);
    invoiceFieldIds.forEach((id) => { if (draft[id] !== undefined) invoiceFields[id].value = draft[id]; });
    itemEditorList.replaceChildren();
    (draft.items && draft.items.length ? draft.items : [{}]).forEach((item) => addInvoiceItem(item));
    refreshInvoicePreview();
    return true;
  } catch (error) {
    console.warn("Saved invoice draft could not be loaded.", error);
    return false;
  }
}

setNewInvoiceDefaults();
loadInvoiceDraft();
