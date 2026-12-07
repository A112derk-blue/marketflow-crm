
(function () {
  "use strict";

  const SIGNUP_PARAM = "signup";
  let handledUserId = null;
  let routingPromise = null;
  let signupModeHandled = false;

  function getElement(id) {
    return document.getElementById(id);
  }

  function closePrivateViews() {
    try {
      if (window.MarketFlowNetwork &&
          typeof window.MarketFlowNetwork.close === "function") {
        window.MarketFlowNetwork.close(false);
      }
    } catch (error) {
      console.warn("MarketFlow Network cleanup:", error);
    }

    try {
      if (window.MarketFlowLiveMarket &&
          typeof window.MarketFlowLiveMarket.stop === "function") {
        window.MarketFlowLiveMarket.stop();
      }
    } catch (error) {
      console.warn("MarketFlow market cleanup:", error);
    }

    const app = getElement("appView");
    const onboarding = getElement("onboardingView");
    const auth = getElement("authView");

    if (app) app.classList.add("hidden");
    if (onboarding) onboarding.classList.add("hidden");
    if (auth) auth.classList.remove("hidden");

    const launcher = document.querySelector(".mf-network-launcher");
    if (launcher) {
      launcher.style.setProperty("display", "none", "important");
    }

    document.body.classList.remove("menu-open");
    document.body.style.overflow = "";
  }

  function preparePrivateViews() {
    const auth = getElement("authView");
    const onboarding = getElement("onboardingView");
    const app = getElement("appView");

    if (auth) auth.classList.add("hidden");
    if (onboarding) onboarding.classList.add("hidden");
    if (app) app.classList.remove("hidden");

    const launcher = document.querySelector(".mf-network-launcher");
    if (launcher) {
      launcher.style.removeProperty("display");
    }
  }

  async function openMainDashboard() {
    if (!window.MF || typeof window.MF.openCRM !== "function") {
      return;
    }

    preparePrivateViews();

    try {
      if (window.MarketFlowNetwork &&
          typeof window.MarketFlowNetwork.close === "function") {
        window.MarketFlowNetwork.close(false);
      }

      await window.MF.openCRM();
    } catch (error) {
      console.error("MarketFlow dashboard routing error:", error);
    }
  }

  async function routeSignedInUser(user) {
    if (!user || !user.id) return;

    // Users who have not completed onboarding must finish it first.
    if (user.user_metadata?.mf_onboarding_complete !== true) {
      return;
    }

    if (handledUserId === user.id || routingPromise) {
      return;
    }

    handledUserId = user.id;

    routingPromise = openMainDashboard();

    try {
      await routingPromise;
    } finally {
      routingPromise = null;
    }
  }

  function showSignupForPublicVisitor() {
    if (signupModeHandled) return;

    const params = new URLSearchParams(window.location.search);

    if (params.get(SIGNUP_PARAM) !== "1") return;

    const auth = getElement("authView");
    const toggle = getElement("toggleAuth");

    if (!auth || !toggle || auth.classList.contains("hidden")) {
      return;
    }

    signupModeHandled = true;

    const title = getElement("authTitle");
    if (title && title.textContent.toLowerCase().includes("create")) {
      return;
    }

    toggle.click();
  }

  function start() {
    const supabase = window.MarketFlowSupabaseClient;

    if (!supabase || !supabase.auth || !window.MF) {
      return false;
    }

    // Keep explicit CRM navigation on the CRM dashboard.
    const originalOpenCRM = window.MF.openCRM;

    if (typeof originalOpenCRM === "function") {
      window.MF.openCRM = async function () {
        preparePrivateViews();

        try {
          if (window.MarketFlowNetwork &&
              typeof window.MarketFlowNetwork.close === "function") {
            window.MarketFlowNetwork.close(false);
          }
        } catch (error) {
          console.warn("Could not close Network:", error);
        }

        return originalOpenCRM.apply(this, arguments);
      };
    }

    // Handle sign-in and sign-out events.
    supabase.auth.onAuthStateChange(function (event, session) {
      if (event === "SIGNED_OUT") {
        handledUserId = null;
        routingPromise = null;

        // Let the main app finish its own sign-out cleanup first.
        setTimeout(closePrivateViews, 0);
        return;
      }

      if (session && session.user) {
        setTimeout(function () {
          routeSignedInUser(session.user);
        }, 0);
      }
    });

    // Handle someone who was already signed in when the page opened.
    supabase.auth.getSession().then(function (result) {
      const user = result?.data?.session?.user;

      if (user) {
        routeSignedInUser(user);
      } else {
        showSignupForPublicVisitor();
      }
    }).catch(function (error) {
      console.warn("MarketFlow session check:", error);
    });

    // The public signup screen may become visible after this file loads.
    let checks = 0;

    const signupCheck = setInterval(function () {
      checks++;
      showSignupForPublicVisitor();

      if (signupModeHandled || checks >= 100) {
        clearInterval(signupCheck);
      }
    }, 200);

    return true;
  }

  // Wait until the main MarketFlow app has initialized Supabase.
  let attempts = 0;

  const startup = setInterval(function () {
    attempts++;

    if (start() || attempts >= 100) {
      clearInterval(startup);
    }
  }, 200);
})();
