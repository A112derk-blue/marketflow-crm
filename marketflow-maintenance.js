
(function () {
  "use strict";

  if (window.MarketFlowMaintenance) return;

  const startedAt = new Date().toISOString();
  const issues = [];
  const checks = {};

  const REQUIRED_SCRIPTS = [
    "marketflow-live-market.js",
    "network.js",
    "network-phase2.js",
    "network-post-media.js",
    "network-chat-compact.js",
    "network-feed-intelligence.js",
    "network-businesses.js",
    "network-businesses-upload-ui.js",
    "network-business-profile-setup.js",
    "network-business-products-fix.js",
    "network-business-contact.js",
    "network-business-storefront-fix.js",
    "network-seller-payouts.js",
    "network-marketplace-checkout.js",
    "network-marketplace-orders.js",
    "network-live-notifications.js",
    "network-profile-connect.js"
  ];

  const REQUIRED_ELEMENTS = [
    "authView",
    "appView",
    "authForm",
    "sidebar",
    "nav",
    "modalRoot",
    "toastRoot"
  ];

  function recordIssue(type, message, details) {
    const issue = {
      type: String(type || "unknown"),
      message: String(message || "Unknown issue").slice(0, 500),
      details: String(details || "").slice(0, 500),
      time: new Date().toISOString()
    };

    issues.push(issue);

    if (issues.length > 100) {
      issues.shift();
    }

    console.warn("[MarketFlow Maintenance]", issue);
  }

  function recordCheck(name, passed, message) {
    checks[name] = {
      passed: Boolean(passed),
      message: String(message || ""),
      checkedAt: new Date().toISOString()
    };

    if (!passed) {
      console.warn(
        "[MarketFlow Maintenance] Check failed:",
        name,
        message
      );
    }
  }

  // Detect JavaScript runtime errors.
  window.addEventListener("error", function (event) {
    const target = event.target;

    if (target && target !== window) {
      const tag = target.tagName || "RESOURCE";

      if (tag === "SCRIPT" || tag === "LINK") {
        recordIssue(
          "resource-loading",
          "A page resource failed to load.",
          target.getAttribute("src") ||
          target.getAttribute("href") ||
          tag
        );
      }

      return;
    }

    recordIssue(
      "javascript",
      event.message || "JavaScript error detected.",
      "Line " + (event.lineno || "unknown") +
      ", column " + (event.colno || "unknown")
    );
  }, true);

  // Detect rejected promises that were not handled.
  window.addEventListener("unhandledrejection", function (event) {
    const reason = event.reason;
    const message = reason && reason.message
      ? reason.message
      : String(reason || "Unknown promise rejection");

    recordIssue(
      "unhandled-promise",
      message
    );
  });

  // Monitor internet connection changes.
  window.addEventListener("offline", function () {
    recordIssue(
      "connection",
      "The browser reports that the device is offline."
    );

    recordCheck(
      "internet",
      false,
      "Device is offline."
    );
  });

  window.addEventListener("online", function () {
    recordCheck(
      "internet",
      true,
      "Device is online again."
    );
  });

  function checkScripts() {
    const scripts = Array.from(document.scripts);

    const missing = REQUIRED_SCRIPTS.filter(function (name) {
      return !scripts.some(function (script) {
        const src = script.getAttribute("src") || "";
        return src.split("?")[0].endsWith(name);
      });
    });

    recordCheck(
      "application-scripts",
      missing.length === 0,
      missing.length
        ? "Missing script tags: " + missing.join(", ")
        : "All expected MarketFlow script tags are present."
    );
  }

  function checkPageElements() {
    const missing = REQUIRED_ELEMENTS.filter(function (id) {
      return !document.getElementById(id);
    });

    recordCheck(
      "main-page-elements",
      missing.length === 0,
      missing.length
        ? "Missing elements: " + missing.join(", ")
        : "All important main page elements are present."
    );
  }

  function checkSupabase() {
    const client = window.MarketFlowSupabaseClient;

    if (!window.supabase || !window.supabase.createClient) {
      recordCheck(
        "supabase-library",
        false,
        "The Supabase JavaScript library is unavailable."
      );
      return;
    }

    recordCheck(
      "supabase-library",
      true,
      "Supabase JavaScript library is loaded."
    );

    if (!client || !client.auth) {
      recordCheck(
        "supabase-client",
        false,
        "The MarketFlow Supabase client is not ready."
      );
      return;
    }

    recordCheck(
      "supabase-client",
      true,
      "MarketFlow Supabase client is initialized."
    );

    // This reads the current session. It does not create,
    // update, delete, or modify any database records.
    if (typeof client.auth.getSession === "function") {
      client.auth.getSession()
        .then(function (result) {
          if (result && result.error) {
            recordCheck(
              "supabase-session",
              false,
              result.error.message || "Could not read session."
            );
          } else {
            recordCheck(
              "supabase-session",
              true,
              "Supabase session check completed."
            );
          }
        })
        .catch(function (error) {
          recordCheck(
            "supabase-session",
            false,
            error.message || "Session check failed."
          );
        });
    }
  }

  function checkCRM() {
    const mf = window.MF;

    if (!mf) {
      recordCheck(
        "crm-interface",
        false,
        "The main MarketFlow CRM interface is unavailable."
      );
      return;
    }

    const requiredMethods = [
      "sb",
      "user",
      "openNetwork",
      "openCRM"
    ];

    const missing = requiredMethods.filter(function (method) {
      return typeof mf[method] !== "function";
    });

    recordCheck(
      "crm-interface",
      missing.length === 0,
      missing.length
        ? "Missing CRM methods: " + missing.join(", ")
        : "The main CRM interface is available."
    );
  }

  function checkNetwork() {
    const network = window.MarketFlowNetwork;

    if (!network) {
      recordCheck(
        "network-interface",
        false,
        "MarketFlow Network has not initialized."
      );
      return;
    }

    const requiredMethods = [
      "open",
      "client",
      "user"
    ];

    const missing = requiredMethods.filter(function (method) {
      return typeof network[method] !== "function";
    });

    recordCheck(
      "network-interface",
      missing.length === 0,
      missing.length
        ? "Missing Network methods: " + missing.join(", ")
        : "MarketFlow Network interface is available."
    );
  }

  function runChecks() {
    recordCheck(
      "internet",
      navigator.onLine !== false,
      navigator.onLine === false
        ? "Device is offline."
        : "Browser reports an active connection."
    );

    checkScripts();
    checkPageElements();
    checkSupabase();
    checkCRM();
    checkNetwork();

    recordCheck(
      "chart-library",
      typeof window.Chart === "function",
      typeof window.Chart === "function"
        ? "Chart.js is available."
        : "Chart.js is unavailable. Some charts may not work."
    );

    return getReport();
  }

  function getReport() {
    return {
      application: "MarketFlow Elite",
      maintenanceVersion: "1.0.0",
      startedAt: startedAt,
      checkedAt: new Date().toISOString(),
      online: navigator.onLine !== false,
      issueCount: issues.length,
      checks: Object.assign({}, checks),
      issues: issues.slice()
    };
  }

  function clearIssues() {
    issues.length = 0;

    console.info(
      "[MarketFlow Maintenance] Diagnostic issue history cleared."
    );

    return true;
  }

  function printReport() {
    const report = getReport();

    console.info("MARKETFLOW SYSTEM HEALTH REPORT", report);

    return report;
  }

  window.MarketFlowMaintenance = {
    version: "1.0.0",
    runChecks: runChecks,
    getReport: getReport,
    printReport: printReport,
    clearIssues: clearIssues
  };

  // Run checks after the page and application scripts load.
  function startMonitoring() {
    runChecks();

    // Repeat checks to catch delayed initialization.
    setTimeout(runChecks, 2000);
    setTimeout(runChecks, 5000);

    console.info(
      "[MarketFlow Maintenance] Monitoring started."
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      startMonitoring,
      { once: true }
    );
  } else {
    startMonitoring();
  }

})();
