
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network || network.businessContactExtensionLoaded) return;
  network.businessContactExtensionLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    .mf-seller-panel {
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      margin-top:12px;
      padding:12px;
      border:1px solid rgba(128,128,128,.2);
      border-radius:12px;
      background:rgba(128,128,128,.05);
    }
    .mf-seller-info {
      min-width:0;
      flex:1;
    }
    .mf-seller-name {
      font-weight:700;
      font-size:13px;
    }
    .mf-seller-meta {
      margin-top:4px;
      font-size:12px;
      opacity:.7;
    }
    .mf-contact-seller {
      border:0;
      border-radius:9px;
      padding:10px 14px;
      background:#FF7200;
      color:#fff;
      font-weight:700;
      cursor:pointer;
    }
    .mf-contact-seller:hover {
      filter:brightness(1.08);
    }
  `;
  document.head.appendChild(style);

  const client = () => network.client();

  const escapeHTML = value =>
    String(value || "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const sellerCache = new Map();

  async function getSeller(ownerId, businessId) {
    const key = businessId || ownerId;
    if (!key) return null;
    if (sellerCache.has(key)) return sellerCache.get(key);

    let business = null;
    let profile = null;

    if (businessId) {
      const result = await client()
        .from("businesses")
        .select("id,name,owner_id,industry,location,description,website")
        .eq("id", businessId)
        .maybeSingle();

      if (result.error) throw result.error;
      business = result.data;
      ownerId = business?.owner_id || ownerId;
    }

    if (ownerId) {
      const result = await client()
        .from("business_profiles")
        .select("business_name,industry,location,description,visibility")
        .eq("user_id", ownerId)
        .maybeSingle();

      if (result.error) throw result.error;
      profile = result.data;
    }

    const seller = {
      ownerId,
      name: profile?.business_name || business?.name || "Business seller",
      industry: profile?.industry || business?.industry || "",
      location: profile?.location || business?.location || ""
    };

    sellerCache.set(key, seller);
    return seller;
  }

  function sellerPanel(seller) {
    if (!seller?.ownerId) return "";

    const details = [seller.industry, seller.location]
      .filter(Boolean)
      .map(escapeHTML)
      .join(" · ");

    return `
      <div class="mf-seller-panel">
        <div class="mf-seller-info">
          <div class="mf-seller-name">
            ${escapeHTML(seller.name)}
          </div>
          ${details ? `<div class="mf-seller-meta">${details}</div>` : ""}
        </div>
        <button
          type="button"
          class="mf-contact-seller"
          data-contact-seller="${escapeHTML(seller.ownerId)}">
          Contact Seller
        </button>
      </div>
    `;
  }

  async function enhanceProductCard(card) {
    if (card.dataset.sellerEnhanced === "true") return;

    const productId = card.getAttribute("data-product-view");
    if (!productId) return;

    card.dataset.sellerEnhanced = "loading";

    try {
      const { data: product, error } = await client()
        .from("business_products")
        .select("owner_id,business_id")
        .eq("id", productId)
        .maybeSingle();

      if (error) throw error;
      if (!product) {
        card.dataset.sellerEnhanced = "false";
        return;
      }

      const seller = await getSeller(
        product.owner_id,
        product.business_id
      );

      if (!seller?.ownerId) {
        card.dataset.sellerEnhanced = "false";
        return;
      }

      card.insertAdjacentHTML("beforeend", sellerPanel(seller));
      card.dataset.sellerEnhanced = "true";
    } catch (error) {
      console.error("MarketFlow seller information:", error);
      card.dataset.sellerEnhanced = "false";
    }
  }

  async function enhanceBusinessCard(card) {
    if (card.dataset.sellerEnhanced === "true") return;

    const businessId = card.getAttribute("data-business-view");
    if (!businessId) return;

    card.dataset.sellerEnhanced = "loading";

    try {
      const seller = await getSeller(null, businessId);

      if (!seller?.ownerId) {
        card.dataset.sellerEnhanced = "false";
        return;
      }

      card.insertAdjacentHTML("beforeend", sellerPanel(seller));
      card.dataset.sellerEnhanced = "true";
    } catch (error) {
      console.error("MarketFlow business seller:", error);
      card.dataset.sellerEnhanced = "false";
    }
  }

  function scanMarketplace() {
    document.querySelectorAll("[data-product-view]").forEach(card => {
      if (card.matches("article, .mf-biz-card, .mf-biz-detail")) {
        enhanceProductCard(card);
      }
    });

    document.querySelectorAll("[data-business-view]").forEach(card => {
      if (card.matches("article, .mf-biz-card")) {
        enhanceBusinessCard(card);
      }
    });
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-contact-seller]");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const ownerId = button.getAttribute("data-contact-seller");
    const currentUser = network.user?.();

    if (!currentUser) {
      alert("Please sign in to contact this seller.");
      return;
    }

    if (currentUser.id === ownerId) {
      alert("This is your own business.");
      return;
    }

    if (typeof network.openConversation === "function") {
      network.openConversation(ownerId);
    } else {
      console.error("MarketFlow messaging is not available.");
    }
  });

  const observer = new MutationObserver(scanMarketplace);

  function start() {
    scanMarketplace();

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
