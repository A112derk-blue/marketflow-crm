
/*
 * MarketFlow Network Navigation Guard
 * Diagnostic mode: identifies unexpected automatic
 * Network openings without changing normal behaviour.
 */

(() => {
  "use strict";

  function installGuard() {
    const network = window.MarketFlowNetwork;

    if (!network || typeof network.open !== "function") {
      return false;
    }

    if (network.__navigationGuardInstalled) {
      return true;
    }

    const originalOpen = network.open;

    network.open = async function (...args) {
      const stack = new Error("Network opened").stack || "";
      const params = new URLSearchParams(window.location.search);

      const hasSharedLink =
        params.has("mf_post") || params.has("mf_profile");

      const userInitiated =
        navigator.userActivation?.isActive === true;

      if (!userInitiated && !hasSharedLink) {
        console.warn(
          "[MarketFlow Navigation Guard] Network opened automatically:",
          stack
        );

        let panel = document.getElementById(
          "mf-navigation-diagnostic"
        );

        if (!panel) {
          panel = document.createElement("div");
          panel.id = "mf-navigation-diagnostic";

          panel.style.cssText = [
            "position:fixed",
            "left:10px",
            "right:10px",
            "bottom:15px",
            "z-index:100000",
            "background:#18181b",
            "color:#fff",
            "border:1px solid #ff7200",
            "border-radius:10px",
            "padding:12px",
            "font:12px Arial,sans-serif",
            "max-height:45vh",
            "overflow:auto",
            "white-space:pre-wrap",
            "overflow-wrap:anywhere"
          ].join(";");

          const close = document.createElement("button");
          close.textContent = "Close diagnostic";
          close.style.cssText =
            "background:#ff7200;color:white;border:0;padding:8px 12px;border-radius:6px;margin-bottom:8px";

          close.onclick = () => panel.remove();

          const details = document.createElement("div");
          details.textContent =
            "Network opened without a recent user action.\n\n" +
            stack;

          panel.append(close, details);
          document.body.appendChild(panel);
        }
      }

      return originalOpen.apply(this, args);
    };

    network.__navigationGuardInstalled = true;
    console.info("[MarketFlow] Navigation diagnostic installed.");

    return true;
  }

  if (!installGuard()) {
    let attempts = 0;

    const retry = () => {
      if (installGuard() || attempts++ >= 40) return;
      setTimeout(retry, 250);
    };

    retry();
  }
})();
