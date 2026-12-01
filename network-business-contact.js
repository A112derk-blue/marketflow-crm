
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;
  if (!network || window.marketFlowContactBusinessLoaded) return;
  window.marketFlowContactBusinessLoaded = true;

  const escapeHTML = value =>
    String(value || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    }[c]));

  const style = document.createElement("style");
  style.textContent = `
    .mf-contact-business-panel {
      margin-top:18px;
      padding:15px;
      border:1px solid #38383f;
      border-radius:12px;
      background:#19191d;
    }
    .mf-contact-business-panel strong {
      display:block;
      margin-bottom:5px;
      color:#fff;
      font-size:14px;
    }
    .mf-contact-business-panel p {
      margin:0 0 12px;
      color:#a1a1aa;
      font-size:12px;
    }
    .mf-contact-business-button {
      display:block !important;
      width:100% !important;
      min-height:44px !important;
      padding:12px 16px !important;
      border:0 !important;
      border-radius:9px !important;
      background:#FF7200 !important;
      color:#fff !important;
      font-size:14px !important;
      font-weight:800 !important;
      visibility:visible !important;
      opacity:1 !important;
      cursor:pointer !important;
    }
  `;
  document.head.appendChild(style);

  let selectedProductId = null;
  let requestNumber = 0;

  async function addContactBusiness(productId) {
    const request = ++requestNumber;
    selectedProductId = productId;

    try {
      const { data: product, error } = await network.client()
        .from("business_products")
        .select("id,owner_id,business_id")
        .eq("id", productId)
        .maybeSingle();

      if (error) throw error;
      if (!product) throw new Error("Product information unavailable.");

      const [{ data: business, error: businessError },
             { data: profile, error: profileError }] = await Promise.all([
        network.client()
          .from("businesses")
          .select("name,industry,location,owner_id")
          .eq("id", product.business_id)
          .maybeSingle(),

        network.client()
          .from("business_profiles")
          .select("business_name,industry,location")
          .eq("user_id", product.owner_id)
          .maybeSingle()
      ]);

      if (businessError) throw businessError;
      if (profileError) throw profileError;
      if (request !== requestNumber) return;

      const ownerId = product.owner_id || business?.owner_id;
      if (!ownerId) throw new Error("Business owner unavailable.");

      const name = profile?.business_name || business?.name || "Business";
      const industry = profile?.industry || business?.industry || "";
      const location = profile?.location || business?.location || "";

      const panel = document.createElement("div");
      panel.className = "mf-contact-business-panel";
      panel.innerHTML = `
        <strong>${escapeHTML(name)}</strong>
        <p>${escapeHTML([industry, location].filter(Boolean).join(" · "))}</p>
        <button type="button"
          class="mf-contact-business-button"
          data-contact-business="${escapeHTML(ownerId)}">
          Contact Business
        </button>
      `;

      const detail = document.querySelector("#mfBizBody .mf-biz-detail");
      if (!detail || selectedProductId !== productId) return;

      detail.querySelector(".mf-contact-business-panel")?.remove();
      detail.appendChild(panel);

    } catch (error) {
      console.error("MarketFlow Contact Business:", error);
    }
  }

  document.addEventListener("click", event => {
    const productButton = event.target.closest(
      "[data-public-product], [data-product-view]"
    );

    if (!productButton) return;

    const productId =
      productButton.dataset.publicProduct ||
      productButton.dataset.productView;

    if (productId) addContactBusiness(productId);
  }, true);

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-contact-business]");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const ownerId = button.dataset.contactBusiness;
    const user = network.user();

    if (!user) {
      alert("Please sign in to contact this business.");
      return;
    }

    if (user.id === ownerId) {
      alert("This is your own business.");
      return;
    }

    network.openConversation(ownerId);
  });

  console.info("MarketFlow Contact Business extension loaded.");
})();
