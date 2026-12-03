
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow Network must load before network-businesses.js");
    return;
  }

  if (network.businessesExtensionLoaded) return;
  network.businessesExtensionLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    .mf-biz-wrap{padding-bottom:30px}
    .mf-biz-tabs{display:flex;gap:8px;overflow-x:auto;margin:12px 0 18px}
    .mf-biz-tabs button{white-space:nowrap;background:#222228;color:#ddd}
    .mf-biz-tabs button.active{background:#ff7200;color:#fff}
    .mf-biz-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:13px}
    .mf-biz-card{background:#121215;border:1px solid #303036;border-radius:14px;padding:14px;min-width:0}
    .mf-biz-card img{width:100%;height:170px;object-fit:cover;border-radius:10px;background:#222228}
    .mf-biz-card h3{font-size:16px;margin:10px 0 6px}
    .mf-biz-muted{color:#a1a1aa;font-size:13px;line-height:1.5}
    .mf-biz-price{font-size:19px;font-weight:900;color:#ff963d;margin:9px 0}
    .mf-biz-old-price{text-decoration:line-through;color:#888;font-size:13px;margin-left:7px}
    .mf-biz-label{display:block;color:#ff963d;font-size:13px;margin:12px 0 5px}
    .mf-biz-form input,.mf-biz-form textarea,.mf-biz-form select,
    .mf-biz-visibility{
      width:100%;box-sizing:border-box;background:#19191d;color:#fff;
      border:1px solid #303036;border-radius:9px;padding:12px;margin:5px 0;font:inherit
    }
    .mf-biz-form textarea{min-height:90px}
    .mf-biz-form input[type=file]{padding:9px}
    .mf-biz-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .mf-biz-actions button{flex:1}
    .mf-biz-empty{text-align:center;padding:28px 12px;color:#a1a1aa;line-height:1.6}
    .mf-biz-toast{position:fixed;z-index:10020;bottom:25px;left:50%;transform:translateX(-50%);
      max-width:calc(100vw - 40px);padding:13px 18px;border-radius:11px;
      background:#222228;color:#fff;border:1px solid #ff7200;box-shadow:0 8px 28px #0009;
      font-size:13px;text-align:center}
    .mf-biz-detail{background:#121215;border:1px solid #303036;border-radius:14px;padding:16px;margin:12px 0}
    .mf-biz-detail img{width:100%;max-height:350px;object-fit:contain;border-radius:10px;background:#09090b;margin:7px 0}
    .mf-biz-stock{font-size:12px;color:#a1a1aa}
    .mf-biz-discount{display:inline-block;background:#382719;color:#ff963d;padding:5px 8px;border-radius:7px;font-size:11px;font-weight:800}
    .mf-biz-section{margin:18px 0}
    .mf-biz-business-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    @media(max-width:520px){.mf-biz-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);

  const state = {
    section: "businesses",
    businesses: [],
    products: [],
    ownBusinesses: [],
    selectedBusiness: null,
    editingProduct: null,
    search: ""
  };

  const esc = value => network.escape(value ?? "");

  const money = (value, currency) => {
    const amount = Number(value || 0);
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currency || "NGN",
        maximumFractionDigits: 2
      }).format(amount);
    } catch (_) {
      return `${currency || "NGN"} ${amount.toFixed(2)}`;
    }
  };

  function toast(message) {
    document.querySelector(".mf-biz-toast")?.remove();
    const el = document.createElement("div");
    el.className = "mf-biz-toast";
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function content() {
    return network.overlay?.querySelector("#mfNetworkContent");
  }

  function tabs() {
return `
<div class="mf-biz-tabs">
<button
data-biz-tab="businesses"
class="${state.section === "businesses" ? "active" : ""}"
title="Discover Businesses"
aria-label="Discover Businesses"
>
<svg class="mf-biz-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
<use href="#mfi-store"></use>
</svg>
<span class="mf-biz-tab-label">Discover Businesses</span>
</button>

<button  
    data-biz-tab="products"  
    class="${state.section === "products" ? "active" : ""}"  
    title="Products"  
    aria-label="Products"  
  >  
    <svg class="mf-biz-tab-icon" viewBox="0 0 24 24" aria-hidden="true">  
      <use href="#mfi-package"></use>  
    </svg>  
    <span class="mf-biz-tab-label">Products</span>  
  </button>  

  <button  
    data-biz-tab="store"  
    class="${state.section === "store" ? "active" : ""}"  
    title="My Store"  
    aria-label="My Store"  
  >  
    <svg class="mf-biz-tab-icon" viewBox="0 0 24 24" aria-hidden="true">  
      <use href="#mfi-building"></use>  
    </svg>  
    <span class="mf-biz-tab-label">My Store</span>  
  </button>  
</div>`;

}

  function shell(body) {
    const box = content();
    if (!box) return;

    box.innerHTML = `
      <div class="mf-biz-wrap">
        <h2 style="margin:8px 0">Businesses & Marketplace</h2>
        <p class="mf-network-muted">Discover businesses, explore products and grow your marketplace.</p>
        ${tabs()}
        <div id="mfBizBody">${body}</div>
      </div>`;

    box.querySelectorAll("[data-biz-tab]").forEach(button => {
      button.onclick = () => {
        state.section = button.dataset.bizTab;
        state.selectedBusiness = null;
        state.editingProduct = null;
        renderSection();
      };
    });
  }

  // PUBLIC DISCOVERY: use each business's own visibility.
  async function loadBusinesses() {
    const sb = network.client();

    const { data: businesses, error } = await sb
      .from("businesses")
      .select("*")
      .eq("visibility", "public")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const rows = businesses || [];
    const owners = [...new Set(rows.map(b => b.owner_id).filter(Boolean))];

    let profiles = [];

    if (owners.length) {
      const result = await sb
        .from("business_profiles")
        .select("*")
        .in("user_id", owners);

      if (!result.error) profiles = result.data || [];
    }

    const profileByOwner = {};
    profiles.forEach(profile => {
      profileByOwner[profile.user_id] = profile;
    });

    state.businesses = rows.map(business => ({
      ...business,
      profile: profileByOwner[business.owner_id] || null
    }));
  }

  async function loadProducts(businessIds, publicOnly = false) {
    const sb = network.client();

    if (!businessIds.length) {
      state.products = [];
      return;
    }

    let query = sb
      .from("business_products")
      .select("*")
      .in("business_id", businessIds)
      .order("created_at", { ascending: false });

    if (publicOnly) query = query.eq("status", "active");

    const { data, error } = await query;

    if (error) throw error;
    state.products = data || [];
  }

  async function loadMyBusinesses() {
    const sb = network.client();
    const user = network.user();

    if (!user) throw new Error("Please sign in again.");

    const { data, error } = await sb
      .from("businesses")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    state.ownBusinesses = data || [];
  }

  function productCard(product, owner = false) {
    const image = product.image_urls?.[0];

    const discounted =
      product.discount_price !== null &&
      product.discount_price !== undefined &&
      Number(product.discount_price) < Number(product.price);

    return `
      <article class="mf-biz-card">
        ${image
          ? `<img src="${esc(image)}" alt="${esc(product.name)}">`
          : `<div style="height:170px;background:#222228;border-radius:10px;display:grid;place-items:center;color:#888">No product image</div>`}

        <h3>${esc(product.name)}</h3>

        <div class="mf-biz-muted">
          ${esc((product.description || "").slice(0, 110))}
        </div>

        <div class="mf-biz-price">
          ${money(discounted ? product.discount_price : product.price, product.currency)}
          ${discounted
            ? `<span class="mf-biz-old-price">${money(product.price, product.currency)}</span>`
            : ""}
        </div>

        ${discounted ? `<span class="mf-biz-discount">SPECIAL PRICE</span>` : ""}

        <div class="mf-biz-stock">
          ${Number(product.quantity) > 0
            ? `${product.quantity} available`
            : "Out of stock"}
        </div>

        ${owner
          ? `<div class="mf-biz-stock">Status: ${esc(product.status)}</div>`
          : ""}

        <div class="mf-biz-actions">
          <button class="mf-orange" data-product-view="${esc(product.id)}">View product</button>

          ${owner ? `
            <button class="mf-dark" data-product-edit="${esc(product.id)}">Edit</button>
            <button class="mf-dark" data-product-delete="${esc(product.id)}">Delete</button>
          ` : ""}
        </div>
      </article>`;
  }

  function bindProductCards(container, owner = false) {
    container.querySelectorAll("[data-product-view]").forEach(button => {
      button.onclick = () => showProduct(button.dataset.productView);
    });

    if (owner) {
      container.querySelectorAll("[data-product-edit]").forEach(button => {
        button.onclick = () => productForm(button.dataset.productEdit);
      });

      container.querySelectorAll("[data-product-delete]").forEach(button => {
        button.onclick = () => deleteProduct(button.dataset.productDelete);
      });
    }
  }

  async function discoverBusinesses() {
    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    box.innerHTML = `<p class="mf-biz-muted">Loading businesses...</p>`;

    try {
      await loadBusinesses();

      box.innerHTML = `
        <input id="mfBizSearch" type="search"
          placeholder="Search businesses by name, industry or location...">
        <div id="mfBizResults" class="mf-biz-grid"></div>`;

      const search = box.querySelector("#mfBizSearch");
      search.value = state.search;

      search.oninput = () => {
        state.search = search.value;
        renderBusinessCards();
      };

      renderBusinessCards();
    } catch (error) {
      box.textContent = "Could not load businesses: " + error.message;
    }
  }

  function renderBusinessCards() {
    const box = document.querySelector("#mfBizResults");
    if (!box) return;

    const term = state.search.trim().toLowerCase();

    const items = state.businesses.filter(b => {
      const p = b.profile || {};

      return [
        b.name, b.industry, b.location, b.description,
        p.business_name, p.industry, p.location, p.description
      ].join(" ").toLowerCase().includes(term);
    });

    if (!items.length) {
      box.innerHTML = `<div class="mf-biz-empty">No public businesses found yet.</div>`;
      return;
    }

    box.innerHTML = items.map(b => `
      <article class="mf-biz-card">
        <h3>${esc(b.name || b.profile?.business_name || "Business")}</h3>
        <div class="mf-biz-muted">
          ${esc(b.industry || b.profile?.industry || "Industry not specified")}
        </div>
        <p class="mf-biz-muted">
          📍 ${esc(b.location || b.profile?.location || "Location not specified")}
        </p>
        <p class="mf-biz-muted">
          ${esc((b.description || b.profile?.description || "").slice(0, 150))}
        </p>
        <button class="mf-orange" data-business-view="${esc(b.id)}">
          Visit Storefront
        </button>
      </article>
    `).join("");

    box.querySelectorAll("[data-business-view]").forEach(button => {
      button.onclick = () => openStorefront(button.dataset.businessView);
    });
  }

  async function openStorefront(id) {
    const business = state.businesses.find(b => b.id === id);
    if (!business) return;

    state.selectedBusiness = business;

    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    box.innerHTML = `<p class="mf-biz-muted">Loading storefront...</p>`;

    try {
      await loadProducts([id], true);

      box.innerHTML = `
        <button class="mf-dark" id="mfBizBack">← Back to businesses</button>

        <div class="mf-biz-detail">
          <h2>${esc(business.name || "Business")}</h2>
          <p class="mf-biz-muted">${esc(business.industry || "")}</p>
          <p class="mf-biz-muted">📍 ${esc(business.location || "Location not specified")}</p>
          <p>${esc(business.description || "")}</p>

          ${business.website
            ? `<a href="${esc(business.website)}" target="_blank"
                rel="noopener noreferrer" style="color:#ff963d">
                Visit business website ↗
              </a>`
            : ""}
        </div>

        <h3>Products</h3>
        <div id="mfBizStoreProducts" class="mf-biz-grid"></div>`;

      box.querySelector("#mfBizBack").onclick = discoverBusinesses;

      const products = box.querySelector("#mfBizStoreProducts");

      products.innerHTML = state.products.length
        ? state.products.map(p => productCard(p)).join("")
        : `<div class="mf-biz-empty">This business hasn't listed any products yet.</div>`;

      bindProductCards(products);
    } catch (error) {
      box.textContent = "Could not open storefront: " + error.message;
    }
  }

  async function discoverProducts() {
    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    box.innerHTML = `<p class="mf-biz-muted">Loading products...</p>`;

    try {
      await loadBusinesses();
      await loadProducts(state.businesses.map(b => b.id), true);

      box.innerHTML = `
        <input id="mfProductSearch" type="search" placeholder="Search products...">
        <div id="mfProductResults" class="mf-biz-grid"></div>`;

      const search = box.querySelector("#mfProductSearch");
      search.oninput = renderPublicProducts;

      renderPublicProducts();
    } catch (error) {
      box.textContent = "Could not load products: " + error.message;
    }
  }

  function renderPublicProducts() {
    const box = document.querySelector("#mfProductResults");
    if (!box) return;

    const term = (
      box.parentElement.querySelector("#mfProductSearch")?.value || ""
    ).toLowerCase();

    const items = state.products.filter(p =>
      [p.name, p.description, p.category].join(" ").toLowerCase().includes(term)
    );

    box.innerHTML = items.length
      ? items.map(p => productCard(p)).join("")
      : `<div class="mf-biz-empty">No products match your search.</div>`;

    bindProductCards(box);
  }

  async function showProduct(id) {
    const product = state.products.find(p => p.id === id);
    if (!product) return;

    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    const images = (product.image_urls || []).map(url =>
      `<img src="${esc(url)}" alt="${esc(product.name)}">`
    ).join("");

    const discounted =
      product.discount_price !== null &&
      product.discount_price !== undefined &&
      Number(product.discount_price) < Number(product.price);

    box.innerHTML = `
      <button class="mf-dark" id="mfProductBack">← Back</button>

      <article class="mf-biz-detail">
        <h2>${esc(product.name)}</h2>
        ${images}

        ${product.video_url
          ? `<video controls playsinline
              style="width:100%;max-height:350px;margin-top:10px;border-radius:10px">
              <source src="${esc(product.video_url)}">
            </video>`
          : ""}

        <div class="mf-biz-price">
          ${money(discounted ? product.discount_price : product.price, product.currency)}
          ${discounted
            ? `<span class="mf-biz-old-price">${money(product.price, product.currency)}</span>`
            : ""}
        </div>

        <p class="mf-biz-muted">${esc(product.description || "")}</p>
        <p class="mf-biz-stock">
          ${Number(product.quantity) > 0
            ? `${product.quantity} available`
            : "Currently out of stock"}
        </p>
      </article>`;

    box.querySelector("#mfProductBack").onclick = () => renderSection();
  }

  // CHANGE ONE BUSINESS'S VISIBILITY WITHOUT CHANGING THE OTHERS.
  async function updateBusinessVisibility(id, visibility) {
    if (!["public", "private"].includes(visibility)) return;

    const sb = network.client();
    const user = network.user();

    if (!user) return toast("Please sign in again.");

    try {
      const { error } = await sb
        .from("businesses")
        .update({ visibility, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("owner_id", user.id);

      if (error) throw error;

      toast(`Business is now ${visibility}.`);
      await myStore();
    } catch (error) {
      toast("Could not change visibility: " + error.message);
    }
  }

  async function myStore() {
    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    box.innerHTML = `<p class="mf-biz-muted">Loading your businesses...</p>`;

    try {
      await loadMyBusinesses();

      if (!state.ownBusinesses.length) {
        box.innerHTML = `
          <div class="mf-biz-empty">
            <h3>No business storefront found</h3>
            <p>Create a business to start managing your storefront.</p>
          </div>`;
        return;
      }

      // Load products for ALL businesses owned by this account.
      const businessIds = state.ownBusinesses.map(b => b.id);
      await loadProducts(businessIds, false);

      box.innerHTML = state.ownBusinesses.map(business => {
        const products = state.products.filter(
          p => p.business_id === business.id
        );

        return `
          <section class="mf-biz-section" data-own-business="${esc(business.id)}">
            <div class="mf-biz-card">
              <div class="mf-biz-business-head">
                <h3>${esc(business.name)}</h3>
                <span class="mf-biz-stock">
                  ${business.visibility === "public" ? "Public storefront" : "Private storefront"}
                </span>
              </div>

              <p class="mf-biz-muted">
                ${esc(business.industry || "Industry not specified")}
              </p>

              <label class="mf-biz-label">Storefront visibility</label>
              <select class="mf-biz-visibility" data-visibility-business="${esc(business.id)}">
                <option value="public" ${business.visibility === "public" ? "selected" : ""}>
                  Public — visible in the Marketplace
                </option>
                <option value="private" ${business.visibility === "private" ? "selected" : ""}>
                  Private — hidden from the public
                </option>
              </select>

              <div class="mf-biz-actions">
                <button class="mf-orange" data-add-business-product="${esc(business.id)}">
                  ＋ Add a product
                </button>
              </div>
            </div>

            <h3>${esc(business.name)} — Product listings</h3>
            <div class="mf-biz-grid">
              ${products.length
                ? products.map(p => productCard(p, true)).join("")
                : `<div class="mf-biz-empty">This business hasn't listed any products yet.</div>`}
            </div>
          </section>`;
      }).join("");

      box.querySelectorAll("[data-add-business-product]").forEach(button => {
        button.onclick = () => productForm(null, button.dataset.addBusinessProduct);
      });

      box.querySelectorAll("[data-visibility-business]").forEach(select => {
        select.onchange = () => updateBusinessVisibility(
          select.dataset.visibilityBusiness,
          select.value
        );
      });

      box.querySelectorAll("[data-product-view]").forEach(button => {
        button.onclick = () => showProduct(button.dataset.productView);
      });

      box.querySelectorAll("[data-product-edit]").forEach(button => {
        button.onclick = () => productForm(button.dataset.productEdit);
      });

      box.querySelectorAll("[data-product-delete]").forEach(button => {
        button.onclick = () => deleteProduct(button.dataset.productDelete);
      });

    } catch (error) {
      box.textContent = "Could not load your businesses: " + error.message;
    }
  }

  function productForm(id = null, businessId = null) {
    const product = id
      ? state.products.find(p => p.id === id)
      : null;

    const targetBusinessId = businessId || product?.business_id;

    const business = state.ownBusinesses.find(
      b => b.id === targetBusinessId
    );

    if (!business) {
      return toast("Select a business before adding a product.");
    }

    state.editingProduct = id;

    const box = document.querySelector("#mfBizBody");
    if (!box) return;

    box.innerHTML = `
      <div class="mf-biz-card mf-biz-form">
        <button class="mf-dark" id="mfProductFormBack">← Back to store</button>

        <h3>${product ? "Edit product" : "Add a product"}</h3>
        <p class="mf-biz-muted">Business: ${esc(business.name)}</p>

        <form id="mfProductForm">
          <label class="mf-biz-label">Product name *</label>
          <input id="mfProductName" maxlength="150" required value="${esc(product?.name || "")}">

          <label class="mf-biz-label">Description</label>
          <textarea id="mfProductDescription" maxlength="5000">${esc(product?.description || "")}</textarea>

          <label class="mf-biz-label">Category</label>
          <input id="mfProductCategory" maxlength="100" value="${esc(product?.category || "")}">

          <label class="mf-biz-label">Price *</label>
          <input id="mfProductPrice" type="number" min="0" step="0.01" required value="${product?.price ?? ""}">

          <label class="mf-biz-label">Discounted price (optional)</label>
          <input id="mfProductDiscount" type="number" min="0" step="0.01" value="${product?.discount_price ?? ""}">

          <label class="mf-biz-label">Currency</label>
          <select id="mfProductCurrency">
            ${["NGN","USD","GBP","EUR","GHS","KES","ZAR"].map(c =>
              `<option value="${c}" ${(product?.currency || "NGN") === c ? "selected" : ""}>${c}</option>`
            ).join("")}
          </select>

          <label class="mf-biz-label">Available quantity *</label>
          <input id="mfProductQuantity" type="number" min="0" step="1" required value="${product?.quantity ?? 0}">

          <label class="mf-biz-label">Product photos (up to 8)</label>
          <input id="mfProductImages" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple>
          <p class="mf-biz-muted">${(product?.image_urls || []).length} existing photo(s). New uploads will be added.</p>

          <label class="mf-biz-label">Product video (optional)</label>
          <input id="mfProductVideo" type="file" accept="video/mp4,video/webm,video/quicktime">
          <p class="mf-biz-muted">${product?.video_url
            ? "A video is already attached. Upload a new one to replace it."
            : "Maximum video size: 50 MB."}</p>

          <label class="mf-biz-label">Listing status</label>
          <select id="mfProductStatus">
            <option value="active" ${(product?.status || "active") === "active" ? "selected" : ""}>Active</option>
            <option value="draft" ${product?.status === "draft" ? "selected" : ""}>Draft</option>
            <option value="out_of_stock" ${product?.status === "out_of_stock" ? "selected" : ""}>Out of stock</option>
          </select>

          <p id="mfProductFormStatus" class="mf-biz-muted"></p>

          <div class="mf-biz-actions">
            <button class="mf-orange" type="submit" id="mfSaveProduct">
              ${product ? "Save changes" : "Publish product"}
            </button>
            <button class="mf-dark" type="button" id="mfCancelProduct">Cancel</button>
          </div>
        </form>
      </div>`;

    box.querySelector("#mfProductFormBack").onclick = myStore;
    box.querySelector("#mfCancelProduct").onclick = myStore;

    box.querySelector("#mfProductForm").onsubmit = event => {
      event.preventDefault();
      saveProduct(product, business);
    };
  }

  async function uploadMedia(file, folder) {
    const sb = network.client();
    const user = network.user();

    if (!file) return null;

    if (file.size > 50 * 1024 * 1024) {
      throw new Error("Each file must be smaller than 50 MB.");
    }

    const allowed = folder === "images"
      ? ["image/jpeg", "image/png", "image/webp", "image/gif"]
      : ["video/mp4", "video/webm", "video/quicktime"];

    if (!allowed.includes(file.type)) {
      throw new Error("That media format is not supported.");
    }

    const extension = (file.name.split(".").pop() || "file")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const path = `${user.id}/products/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

    const { error } = await sb.storage
      .from("marketflow-products")
      .upload(path, file, {
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    return sb.storage
      .from("marketflow-products")
      .getPublicUrl(path).data.publicUrl;
  }

  async function saveProduct(existing, business) {
    const sb = network.client();
    const user = network.user();
    const box = document.querySelector("#mfBizBody");

    const $ = id => box.querySelector("#" + id);
    const button = $("mfSaveProduct");
    const status = $("mfProductFormStatus");

    const name = $("mfProductName").value.trim();
    const price = Number($("mfProductPrice").value);
    const discountValue = $("mfProductDiscount").value.trim();
    const discount = discountValue === "" ? null : Number(discountValue);
    const quantity = Number($("mfProductQuantity").value);

    if (!name || name.length > 150) {
      return status.textContent = "Enter a product name (maximum 150 characters).";
    }

    if (!Number.isFinite(price) || price < 0) {
      return status.textContent = "Enter a valid price.";
    }

    if (discount !== null &&
        (!Number.isFinite(discount) || discount < 0 || discount >= price)) {
      return status.textContent = "The discount must be lower than the original price.";
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      return status.textContent = "Enter a valid stock quantity.";
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      const imageFiles = [...$("mfProductImages").files];

      if (imageFiles.length + (existing?.image_urls || []).length > 8) {
        throw new Error("A product can have up to 8 photos.");
      }

      const imageUrls = [...(existing?.image_urls || [])];

      for (const file of imageFiles) {
        imageUrls.push(await uploadMedia(file, "images"));
      }

      const videoFile = $("mfProductVideo").files[0];

      const videoUrl = videoFile
        ? await uploadMedia(videoFile, "videos")
        : (existing?.video_url || null);

      const values = {
        business_id: business.id,
        owner_id: user.id,
        name,
        description: $("mfProductDescription").value.trim(),
        category: $("mfProductCategory").value.trim() || null,
        price,
        discount_price: discount,
        currency: $("mfProductCurrency").value,
        quantity,
        image_urls: imageUrls,
        video_url: videoUrl,
        status: $("mfProductStatus").value,
        updated_at: new Date().toISOString()
      };

      const result = existing
        ? await sb.from("business_products")
            .update(values)
            .eq("id", existing.id)
            .eq("owner_id", user.id)
        : await sb.from("business_products").insert(values);

      if (result.error) throw result.error;

      toast(existing
        ? "Product updated successfully."
        : "Product published successfully.");

      await myStore();

    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
      button.textContent = existing ? "Save changes" : "Publish product";
    }
  }

  async function deleteProduct(id) {
    if (!confirm("Delete this product listing?")) return;

    const sb = network.client();
    const user = network.user();

    const { error } = await sb
      .from("business_products")
      .delete()
      .eq("id", id)
      .eq("owner_id", user.id);

    if (error) {
      toast("Could not delete product: " + error.message);
      return;
    }

    toast("Product deleted.");
    await myStore();
  }

  async function renderSection() {
    if (!network.overlay || network.activeSection !== "Businesses") return;

    shell(`<p class="mf-biz-muted">Loading...</p>`);

    if (state.section === "businesses") {
      await discoverBusinesses();
    } else if (state.section === "products") {
      await discoverProducts();
    } else {
      await myStore();
    }
  }

  const originalRender = network.render;

  network.render = async function(...args) {
    await originalRender.apply(this, args);

    if (this.activeSection === "Businesses" && this.overlay && this.user()) {
      await renderSection();
    }
  };

  // Open a specific owner's public storefront when it can be identified.
  network.openBusinessStorefrontForOwner = async function(ownerId) {
    const sb = network.client();
    if (!sb || !ownerId) return;

    try {
      const { data: businesses, error } = await sb
        .from("businesses")
        .select("*")
        .eq("owner_id", ownerId)
        .eq("visibility", "public");

      if (error) throw error;

      if (!businesses?.length) {
        toast("This member has no public business storefront.");
        return;
      }

      let business = businesses[0];

      if (businesses.length > 1) {
        const { data: profile } = await sb
          .from("business_profiles")
          .select("business_name")
          .eq("user_id", ownerId)
          .maybeSingle();

        const profileName = (profile?.business_name || "").trim().toLowerCase();

        const matchingBusiness = businesses.find(
          item => (item.name || "").trim().toLowerCase() === profileName
        );

        if (matchingBusiness) {
          business = matchingBusiness;
        } else {
          toast("This owner has multiple public businesses. Choose one from Discover Businesses.");
          return;
        }
      }

      network.saveNavigation();
      network.chatUserId = null;
      network.viewingProfileId = null;
      network.activeSection = "Businesses";

      state.section = "businesses";
      state.search = "";

      await network.render();

      state.businesses = [business];
      await openStorefront(business.id);

    } catch (error) {
      console.error("Could not open business storefront:", error);
      toast("Could not open this business: " + error.message);
    }
  };

  console.info("MarketFlow Businesses marketplace extension loaded.");
})();
