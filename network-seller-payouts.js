
(function () {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow Seller Payouts: Network is unavailable.");
    return;
  }

  const STYLE_ID = "mf-seller-payouts-style";
  let businesses = [];
  let selectedBusinessId = "";
  let payoutRecord = null;
  let banks = [];
  let loading = false;
  let bankLoading = false;
  let registering = false;
  let verifying = false;
  let notice = null;

  function client() {
    return network.client();
  }

  function user() {
    return network.user();
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function styles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .mf-payout-page {
        width: 100%;
        max-width: 1050px;
        margin: 0 auto;
        padding: 22px 16px 45px;
        color: var(--mf-text, #171717);
      }
      .mf-payout-top {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        margin-bottom:24px;
        flex-wrap:wrap;
      }
      .mf-payout-back {
        border:1px solid #dedede;
        background:transparent;
        color:inherit;
        border-radius:10px;
        padding:10px 14px;
        font-weight:600;
        cursor:pointer;
      }
      .mf-payout-heading {
        margin:0;
        font-size:25px;
        font-weight:800;
      }
      .mf-payout-subtitle {
        color:#777;
        font-size:14px;
        line-height:1.6;
        margin:7px 0 0;
      }
      .mf-payout-card {
        background:var(--mf-card, #fff);
        border:1px solid var(--mf-border, #e8e8e8);
        border-radius:16px;
        padding:20px;
        margin:16px 0;
        box-shadow:0 3px 15px rgba(0,0,0,.035);
      }
      .mf-payout-card h3 {
        margin:0 0 8px;
        font-size:17px;
      }
      .mf-payout-muted {
        color:#777;
        font-size:13px;
        line-height:1.6;
      }
      .mf-payout-field {
        display:flex;
        flex-direction:column;
        gap:7px;
        margin:17px 0;
      }
      .mf-payout-field label {
        font-size:13px;
        font-weight:700;
      }
      .mf-payout-field input,
      .mf-payout-field select {
        width:100%;
        min-height:46px;
        border:1px solid #dcdcdc;
        border-radius:10px;
        padding:11px 12px;
        background:var(--mf-input-bg, #fff);
        color:inherit;
        font:inherit;
        outline:none;
      }
      .mf-payout-field input:focus,
      .mf-payout-field select:focus {
        border-color:#ff7200;
        box-shadow:0 0 0 3px rgba(255,114,0,.10);
      }
      .mf-payout-button {
        border:0;
        border-radius:10px;
        padding:12px 17px;
        background:#ff7200;
        color:#fff;
        font-weight:750;
        cursor:pointer;
        min-height:44px;
      }
      .mf-payout-button:disabled {
        opacity:.55;
        cursor:not-allowed;
      }
      .mf-payout-button.secondary {
        color:inherit;
        background:transparent;
        border:1px solid #ddd;
      }
      .mf-payout-warning {
        background:#fff6ed;
        border:1px solid #ffd9b8;
        color:#81420d;
        border-radius:11px;
        padding:13px;
        font-size:13px;
        line-height:1.65;
        margin:16px 0;
      }
      .mf-payout-notice {
        padding:13px 15px;
        border-radius:10px;
        margin:15px 0;
        font-size:13px;
        line-height:1.6;
      }
      .mf-payout-notice.success {
        background:#eaf8ef;
        color:#176b35;
      }
      .mf-payout-notice.error {
        background:#fff0f0;
        color:#a32626;
      }
      .mf-payout-notice.info {
        background:#f1f5fb;
        color:#34506e;
      }
      .mf-payout-status {
        display:inline-block;
        padding:6px 10px;
        border-radius:30px;
        font-size:12px;
        font-weight:800;
        text-transform:capitalize;
      }
      .mf-payout-status.verified {
        background:#e5f7eb;
        color:#18713a;
      }
      .mf-payout-status.pending {
        background:#fff2dc;
        color:#93600c;
      }
      .mf-payout-status.disabled {
        background:#fce8e8;
        color:#a32626;
      }
      .mf-payout-detail {
        display:flex;
        justify-content:space-between;
        gap:15px;
        padding:13px 0;
        border-bottom:1px solid #eee;
        font-size:14px;
      }
      .mf-payout-detail:last-child {
        border-bottom:0;
      }
      .mf-payout-detail span:first-child {
        color:#777;
      }
      .mf-payout-detail strong {
        text-align:right;
        overflow-wrap:anywhere;
      }
      .mf-payout-actions {
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        margin-top:18px;
      }
      .mf-payout-empty {
        text-align:center;
        padding:35px 15px;
        color:#777;
      }
      .mf-payout-loading {
        padding:35px 15px;
        text-align:center;
        color:#777;
      }
      .mf-payout-tabs {
        display:flex;
        gap:8px;
        flex-wrap:wrap;
        margin:0 0 18px;
      }
      .mf-payout-tabs button {
        border:1px solid #ddd;
        border-radius:9px;
        background:transparent;
        padding:9px 12px;
        color:inherit;
        cursor:pointer;
        font-weight:650;
      }
      .mf-payout-tabs button.active {
        border-color:#ff7200;
        color:#ff7200;
        background:rgba(255,114,0,.07);
      }
      @media(max-width:600px) {
        .mf-payout-page { padding:16px 12px 35px; }
        .mf-payout-card { padding:16px; }
        .mf-payout-heading { font-size:22px; }
        .mf-payout-detail { font-size:13px; }
      }
    `;

    document.head.appendChild(style);
  }

  function showNotice(message, type = "info") {
    notice = { message, type };
  }

  function noticeHTML() {
    if (!notice) return "";
    return `<div class="mf-payout-notice ${notice.type}">
      ${escapeHTML(notice.message)}
    </div>`;
  }

  async function loadBusinesses() {
    const sb = client();
    const currentUser = user();

    if (!sb || !currentUser) {
      businesses = [];
      return;
    }

    const { data, error } = await sb
      .from("businesses")
      .select("id,name")
      .eq("owner_id", currentUser.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    businesses = data || [];

    if (!businesses.some(item => item.id === selectedBusinessId)) {
      selectedBusinessId = businesses[0]?.id || "";
    }
  }

  async function loadPayoutRecord() {
    const sb = client();

    payoutRecord = null;

    if (!sb || !selectedBusinessId) return;

    const { data, error } = await sb
      .from("business_payment_accounts")
      .select(
        "id,provider,paystack_subaccount_code,bank_name,account_name,account_last4,status,created_at,updated_at"
      )
      .eq("business_id", selectedBusinessId)
      .maybeSingle();

    if (error) throw error;

    payoutRecord = data || null;
  }

  async function loadBanks() {
    if (banks.length) return;

    bankLoading = true;
    renderPage();

    try {
      const sb = client();
      const { data, error } = await sb.functions.invoke(
        "list-nigerian-banks",
        { body: {} }
      );

      if (error) throw await functionError(error);

      if (!data?.success || !Array.isArray(data.banks)) {
        throw new Error(data?.error || "Could not load the bank list.");
      }

      banks = data.banks;
    } catch (error) {
      showNotice(error.message || "Unable to load supported banks.", "error");
    } finally {
      bankLoading = false;
      renderPage();
    }
  }

  async function functionError(error) {
    let message = error?.message || "The request could not be completed.";

    try {
      if (error?.context && typeof error.context.json === "function") {
        const body = await error.context.json();
        message = body?.error || body?.message || message;
      }
    } catch (_) {}

    return new Error(message);
  }

  function businessSelectorHTML() {
    if (businesses.length <= 1) {
      return `<div class="mf-payout-field">
        <label>Business</label>
        <input value="${escapeHTML(businesses[0]?.name || "")}" disabled>
      </div>`;
    }

    return `<div class="mf-payout-field">
      <label for="mfPayoutBusiness">Choose a business</label>
      <select id="mfPayoutBusiness">
        ${businesses.map(item => `
          <option value="${escapeHTML(item.id)}"
            ${item.id === selectedBusinessId ? "selected" : ""}>
            ${escapeHTML(item.name)}
          </option>
        `).join("")}
      </select>
    </div>`;
  }

  function statusHTML(status) {
    const value = String(status || "pending").toLowerCase();
    const safeClass = ["verified", "pending", "disabled"].includes(value)
      ? value
      : "pending";

    return `<span class="mf-payout-status ${safeClass}">
      ${escapeHTML(value)}
    </span>`;
  }

  function registrationHTML() {
    return `
      <div class="mf-payout-card">
        <h3>Register your payout account</h3>
        <p class="mf-payout-muted">
          Add the Nigerian bank account where payments for this business
          should be settled.
        </p>

        ${bankLoading
          ? `<div class="mf-payout-loading">Loading supported banks...</div>`
          : `
            <form id="mfPayoutForm">
              <div class="mf-payout-field">
                <label for="mfPayoutBank">Bank</label>
                <select id="mfPayoutBank" required>
                  <option value="">Select your bank</option>
                  ${banks.map(bank => `
                    <option value="${escapeHTML(bank.code)}"
                      data-bank-name="${escapeHTML(bank.name)}">
                      ${escapeHTML(bank.name)}
                    </option>
                  `).join("")}
                </select>
              </div>

              <div class="mf-payout-field">
                <label for="mfPayoutAccount">Account number</label>
                <input
                  id="mfPayoutAccount"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  maxlength="10"
                  minlength="10"
                  pattern="[0-9]{10}"
                  placeholder="Enter your 10-digit account number"
                  required
                >
              </div>

              <div class="mf-payout-warning">
                <strong>Important — live Paystack registration</strong><br>
                Submitting this form sends your bank details securely to
                Paystack to verify the account and create a real seller
                subaccount. MarketFlow stores the bank name, verified account
                name, bank code, last four digits and Paystack subaccount
                reference. Your full account number is not stored in the
                MarketFlow database.
              </div>

              <button class="mf-payout-button" type="submit"
                ${registering ? "disabled" : ""}>
                ${registering ? "Registering..." : "Register payout account"}
              </button>
            </form>
          `}
      </div>
    `;
  }

  function existingPayoutHTML() {
    const record = payoutRecord;
    const hasCode = !!record.paystack_subaccount_code;
    const status = String(record.status || "pending").toLowerCase();

    return `
      <div class="mf-payout-card">
        <h3>Seller payout account</h3>
        <p class="mf-payout-muted">
          This is the payout account currently registered for this business.
        </p>

        <div class="mf-payout-detail">
          <span>Bank</span>
          <strong>${escapeHTML(record.bank_name || "Not available")}</strong>
        </div>
        <div class="mf-payout-detail">
          <span>Account name</span>
          <strong>${escapeHTML(record.account_name || "Pending verification")}</strong>
        </div>
        <div class="mf-payout-detail">
          <span>Account number</span>
          <strong>${record.account_last4
            ? `•••• •••• ${escapeHTML(record.account_last4)}`
            : "Not available"}</strong>
        </div>
        <div class="mf-payout-detail">
          <span>Provider</span>
          <strong>${escapeHTML(record.provider || "Paystack")}</strong>
        </div>
        <div class="mf-payout-detail">
          <span>Verification status</span>
          <strong>${statusHTML(status)}</strong>
        </div>

        ${!hasCode
          ? `<div class="mf-payout-warning">
              Your registration is still being processed. A Paystack
              subaccount reference has not been saved yet. Please contact
              MarketFlow support before trying to register another account.
            </div>`
          : status === "disabled"
            ? `<div class="mf-payout-warning">
                This payout account is disabled. Contact MarketFlow support
                for assistance.
              </div>`
            : `
              <div class="mf-payout-actions">
                <button class="mf-payout-button" id="mfPayoutVerify"
                  ${verifying ? "disabled" : ""}>
                  ${verifying ? "Checking..." : "Check verification"}
                </button>
              </div>
            `
        }
      </div>
    `;
  }

  function renderPage() {
    styles();

    const overlay = network.overlay;
    if (!overlay) return;

    let content = overlay.querySelector("#mfNetworkContent");

    if (!content) {
      content = overlay;
    }

    const selectedBusiness = businesses.find(
      item => item.id === selectedBusinessId
    );

    content.innerHTML = `
      <div class="mf-payout-page">
        <div class="mf-payout-top">
          <div>
            <h2 class="mf-payout-heading">Seller Payouts</h2>
            <p class="mf-payout-subtitle">
              Manage where your MarketFlow business receives seller payments.
            </p>
          </div>
          <button class="mf-payout-back" id="mfPayoutBack">
            ← Back to Businesses
          </button>
        </div>

        ${noticeHTML()}

        ${businesses.length > 1 || businesses.length === 1
          ? `<div class="mf-payout-card">
              ${businessSelectorHTML()}
              <p class="mf-payout-muted">
                Payout account for
                <strong>${escapeHTML(selectedBusiness?.name || "")}</strong>
              </p>
            </div>`
          : ""
        }

        ${loading
          ? `<div class="mf-payout-loading">Loading payout information...</div>`
          : !businesses.length
            ? `<div class="mf-payout-card mf-payout-empty">
                No business profile was found for your account.
              </div>`
            : payoutRecord
              ? existingPayoutHTML()
              : registrationHTML()
        }
      </div>
    `;

    content.querySelector("#mfPayoutBack")?.addEventListener("click", () => {
      network.navigate("Businesses");
    });

    content.querySelector("#mfPayoutBusiness")?.addEventListener("change", async event => {
      selectedBusinessId = event.target.value;
      notice = null;
      await refreshPayoutPage();
    });

    content.querySelector("#mfPayoutForm")?.addEventListener("submit", registerPayout);

    content.querySelector("#mfPayoutVerify")?.addEventListener("click", verifyPayout);
  }

  async function refreshPayoutPage() {
    loading = true;
    renderPage();

    try {
      await loadPayoutRecord();
    } catch (error) {
      showNotice(error.message || "Could not load payout information.", "error");
    } finally {
      loading = false;
      renderPage();

      if (!payoutRecord) {
        loadBanks();
      }
    }
  }

  async function registerPayout(event) {
    event.preventDefault();

    if (registering) return;

    const bankSelect = document.getElementById("mfPayoutBank");
    const accountInput = document.getElementById("mfPayoutAccount");

    const bankCode = bankSelect?.value || "";
    const bankName = bankSelect?.selectedOptions?.[0]?.dataset?.bankName || "";
    const accountNumber = accountInput?.value?.trim() || "";

    if (!bankCode || !bankName) {
      showNotice("Please select your bank.", "error");
      renderPage();
      return;
    }

    if (!/^[0-9]{10}$/.test(accountNumber)) {
      showNotice("Enter a valid 10-digit account number.", "error");
      renderPage();
      return;
    }

    const confirmed = window.confirm(
      "You are about to register this bank account with Paystack using MarketFlow's LIVE Paystack connection. Paystack will verify the account and create a real seller subaccount. Continue?"
    );

    if (!confirmed) return;

    registering = true;
    showNotice("Submitting your payout account to Paystack...", "info");
    renderPage();

    try {
      const sb = client();

      const { data, error } = await sb.functions.invoke(
        "register-seller-payout",
        {
          body: {
            business_id: selectedBusinessId,
            bank_code: bankCode,
            bank_name: bankName,
            account_number: accountNumber
          }
        }
      );

      if (error) throw await functionError(error);

      if (!data?.success) {
        throw new Error(data?.error || data?.message || "Payout registration failed.");
      }

      showNotice(
        data.message || "Your payout account has been submitted successfully.",
        "success"
      );

      payoutRecord = null;
      await loadPayoutRecord();

    } catch (error) {
      showNotice(error.message || "Could not register your payout account.", "error");
    } finally {
      registering = false;
      renderPage();
    }
  }

  async function verifyPayout() {
    if (verifying) return;

    verifying = true;
    showNotice("Checking your account with Paystack...", "info");
    renderPage();

    try {
      const sb = client();

      const { data, error } = await sb.functions.invoke(
        "verify-seller-payout",
        {
          body: {
            business_id: selectedBusinessId
          }
        }
      );

      if (error) throw await functionError(error);

      if (!data?.success) {
        throw new Error(data?.error || data?.message || "Verification check failed.");
      }

      showNotice(
        data.message || (
          data.verified
            ? "Your payout account is verified."
            : "Your payout account is still pending verification."
        ),
        data.verified ? "success" : "info"
      );

      await loadPayoutRecord();

    } catch (error) {
      showNotice(error.message || "Could not check payout verification.", "error");
    } finally {
      verifying = false;
      renderPage();
    }
  }

  async function openPayoutsPage() {
    if (!user()) {
      showNotice("Please sign in to manage seller payouts.", "error");
      return;
    }

    loading = true;
    notice = null;

    styles();

    const overlay = network.overlay;
    if (!overlay) return;

    let content = overlay.querySelector("#mfNetworkContent");
    if (!content) content = overlay;

    content.innerHTML = `
      <div class="mf-payout-page">
        <div class="mf-payout-loading">Opening seller payouts...</div>
      </div>
    `;

    try {
      await loadBusinesses();

      if (!businesses.length) {
        loading = false;
        renderPage();
        return;
      }

      await loadPayoutRecord();

    } catch (error) {
      showNotice(error.message || "Could not load your businesses.", "error");
    } finally {
      loading = false;
      renderPage();

      if (!payoutRecord && businesses.length) {
        loadBanks();
      }
    }
  }

  function addPayoutTab() {
    if (!network.overlay || !user()) return;

    const tabs = network.overlay.querySelector(".mf-network-tabs");
    if (!tabs || tabs.querySelector('[data-mf-payout-tab="true"]')) return;

    const button = document.createElement("button");
    button.type = "button";
    button.dataset.mfPayoutTab = "true";
    button.textContent = "Seller Payouts";
    button.className = "mf-payout-nav-tab";

    button.style.cssText = `
      border:0;
      background:transparent;
      color:inherit;
      padding:10px 13px;
      font:inherit;
      font-weight:650;
      cursor:pointer;
      white-space:nowrap;
    `;

    button.addEventListener("click", () => {
      network.navigate("Seller Payouts");
    });

    tabs.appendChild(button);
  }

  const originalRender = network.render;

  network.render = async function (...args) {
    if (this.activeSection === "Seller Payouts") {
      await openPayoutsPage();
      return;
    }

    await originalRender.apply(this, args);

    try {
      const sb = client();
      const currentUser = user();

      if (!sb || !currentUser) return;

      const { data, error } = await sb
        .from("businesses")
        .select("id")
        .eq("owner_id", currentUser.id)
        .limit(1);

      if (!error && data?.length) {
        addPayoutTab();
      }
    } catch (error) {
      console.error("MarketFlow Seller Payouts tab:", error);
    }
  };

  console.log("MarketFlow Seller Payouts extension loaded.");
})();
