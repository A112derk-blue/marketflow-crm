
/*
 * MarketFlow Elite — Navigation Diagnostic
 * Captures unexpected Network openings and Home-view changes.
 * Diagnostic only: does not block navigation.
 */

(() => {
  "use strict";

  function installGuard() {
    const network = window.MarketFlowNetwork;

    if (!network || typeof network.open !== "function") {
      return false;
    }

    if (network.__strongNavigationGuardInstalled) {
      return true;
    }

    network.__strongNavigationGuardInstalled = true;

    const panel = document.createElement("div");
    panel.id = "mf-navigation-diagnostic";
    panel.style.cssText = [
      "position:fixed",
      "right:10px",
      "bottom:12px",
      "z-index:999999",
      "max-width:calc(100vw - 20px)",
      "background:#171717",
      "color:#fff",
      "border:1px solid #16a34a",
      "border-radius:10px",
      "padding:9px 12px",
      "font:12px Arial,sans-serif",
      "box-shadow:0 4px 20px #0008"
    ].join(";");

    const heading = document.createElement("strong");
    heading.textContent = "● MarketFlow Guard Active";
    heading.style.color = "#4ade80";

    const details = document.createElement("pre");
    details.style.cssText =
      "white-space:pre-wrap;overflow-wrap:anywhere;max-height:35vh;overflow:auto;margin:8px 0 0;font:11px Arial,sans-serif";

    const close = document.createElement("button");
    close.textContent = "Clear log";
    close.style.cssText =
      "margin-top:7px;padding:6px 10px;border:0;border-radius:6px;background:#333;color:white";

    close.onclick = () => {
      details.textContent = "Log cleared. Waiting for navigation...";
    };

    panel.append(heading, details, close);
    document.body.appendChild(panel);

    function record(message, stack) {
      const time = new Date().toLocaleTimeString();

      details.textContent =
        `[${time}] ${message}\n${stack || "No stack available"}\n\n` +
        details.textContent;

      console.warn("[MarketFlow Navigation Diagnostic]", message, stack);
    }

    const originalOpen = network.open;

    network.open = async function (...args) {
      record(
        "network.open() was called",
        new Error("Network open call source").stack
      );

      return originalOpen.apply(this, args);
    };

    const descriptor = Object.getOwnPropertyDescriptor(
      network,
      "activeSection"
    );

    if (!descriptor || descriptor.configurable) {
      let currentSection = network.activeSection;

      Object.defineProperty(network, "activeSection", {
        configurable: true,
        enumerable: true,

        get() {
          return currentSection;
        },

        set(value) {
          if (value === "Home" && currentSection !== "Home") {
            record(
              "Network view changed to Home",
              new Error("Home view change source").stack
            );
          }

          currentSection = value;
        }
      });
    } else {
      record(
        "Could not monitor activeSection because it is not configurable.",
        ""
      );
    }

    record("Diagnostic successfully installed.", "");

    return true;
  }

  if (!installGuard()) {
    let attempts = 0;

    const retry = () => {
      if (installGuard() || attempts++ >= 80) return;
      window.setTimeout(retry, 250);
    };

    retry();
  }
})();
