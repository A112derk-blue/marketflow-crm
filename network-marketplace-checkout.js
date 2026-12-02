
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow Network must load before marketplace checkout.");
    return;
  }

  if (network.marketplaceCheckoutLoaded) return;
  network.marketplaceCheckoutLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    .mf-buy-now {
      background: #ff7200 !important;
      color: #fff !important;
      border: 0 !important;
      border-radius: 9px !important;
      padding: 11px 15px !important;
      font-weight: 800 !important;
      cursor: pointer;
      width: 100%;
      margin-top: 8px;
    }
    .mf-buy-now:disabled {
      opacity: .55;
      cursor: not-allowed;
    }
    .mf-checkout-backdrop {
      position: fixed;
      inset: 0;
      z-index: 100500;
      background: rgba(0,0,0,.82);
      display: grid;
      place-items: center;
      padding: 14px;
      overflow-y: auto;
    }
    .mf-checkout-panel {
      width: 100%;
      max-width: 490px;
      max-height: 94vh;
      overflow-y: auto;
      background: #151518;
      color: #fff;
      border: 1px solid #38383e;
      border-radius: 16px;
      padding: 19px;
      box-sizing: border-box;
    }
    .mf-checkout-panel h2 { margin: 5px 0 8px; }
    .mf-checkout-panel label {
      display: block;
      color: #ff963d;
      font-size: 13px;
      margin: 13px 0 5px;
    }
    .mf-checkout-panel input,
    .mf-checkout-panel textarea {
      display: block;
      width: 100%;
      box-sizing: border-box;
      padding: 12px;
      border-radius: 9px;
      border: 1px solid #393940;
      background: #202024;
      color: #fff;
      font: inherit;
      margin-top: 5px;
    }
    .mf-checkout-panel textarea {
      min-height: 75px;
      resize: vertical;
    }
    .mf-checkout-summary {
      background: #202024;
      padding: 12px;
      border-radius: 10px;
      margin: 14px 0;
      color: #ddd;
      font-size: 13px;
      line-height: 1.6;
    }
    .mf-checkout-actions {
      display: flex;
      gap: 9px;
      margin-top: 17px;
    }
    .mf-checkout-actions button {
      flex: 1;
      padding: 12px;
      border: 0;
      border-radius: 9px;
      font-weight: 800;
      cursor: pointer;
    }
    .mf-checkout-pay {
      background: #ff7200;
      color: #fff;
    }
    .mf-checkout-cancel {
      background: #303036;
      color: #fff;
    }
    .mf-checkout-status {
      font-size: 13px;
      color: #ffb16f;
      line-height: 1.5;
      margin-top: 12px;
      white-space: pre-wrap;
    }
    .mf-checkout-quantity {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .mf-checkout-quantity input { max-width: 110px; }
  `;

  document.head.appendChild(style);

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

  let observer = null;
  let activeProduct = null;

  function toast(message) {
    if (typeof network.toast === "function") {
      network.toast(message);
    } else {
      alert(message);
    }
  }

  function getSupabase() {
    // Support the Supabase client exposed by MarketFlow.
    return network.client?.() ||
      network.supabase ||
      window.supabaseClient ||
      null;
  }

  function addBuyButtons() {
    const body = document.querySelector("#mfBizBody");
    if (!body) return;

    // Support both the original storefront and Discover Products.
    const productButtons = body.querySelectorAll(
      "[data-product-view], [data-public-product]"
    );

    productButtons.forEach(viewButton => {
      const card = viewButton.closest(".mf-biz-card");
      if (!card || card.querySelector(".mf-buy-now")) return;

      // Do not add customer purchase buttons to the seller's own product manager.
      if (card.querySelector("[data-product-edit], [data-product-delete]")) {
        return;
      }

      const productId =
        viewButton.dataset.productView ||
        viewButton.dataset.publicProduct;

      if (!productId) return;

      const buyButton = document.createElement("button");
      buyButton.type = "button";
      buyButton.className = "mf-buy-now";
      buyButton.textContent = "Buy Now";
      buyButton.dataset.buyProduct = productId;

      buyButton.addEventListener("click", () => {
        openCheckout(productId);
      });

      const actions = card.querySelector(".mf-biz-actions");

      if (actions) {
        actions.appendChild(buyButton);
      } else {
        card.appendChild(buyButton);
      }
    });
  }

  async function getProduct(productId) {
    const sb = getSupabase();
    if (!sb) throw new Error("MarketFlow database connection is unavailable.");

    const { data, error } = await sb
      .from("business_products")
      .select(
        "id, name, description, price, discount_price, currency, quantity, status, business_id"
      )
      .eq("id", productId)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error("This product is no longer available.");

    return data;
  }

  async function openCheckout(productId) {
    if (document.querySelector(".mf-checkout-backdrop")) return;

    const sb = getSupabase();

    if (!sb) {
      toast("MarketFlow database connection is unavailable.");
      return;
    }

    try {
      const { data: sessionData, error: sessionError } =
        await sb.auth.getSession();

      if (sessionError) throw sessionError;

      if (!sessionData?.session) {
        toast("Please sign in before making a purchase.");
        return;
      }

      const product = await getProduct(productId);

      if (Number(product.quantity) < 1) {
        toast("Sorry, this product is out of stock.");
        return;
      }

      renderCheckout(product, sessionData.session.user.email || "");
    } catch (error) {
      console.error("Could not open checkout:", error);
      toast(error.message || "Could not open checkout.");
    }
  }

  function closeCheckout() {
    document.querySelector(".mf-checkout-backdrop")?.remove();
    activeProduct = null;
  }

  function renderCheckout(product, email) {
    closeCheckout();
    activeProduct = product;

    const backdrop = document.createElement("div");
    backdrop.className = "mf-checkout-backdrop";

    backdrop.innerHTML = `
      <section class="mf-checkout-panel" role="dialog"
        aria-modal="true" aria-label="Marketplace checkout">

        <button type="button" class="mf-checkout-cancel"
          id="mfCheckoutClose" style="float:right">Close</button>

        <h2>Complete your order</h2>
        <p style="color:#aaa;font-size:13px">
          Enter your delivery details to continue to secure payment.
        </p>

        <div class="mf-checkout-summary">
          <strong>${esc(product.name)}</strong><br>
          Available quantity: ${Number(product.quantity)}<br>
          Currency: ${esc(product.currency || "NGN")}<br>
          Final pricing will be confirmed securely at checkout.
        </div>

        <form id="mfMarketplaceCheckoutForm">
          <label for="mfCheckoutName">Full name *</label>
          <input id="mfCheckoutName" maxlength="150"
            autocomplete="name" required>

          <label for="mfCheckoutEmail">Email address *</label>
          <input id="mfCheckoutEmail" type="email"
            maxlength="254" autocomplete="email"
            value="${esc(email)}" required>

          <label for="mfCheckoutPhone">Phone number *</label>
          <input id="mfCheckoutPhone" type="tel"
            maxlength="30" autocomplete="tel" required>

          <label for="mfCheckoutQuantity">Quantity *</label>
          <div class="mf-checkout-quantity">
            <input id="mfCheckoutQuantity" type="number"
              min="1" max="${Number(product.quantity)}"
              step="1" value="1" required>
            <span style="font-size:12px;color:#aaa">
              Maximum ${Number(product.quantity)}
            </span>
          </div>

          <label for="mfCheckoutAddress">Delivery address *</label>
          <textarea id="mfCheckoutAddress"
            maxlength="1000" autocomplete="street-address"
            required></textarea>

          <label for="mfCheckoutCity">City *</label>
          <input id="mfCheckoutCity" maxlength="100" required>

          <label for="mfCheckoutState">State *</label>
          <input id="mfCheckoutState" maxlength="100" required>

          <label for="mfCheckoutCountry">Country *</label>
          <input id="mfCheckoutCountry" maxlength="100"
            value="Nigeria" required>

          <label for="mfCheckoutInstructions">
            Delivery instructions (optional)
          </label>
          <textarea id="mfCheckoutInstructions" maxlength="500"></textarea>

          <div class="mf-checkout-summary">
            Payment is processed securely by Paystack.
            Available payment methods depend on your Paystack configuration.
          </div>

          <p id="mfCheckoutStatus" class="mf-checkout-status"></p>

          <div class="mf-checkout-actions">
            <button type="button" class="mf-checkout-cancel"
              id="mfCheckoutCancel">Cancel</button>
            <button type="submit" class="mf-checkout-pay"
              id="mfCheckoutSubmit">Continue to payment</button>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(backdrop);

    backdrop.querySelector("#mfCheckoutClose").onclick = closeCheckout;
    backdrop.querySelector("#mfCheckoutCancel").onclick = closeCheckout;

    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closeCheckout();
    });

    backdrop.querySelector("#mfMarketplaceCheckoutForm").onsubmit =
      submitCheckout;
  }

  async function submitCheckout(event) {
    event.preventDefault();

    const backdrop = document.querySelector(".mf-checkout-backdrop");
    if (!backdrop || !activeProduct) return;

    const sb = getSupabase();
    if (!sb) return;

    const get = id => backdrop.querySelector("#" + id);

    const name = get("mfCheckoutName").value.trim();
    const email = get("mfCheckoutEmail").value.trim();
    const phone = get("mfCheckoutPhone").value.trim();
    const quantity = Number(get("mfCheckoutQuantity").value);
    const address = get("mfCheckoutAddress").value.trim();
    const city = get("mfCheckoutCity").value.trim();
    const state = get("mfCheckoutState").value.trim();
    const country = get("mfCheckoutCountry").value.trim();
    const instructions = get("mfCheckoutInstructions").value.trim();

    const status = get("mfCheckoutStatus");
    const button = get("mfCheckoutSubmit");

    if (!name || !email || !phone || !address ||
        !city || !state || !country) {
      status.textContent = "Please complete all required fields.";
      return;
    }

    if (!Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > Number(activeProduct.quantity)) {
      status.textContent = "Please enter a valid available quantity.";
      return;
    }

    button.disabled = true;
    button.textContent = "Preparing secure checkout...";
    status.textContent = "Connecting to MarketFlow payment services...";

    try {
      const { data: sessionData, error: sessionError } =
        await sb.auth.getSession();

      if (sessionError) throw sessionError;

      if (!sessionData?.session?.access_token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const payload = {
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        delivery_details: {
          address,
          city,
          state,
          country,
          instructions
        },
        items: [{
          product_id: activeProduct.id,
          quantity
        }]
      };

      const { data, error } = await sb.functions.invoke(
        "create-marketplace-checkout",
        { body: payload }
      );

      if (error) {
        let message = error.message || "Could not start checkout.";

        if (error.context && typeof error.context.json === "function") {
          try {
            const details = await error.context.json();
            if (details?.error) message = details.error;
          } catch (_) {}
        }

        throw new Error(message);
      }

      if (data?.error) throw new Error(data.error);

      const paymentUrl = data?.authorization_url;
      if (!paymentUrl) {
        throw new Error("Paystack did not return a checkout link.");
      }

      const parsedUrl = new URL(paymentUrl);

      if (
        parsedUrl.protocol !== "https:" ||
        !parsedUrl.hostname.endsWith("paystack.com")
      ) {
        throw new Error("The payment link could not be validated.");
      }

      status.textContent = "Opening secure Paystack checkout...";
      window.location.assign(parsedUrl.href);

    } catch (error) {
      console.error("Marketplace checkout failed:", error);
      status.textContent = error.message ||
        "Something went wrong. Please try again.";

      button.disabled = false;
      button.textContent = "Continue to payment";
    }
  }

  function startObserver() {
    if (observer || !document.body) return;

    observer = new MutationObserver(() => addBuyButtons());

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    addBuyButtons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver, {
      once: true
    });
  } else {
    startObserver();
  }

  console.info("MarketFlow Marketplace Checkout extension loaded.");
})();
