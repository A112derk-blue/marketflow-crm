/* ==========================================
   MARKETFLOW ELITE — PROFESSIONAL NETWORK
   ========================================== */

(function () {
  "use strict";

  if (window.MarketFlowNetwork) return;

  const style = document.createElement("style");

  style.textContent = `
    .mf-network {
      color: #fff;
      font-family: Arial, sans-serif;
      padding: 20px;
    }

    .mf-network h2 {
      font-size: 25px;
      margin-bottom: 8px;
    }

    .mf-network p {
      color: #aaa;
      line-height: 1.6;
    }

    .mf-network-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 20px 0;
    }

    .mf-network-nav button {
      background: #202020;
      color: white;
      border: 1px solid #383838;
      border-radius: 8px;
      padding: 11px 15px;
      cursor: pointer;
    }

    .mf-network-nav button.active {
      background: #FF7200;
      color: white;
      border-color: #FF7200;
    }

    .mf-network-card {
      background: #171717;
      border: 1px solid #303030;
      border-radius: 12px;
      padding: 18px;
      margin-bottom: 15px;
    }

    .mf-network-card h3 {
      margin-top: 0;
    }

    .mf-network-accent {
      color: #FF7200;
    }
  `;

  document.head.appendChild(style);

  window.MarketFlowNetwork = {
    version: "1.0",
    initialized: true
  };

})();
/* ==========================================
   MARKETFLOW NETWORK — MAIN SCREEN
   ========================================== */

(function () {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) return;

  network.render = function (container) {
    if (!container) return;

    container.innerHTML = `
      <div class="mf-network">

        <h2>MarketFlow <span class="mf-network-accent">Network</span></h2>

        <p>
          A place where people meet, businesses grow
          and opportunities connect.
        </p>

        <div class="mf-network-nav">
          <button class="active" data-section="feed">Home</button>
          <button data-section="discover">Discover</button>
          <button data-section="connections">Connections</button>
          <button data-section="messages">Messages</button>
          <button data-section="opportunities">Opportunities</button>
          <button data-section="businesses">Businesses</button>
        </div>

        <div id="mf-network-content">

          <div class="mf-network-card">
            <h3>Welcome to MarketFlow</h3>
            <p>
              Connect with professionals, discover businesses
              and find opportunities to grow.
            </p>
          </div>

          <div class="mf-network-card">
            <h3>Create a post</h3>
            <p>Share your ideas, updates and experiences with the community.</p>
            <textarea
              id="mf-network-post"
              placeholder="What would you like to share?"
              style="width:100%;min-height:100px;padding:12px;
              background:#222;color:white;border:1px solid #444;
              border-radius:8px;box-sizing:border-box;"
            ></textarea>
            <p>Photo and video publishing will be connected in a later step.</p>
          </div>

        </div>
      </div>
    `;

    const buttons = container.querySelectorAll(
      ".mf-network-nav button"
    );

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        buttons.forEach(function (item) {
          item.classList.remove("active");
        });

        button.classList.add("active");

        const section = button.dataset.section;
        const content = container.querySelector(
          "#mf-network-content"
        );

        content.innerHTML = `
          <div class="mf-network-card">
            <h3>${button.textContent}</h3>
            <p>
              This section is being prepared for the
              MarketFlow community.
            </p>
          </div>
        `;
      });
    });
  };

})();
/* ==========================================
   MARKETFLOW NETWORK — LAUNCHER
   ========================================== */

(function () {
  "use strict";

  const network = window.MarketFlowNetwork;
  if (!network) return;

  function startNetwork() {
    if (document.getElementById("mf-network-launcher")) return;

    const launcher = document.createElement("button");
    launcher.id = "mf-network-launcher";
    launcher.textContent = "MarketFlow Network";

    launcher.style.cssText = `
      position:fixed;
      right:20px;
      bottom:20px;
      z-index:9998;
      background:#FF7200;
      color:white;
      border:0;
      border-radius:30px;
      padding:14px 20px;
      font-weight:bold;
      cursor:pointer;
      box-shadow:0 4px 15px #0008;
    `;

    const overlay = document.createElement("div");
    overlay.id = "mf-network-overlay";

    overlay.style.cssText = `
      display:none;
      position:fixed;
      inset:0;
      z-index:9999;
      background:#101010;
      overflow-y:auto;
      padding:20px;
      box-sizing:border-box;
    `;

    overlay.innerHTML = `
      <button id="mf-network-close"
        style="background:#FF7200;color:white;border:0;
        border-radius:8px;padding:10px 18px;
        margin-bottom:15px;cursor:pointer;">
        Close Network
      </button>
      <div id="mf-network-screen"></div>
    `;

    document.body.appendChild(launcher);
    document.body.appendChild(overlay);

    launcher.addEventListener("click", function () {
      overlay.style.display = "block";
      network.render(
        document.getElementById("mf-network-screen")
      );
    });

    document.getElementById("mf-network-close")
      .addEventListener("click", function () {
        overlay.style.display = "none";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startNetwork);
  } else {
    startNetwork();
  }

})();