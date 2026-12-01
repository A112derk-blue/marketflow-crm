
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;
  if (!network || network.businessContactVisibilityFixLoaded) return;
  network.businessContactVisibilityFixLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    .mf-seller-panel {
      display:flex !important;
      flex-wrap:wrap !important;
      align-items:center !important;
      justify-content:space-between !important;
      gap:12px !important;
      width:100% !important;
      box-sizing:border-box !important;
    }

    .mf-seller-panel .mf-contact-seller {
      display:inline-flex !important;
      visibility:visible !important;
      opacity:1 !important;
      position:relative !important;
      z-index:5 !important;
      align-items:center !important;
      justify-content:center !important;
      flex-shrink:0 !important;
      min-height:40px !important;
      padding:10px 16px !important;
      border:0 !important;
      border-radius:9px !important;
      background:#FF7200 !important;
      color:#ffffff !important;
      font-size:13px !important;
      font-weight:700 !important;
      cursor:pointer !important;
    }

    .mf-seller-panel .mf-contact-seller:hover {
      filter:brightness(1.08) !important;
    }
  `;
  document.head.appendChild(style);

  function revealButtons() {
    document.querySelectorAll(".mf-seller-panel").forEach(panel => {
      const button = panel.querySelector(".mf-contact-seller");

      if (button) {
        button.style.setProperty("display", "inline-flex", "important");
        button.style.setProperty("visibility", "visible", "important");
        button.style.setProperty("opacity", "1", "important");
      }
    });
  }

  document.addEventListener("click", event => {
    const button = event.target.closest(".mf-contact-seller");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const ownerId = button.getAttribute("data-contact-seller");
    const currentUser = typeof network.user === "function"
      ? network.user()
      : null;

    if (!currentUser) {
      alert("Please sign in to contact this seller.");
      return;
    }

    if (!ownerId) {
      console.error("MarketFlow: Seller ID is missing.");
      return;
    }

    if (currentUser.id === ownerId) {
      alert("This is your own business.");
      return;
    }

    if (typeof network.openConversation === "function") {
      network.openConversation(ownerId);
    } else {
      console.error("MarketFlow: Conversation function is unavailable.");
    }
  });

  const observer = new MutationObserver(revealButtons);

  function start() {
    revealButtons();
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
