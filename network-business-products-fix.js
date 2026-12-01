
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;
  if (!network || window.marketFlowProductsFixLoaded) return;
  window.marketFlowProductsFixLoaded = true;

  const money = (value, currency) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currency || "NGN",
        maximumFractionDigits: 2
      }).format(Number(value || 0));
    } catch (_) {
      return `${currency || "NGN"} ${Number(value || 0).toFixed(2)}`;
    }
  };

  const esc = value => network.escape(value ?? "");

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;

    let previous = Array.from(
      { length: b.length + 1 },
      (_, i) => i
    );

    for (let i = 1; i <= a.length; i++) {
      const current = [i];

      for (let j = 1; j <= b.length; j++) {
        current[j] = Math.min(
          current[j - 1] + 1,
          previous[j] + 1,
          previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }

      previous = current;
    }

    return previous[b.length];
  }

  function matches(product, search) {
    if (!search) return true;

    const text = normalize([
      product.name,
      product.description,
      product.category
    ].join(" "));

    if (text.includes(search)) return true;

    const terms = search.split(" ");

    return terms.every(term => {
      if (text.includes(term)) return true;

      return text.split(" ").some(word =>
        term.length >= 5 &&
        word.length >= 5 &&
        distance(term, word) <= 1
      );
    });
  }

  let publicProducts = [];
  let loading = false;
  let attachedInput = null;
  let currentResults = null;

  async function loadPublicProducts() {
    if (loading) return;

    loading = true;

    const results = document.querySelector("#mfProductResults");
    if (results) {
      results.innerHTML =
        '<div class="mf-biz-empty">Loading public products...</div>';
    }

    try {
      const { data, error } = await network.client()
        .from("business_products")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;

      publicProducts = data || [];
      render();
    } catch (error) {
      console.error("MarketFlow public product loading:", error);

      const box = document.querySelector("#mfProductResults");
      if (box) {
        box.innerHTML =
          `<div class="mf-biz-empty">Could not load public products: ${esc(error.message)}</div>`;
      }
    } finally {
      loading = false;
    }
  }

  function render() {
    const input = document.querySelector("#mfProductSearch");
    const box = document.querySelector("#mfProductResults");

    if (!input || !box) return;

    const term = normalize(input.value);

    const products = publicProducts.filter(product =>
      matches(product, term)
    );

    if (!products.length) {
      box.innerHTML = `
        <div class="mf-biz-empty">
          <h3>No products found</h3>
          <p>Try another product name or category.</p>
        </div>`;
      return;
    }

    box.innerHTML = products.map(product => {
      const discounted =
        product.discount_price !== null &&
        product.discount_price !== undefined &&
        Number(product.discount_price) < Number(product.price);

      const image = product.image_urls?.[0];

      return `
        <article class="mf-biz-card">
          ${image
            ? `<img src="${esc(image)}" alt="${esc(product.name)}">`
            : `<div style="height:170px;background:#222228;border-radius:10px;display:grid;place-items:center;color:#888">No product image</div>`
          }

          <h3>${esc(product.name)}</h3>

          <div class="mf-biz-muted">
            ${esc((product.description || "").slice(0, 110))}
          </div>

          <div class="mf-biz-price">
            ${money(
              discounted ? product.discount_price : product.price,
              product.currency
            )}
            ${discounted
              ? `<span class="mf-biz-old-price">${money(product.price, product.currency)}</span>`
              : ""
            }
          </div>

          ${discounted
            ? '<span class="mf-biz-discount">SPECIAL PRICE</span>'
            : ""
          }

          <div class="mf-biz-stock">
            ${Number(product.quantity) > 0
              ? `${product.quantity} available`
              : "Out of stock"
            }
          </div>

          <div class="mf-biz-actions">
            <button class="mf-orange" data-public-product="${esc(product.id)}">
              View product
            </button>
          </div>
        </article>`;
    }).join("");

    box.querySelectorAll("[data-public-product]").forEach(button => {
      button.onclick = () => showDetails(button.dataset.publicProduct);
    });
  }

  function showDetails(id) {
    const product = publicProducts.find(item => item.id === id);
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
      <button class="mf-dark" id="mfPublicProductBack">← Back to products</button>

      <article class="mf-biz-detail">
        <h2>${esc(product.name)}</h2>

        ${images}

        ${product.video_url
          ? `<video controls playsinline style="width:100%;max-height:350px;margin-top:10px;border-radius:10px">
              <source src="${esc(product.video_url)}">
            </video>`
          : ""
        }

        <div class="mf-biz-price">
          ${money(
            discounted ? product.discount_price : product.price,
            product.currency
          )}
          ${discounted
            ? `<span class="mf-biz-old-price">${money(product.price, product.currency)}</span>`
            : ""
          }
        </div>

        <p>${esc(product.description || "")}</p>

        <p class="mf-biz-stock">
          ${Number(product.quantity) > 0
            ? `${product.quantity} available`
            : "Currently out of stock"
          }
        </p>
      </article>`;

    box.querySelector("#mfPublicProductBack").onclick = () => {
      const body = document.querySelector("#mfBizBody");

      body.innerHTML = `
        <input id="mfProductSearch" type="search" placeholder="Search products...">
        <div id="mfProductResults" class="mf-biz-grid"></div>`;

      body.querySelector("#mfProductSearch").value = currentSearch;
      attachedInput = null;
      attachSearch();
      render();
    };
  }

  let currentSearch = "";

  function attachSearch() {
    const input = document.querySelector("#mfProductSearch");
    const results = document.querySelector("#mfProductResults");

    if (!input || !results || attachedInput === input) return;

    attachedInput = input;
    currentResults = results;

    input.addEventListener("input", () => {
      currentSearch = input.value;
      render();
    });

    input.addEventListener("focus", () => {
      currentSearch = input.value;
    });

    loadPublicProducts();
  }

  const observer = new MutationObserver(() => {
    if (network.activeSection !== "Businesses") return;

    const input = document.querySelector("#mfProductSearch");
    const results = document.querySelector("#mfProductResults");

    if (input && results && input !== attachedInput) {
      currentSearch = input.value;
      attachSearch();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.info("MarketFlow public product discovery fix loaded.");
})();
