
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;
  if (!network || window.marketFlowStorefrontFixLoaded) return;
  window.marketFlowStorefrontFixLoaded = true;

  const client = () => network.client();

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  let currentBusinessId = null;
  let requestNumber = 0;

  function money(product) {
    const price = Number(product.discount_price ?? product.price);
    return `${escapeHTML(product.currency || "NGN")} ${price.toLocaleString()}`;
  }

  function renderProducts(products, container) {
    if (!products.length) {
      container.innerHTML = `
        <div style="padding:20px;text-align:center">
          This business hasn't listed any products yet.
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="mf-storefront-fixed-grid"
        style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px">
        ${products.map(product => {
          const image = product.image_urls?.[0];
          return `
            <article style="border:1px solid rgba(128,128,128,.25);border-radius:12px;overflow:hidden">
              ${image ? `
                <img src="${escapeHTML(image)}"
                  alt="${escapeHTML(product.name)}"
                  style="width:100%;height:160px;object-fit:cover">`
                : ""}
              <div style="padding:12px">
                <strong>${escapeHTML(product.name)}</strong>
                <p style="font-size:13px;opacity:.75">
                  ${escapeHTML(product.description || "")}
                </p>
                <div style="font-weight:800;margin-top:8px">
                  ${money(product)}
                </div>
                ${product.discount_price != null ? `
                  <small style="text-decoration:line-through;opacity:.6">
                    ${escapeHTML(product.currency || "NGN")}
                    ${Number(product.price).toLocaleString()}
                  </small>` : ""}
                <div style="font-size:12px;opacity:.7;margin-top:7px">
                  ${Number(product.quantity) > 0
                    ? "In stock"
                    : "Out of stock"}
                </div>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  async function loadStorefrontProducts(businessId) {
    const request = ++requestNumber;
    currentBusinessId = businessId;

    const container = document.querySelector("#mfBizStoreProducts");
    if (!container) return;

    container.innerHTML = `
      <div style="padding:20px;text-align:center">
        Loading business products...
      </div>`;

    try {
      const { data, error } = await client()
        .from("business_products")
        .select("*")
        .eq("business_id", businessId)
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (request !== requestNumber) return;

      const currentContainer = document.querySelector("#mfBizStoreProducts");
      if (!currentContainer || currentBusinessId !== businessId) return;

      renderProducts(data || [], currentContainer);
    } catch (error) {
      console.error("MarketFlow storefront products:", error);

      if (request === requestNumber) {
        const currentContainer = document.querySelector("#mfBizStoreProducts");
        if (currentContainer) {
          currentContainer.innerHTML = `
            <div style="padding:16px;text-align:center">
              Couldn't load this business's products. Please try again.
            </div>`;
        }
      }
    }
  }

  document.addEventListener("click", event => {
    const businessButton = event.target.closest("[data-business-view]");
    if (!businessButton) return;

    const businessId = businessButton.getAttribute("data-business-view");
    if (!businessId) return;

    // Let the existing storefront open first.
    setTimeout(() => {
      loadStorefrontProducts(businessId);
    }, 250);
  });

  console.info("MarketFlow storefront product fix loaded.");
})();
