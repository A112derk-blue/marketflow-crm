
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow Network must load first.");
    return;
  }

  if (network.marketplaceOrdersLoaded) return;
  network.marketplaceOrdersLoaded = true;

  let activeView = "normal";
  let observer = null;
  let loading = false;

  const style = document.createElement("style");
  style.textContent = `
    .mf-orders-tab {
      border: 1px solid #444 !important;
      border-radius: 9px !important;
      padding: 9px 13px !important;
      background: #202024 !important;
      color: #ddd !important;
      cursor: pointer;
      font-weight: 700;
      margin: 3px;
    }
    .mf-orders-tab.active {
      background: #ff7200 !important;
      color: white !important;
      border-color: #ff7200 !important;
    }
    .mf-orders-panel { padding: 12px 0; }
    .mf-orders-heading {
      margin: 8px 0 5px;
      font-size: 21px;
      font-weight: 800;
    }
    .mf-orders-subtitle {
      color: #999;
      font-size: 13px;
      margin-bottom: 16px;
    }
    .mf-orders-switch {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin: 12px 0 18px;
    }
    .mf-orders-switch button,
    .mf-orders-refresh {
      padding: 10px 13px;
      border-radius: 9px;
      border: 1px solid #444;
      background: #222228;
      color: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .mf-orders-switch button.active {
      background: #ff7200;
      color: white;
      border-color: #ff7200;
    }
    .mf-order-card {
      border: 1px solid #38383e;
      background: rgba(128,128,128,.06);
      border-radius: 13px;
      padding: 15px;
      margin-bottom: 13px;
    }
    .mf-order-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .mf-order-title { font-weight: 800; font-size: 15px; }
    .mf-order-meta {
      color: #999;
      font-size: 12px;
      margin-top: 5px;
    }
    .mf-order-status {
      display: inline-block;
      padding: 5px 9px;
      border-radius: 20px;
      background: rgba(255,114,0,.13);
      color: #ffad70;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .mf-order-items {
      border-top: 1px solid #38383e;
      margin-top: 13px;
      padding-top: 10px;
    }
    .mf-order-item {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      padding: 6px 0;
    }
    .mf-order-total {
      border-top: 1px solid #38383e;
      padding-top: 11px;
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      font-weight: 800;
    }
    .mf-order-delivery {
      background: rgba(128,128,128,.09);
      border-radius: 9px;
      padding: 11px;
      margin-top: 12px;
      font-size: 13px;
      line-height: 1.6;
    }
    .mf-orders-empty,
    .mf-orders-loading,
    .mf-orders-error {
      padding: 25px 14px;
      text-align: center;
      border: 1px dashed #444;
      border-radius: 12px;
      color: #999;
      font-size: 14px;
    }
    .mf-orders-error { color: #ff9b9b; }
    .mf-orders-refresh { margin: 5px 0 14px; }
  `;
  document.head.appendChild(style);

  function overlay() {
    return network.overlay || null;
  }

  function contentElement() {
    return overlay()?.querySelector("#mfNetworkContent") || null;
  }

  function tabsElement() {
    return contentElement()?.querySelector(".mf-biz-tabs") || null;
  }

  function bodyElement() {
    return contentElement()?.querySelector("#mfBizBody") || null;
  }

  function db() {
    return network.client?.() || null;
  }

  function escapeHTML(value) {
    if (typeof network.escape === "function") {
      return network.escape(value ?? "");
    }

    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function money(value, currency = "NGN") {
    const amount = Number(value || 0);

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: currency || "NGN"
      }).format(amount);
    } catch (_) {
      return `${currency} ${amount.toFixed(2)}`;
    }
  }

  function date(value) {
    if (!value) return "Date unavailable";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "Date unavailable";
    return parsed.toLocaleString();
  }

  function statusLabel(value) {
    return String(value || "unknown").replace(/_/g, " ");
  }

  function statusHTML(value) {
    return `<span class="mf-order-status">${escapeHTML(statusLabel(value))}</span>`;
  }

  function updateTab() {
    const button = tabsElement()?.querySelector("[data-mf-orders-tab]");
    if (button) {
      button.classList.toggle("active", activeView === "orders");
    }
  }

  function addOrdersTab() {
    if (network.activeSection !== "Businesses") return;

    const tabs = tabsElement();
    if (!tabs) return;

    if (!tabs.querySelector("[data-mf-orders-tab]")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mf-orders-tab";
      button.dataset.mfOrdersTab = "true";
      button.textContent = "Orders";

      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();

        activeView = "orders";
        updateTab();
        renderOrders();
      });

      tabs.appendChild(button);
    }

    updateTab();
  }

  function watchNormalTabs() {
    const tabs = tabsElement();
    if (!tabs || tabs.dataset.mfOrdersListener) return;

    tabs.dataset.mfOrdersListener = "true";

    tabs.addEventListener("click", event => {
      if (event.target.closest("[data-biz-tab]")) {
        activeView = "normal";
      }
    }, true);
  }

  function installOrdersTab() {
    addOrdersTab();
    watchNormalTabs();
  }

  function loadingHTML() {
    return `
      <div class="mf-orders-panel">
        <div class="mf-orders-loading">Loading your orders...</div>
      </div>
    `;
  }

  function ordersShell(body) {
    return `
      <div class="mf-orders-panel">
        <div class="mf-orders-heading">Marketplace Orders</div>
        <div class="mf-orders-subtitle">
          Manage purchases and orders from your MarketFlow business.
        </div>

        <div class="mf-orders-switch">
          <button type="button" data-orders-view="purchases">
            My Purchases
          </button>
          <button type="button" data-orders-view="seller">
            Orders to Fulfil
          </button>
        </div>

        <button type="button" class="mf-orders-refresh"
          data-orders-refresh>
          Refresh orders
        </button>

        <div data-orders-content>${body}</div>
      </div>
    `;
  }

  async function currentUser() {
    const client = db();

    if (!client) {
      throw new Error("MarketFlow database connection is unavailable.");
    }

    const { data, error } = await client.auth.getUser();

    if (error) throw error;
    if (!data?.user) throw new Error("Please sign in to view orders.");

    return data.user;
  }

  async function loadPurchases(user) {
    const client = db();

    const { data: orders, error } = await client
      .from("marketplace_orders")
      .select("*")
      .eq("customer_user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    if (!orders?.length) return [];

    const orderIds = orders.map(order => order.id);

    const { data: sellerOrders, error: sellerError } = await client
      .from("marketplace_seller_orders")
      .select("*")
      .in("order_id", orderIds);

    if (sellerError) throw sellerError;

    const sellerOrderIds = (sellerOrders || []).map(order => order.id);
    let items = [];

    if (sellerOrderIds.length) {
      const result = await client
        .from("marketplace_order_items")
        .select("*")
        .in("seller_order_id", sellerOrderIds);

      if (result.error) throw result.error;
      items = result.data || [];
    }

    const paymentResult = await client
      .from("marketplace_payments")
      .select("order_id, reference, status, amount, currency, paid_at")
      .in("order_id", orderIds);

    if (paymentResult.error) throw paymentResult.error;

    const payments = paymentResult.data || [];

    return orders.map(order => ({
      ...order,
      sellerOrders: (sellerOrders || [])
        .filter(seller => seller.order_id === order.id)
        .map(seller => ({
          ...seller,
          items: items.filter(item =>
            item.seller_order_id === seller.id
          )
        })),
      payment: payments.find(payment =>
        payment.order_id === order.id
      ) || null
    }));
  }

  async function loadSellerOrders(user) {
    const client = db();

    const { data: sellerOrders, error } = await client
      .from("marketplace_seller_orders")
      .select("*")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    if (!sellerOrders?.length) return [];

    const orderIds = [...new Set(
      sellerOrders.map(order => order.order_id)
    )];

    const sellerOrderIds = sellerOrders.map(order => order.id);

    const [parentResult, itemResult] = await Promise.all([
      client
        .from("marketplace_orders")
        .select("*")
        .in("id", orderIds),

      client
        .from("marketplace_order_items")
        .select("*")
        .in("seller_order_id", sellerOrderIds)
    ]);

    if (parentResult.error) throw parentResult.error;
    if (itemResult.error) throw itemResult.error;

    return sellerOrders.map(sellerOrder => ({
      ...sellerOrder,
      parent: (parentResult.data || []).find(order =>
        order.id === sellerOrder.order_id
      ) || null,
      items: (itemResult.data || []).filter(item =>
        item.seller_order_id === sellerOrder.id
      )
    }));
  }

  function itemHTML(item) {
    return `
      <div class="mf-order-item">
        <span>
          ${escapeHTML(item.product_name)}
          × ${Number(item.quantity || 0)}
        </span>
        <strong>${money(item.line_total, "NGN")}</strong>
      </div>
    `;
  }

  function customerOrderHTML(order) {
    const sellerSections = (order.sellerOrders || []).map(seller => `
      <div class="mf-order-items">
        <strong>Seller order</strong>
        <div class="mf-order-meta">${escapeHTML(seller.id)}</div>
        <div style="margin-top:8px">
          ${seller.items.map(itemHTML).join("") ||
            '<div class="mf-order-meta">No item details found.</div>'}
        </div>
        <div class="mf-order-total">
          <span>Seller order total</span>
          <span>${money(seller.subtotal, order.currency)}</span>
        </div>
        <div class="mf-order-meta">
          Fulfilment: ${escapeHTML(statusLabel(seller.status))}
        </div>
      </div>
    `).join("");

    const payment = order.payment
      ? `
        <div class="mf-order-meta">
          Payment: ${escapeHTML(statusLabel(order.payment.status))}
        </div>
        <div class="mf-order-meta">
          Reference: ${escapeHTML(order.payment.reference)}
        </div>
      `
      : "";

    return `
      <article class="mf-order-card">
        <div class="mf-order-top">
          <div>
            <div class="mf-order-title">
              Order ${escapeHTML(order.id.slice(0, 8).toUpperCase())}
            </div>
            <div class="mf-order-meta">${date(order.created_at)}</div>
          </div>
          ${statusHTML(order.status)}
        </div>

        ${payment}
        ${sellerSections}

        <div class="mf-order-total">
          <span>Order total</span>
          <span>${money(order.grand_total, order.currency)}</span>
        </div>
      </article>
    `;
  }

  function sellerOrderHTML(order) {
    const parent = order.parent || {};
    const delivery = parent.delivery_details || {};

    const deliveryHTML = parent.id ? `
      <div class="mf-order-delivery">
        <strong>Customer delivery details</strong><br>
        ${escapeHTML(parent.customer_name || "Customer")}<br>
        ${escapeHTML(parent.customer_phone || "")}<br>
        ${escapeHTML(parent.customer_email || "")}<br>
        ${escapeHTML(delivery.address || "")}<br>
        ${escapeHTML(delivery.city || "")},
        ${escapeHTML(delivery.state || "")},
        ${escapeHTML(delivery.country || "")}
        ${delivery.instructions
          ? `<br>Instructions: ${escapeHTML(delivery.instructions)}`
          : ""}
      </div>
    ` : "";

    return `
      <article class="mf-order-card">
        <div class="mf-order-top">
          <div>
            <div class="mf-order-title">
              Seller order ${escapeHTML(order.id.slice(0, 8).toUpperCase())}
            </div>
            <div class="mf-order-meta">${date(order.created_at)}</div>
            <div class="mf-order-meta">
              Main order: ${escapeHTML(order.order_id.slice(0, 8).toUpperCase())}
            </div>
          </div>
          ${statusHTML(order.status)}
        </div>

        <div class="mf-order-items">
          ${order.items.map(itemHTML).join("") ||
            '<div class="mf-order-meta">No item details found.</div>'}
        </div>

        <div class="mf-order-total">
          <span>Customer items subtotal</span>
          <span>${money(order.subtotal, order.currency)}</span>
        </div>

        <div class="mf-order-meta">
          Your expected seller amount:
          ${money(order.seller_amount, order.currency)}
        </div>

        ${deliveryHTML}
      </article>
    `;
  }

  async function renderOrders(view) {
    if (loading) return;

    const body = bodyElement();
    if (!body) return;

    loading = true;
    activeView = "orders";
    updateTab();

    body.dataset.mfOrdersRendered = "true";
    body.innerHTML = ordersShell(loadingHTML());

    const content = body.querySelector("[data-orders-content]");

    try {
      const user = await currentUser();

      const selectedView =
        view || body.dataset.mfOrdersView || "purchases";

      body.dataset.mfOrdersView = selectedView;

      if (selectedView === "seller") {
        const orders = await loadSellerOrders(user);

        content.innerHTML = orders.length
          ? orders.map(sellerOrderHTML).join("")
          : '<div class="mf-orders-empty">You have no incoming orders yet.</div>';
      } else {
        const orders = await loadPurchases(user);

        content.innerHTML = orders.length
          ? orders.map(customerOrderHTML).join("")
          : '<div class="mf-orders-empty">You have not purchased anything yet.</div>';
      }

      body.querySelectorAll("[data-orders-view]").forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.ordersView === selectedView
        );

        button.addEventListener("click", () => {
          renderOrders(button.dataset.ordersView);
        });
      });

      body.querySelector("[data-orders-refresh]")?.addEventListener(
        "click",
        () => renderOrders(selectedView)
      );

    } catch (error) {
      console.error("MarketFlow Orders error:", error);

      content.innerHTML = `
        <div class="mf-orders-error">
          ${escapeHTML(error.message || "Could not load orders.")}
        </div>
      `;

      body.querySelector("[data-orders-refresh]")?.addEventListener(
        "click",
        () => renderOrders(view)
      );
    } finally {
      loading = false;
    }
  }

  // Attach the Orders tab after the Businesses section is rendered.
  function hookNetworkRender() {
    if (typeof network.render !== "function") return;
    if (network.marketplaceOrdersRenderHooked) return;

    network.marketplaceOrdersRenderHooked = true;

    const originalRender = network.render;

    network.render = function (...args) {
      const result = originalRender.apply(this, args);

      const attach = () => {
        if (network.activeSection === "Businesses") {
          installOrdersTab();

          if (activeView === "orders") {
            const body = bodyElement();

            if (body && body.dataset.mfOrdersRendered !== "true") {
              renderOrders();
            }
          }
        }
      };

      if (result && typeof result.then === "function") {
        return result.then(value => {
          attach();
          return value;
        });
      }

      attach();
      return result;
    };
  }

  function observeBusinesses() {
    if (!document.body) return;

    hookNetworkRender();
    installOrdersTab();

    if (observer) return;

    observer = new MutationObserver(() => {
      if (network.activeSection === "Businesses") {
        installOrdersTab();

        if (activeView === "orders") {
          const body = bodyElement();

          if (body && body.dataset.mfOrdersRendered !== "true") {
            renderOrders();
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeBusinesses, {
      once: true
    });
  } else {
    observeBusinesses();
  }

  console.info("MarketFlow Marketplace Orders extension loaded.");
})();
