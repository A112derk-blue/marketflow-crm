
(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network || typeof network.viewMemberProfile !== "function") {
    console.error("MarketFlow Profile Switcher: Network is not ready.");
    return;
  }

  if (window.MarketFlowProfileSwitcherLoaded) return;
  window.MarketFlowProfileSwitcherLoaded = true;

  const originalViewMemberProfile =
    network.viewMemberProfile.bind(network);

  let currentBusinessProfile = null;

  function esc(value) {
    if (typeof network.escape === "function") {
      return network.escape(String(value ?? ""));
    }

    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function safeWebsite(value) {
    if (!value) return "";

    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol)) return "";
      return url.href;
    } catch {
      return "";
    }
  }

  async function getPublicBusinessProfile(userId) {
    const sb = network.client();
    if (!sb || !userId) return null;

    const { data, error } = await sb
      .from("business_profiles")
      .select("*")
      .eq("user_id", userId)
      .eq("visibility", "public")
      .maybeSingle();

    if (error) {
      console.error("Could not load public business profile:", error);
      return null;
    }

    return data || null;
  }

  function addSwitcherButton(container, label, icon, attribute) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute(attribute, "true");
    button.className = "mf-profile-switch-button";
    button.innerHTML = `
      <span>${icon}</span>
      <span>${esc(label)}</span>
      <span class="mf-profile-switch-arrow">›</span>
    `;

    container.prepend(button);
  }

  async function showPersonalProfile(userId) {
    currentBusinessProfile = null;
    await originalViewMemberProfile(userId);
    await addProfileOptions(userId);
  }

  async function addProfileOptions(userId) {
    const container = document.querySelector("#mfMyProfile");
    if (!container) return;

    container.querySelectorAll(".mf-profile-switch-button").forEach(
      button => button.remove()
    );

    const business = await getPublicBusinessProfile(userId);

    if (!business) return;

    addSwitcherButton(
      container,
      "View Business Profile",
      "🏢",
      "data-mf-view-business"
    );
  }

  function showBusinessProfile(business, userId) {
    const container = document.querySelector("#mfMyProfile");
    if (!container) return;

    currentBusinessProfile = business;

    const name = business.business_name || "Business";
    const website = safeWebsite(business.website);

    container.innerHTML = `
      <div class="mf-business-profile-view">

        <button type="button"
          class="mf-profile-switch-button"
          data-mf-view-personal="true">
          <span>👤</span>
          <span>View Personal Profile</span>
          <span class="mf-profile-switch-arrow">›</span>
        </button>

        <div class="mf-business-profile-heading">
          <div class="mf-business-profile-icon">🏢</div>
          <h2>${esc(name)}</h2>
          <p>Business Profile</p>
        </div>

        ${business.industry ? `
          <div class="mf-business-profile-field">
            <strong>Industry</strong>
            <span>${esc(business.industry)}</span>
          </div>
        ` : ""}

        ${business.business_type ? `
          <div class="mf-business-profile-field">
            <strong>Business Type</strong>
            <span>${esc(business.business_type)}</span>
          </div>
        ` : ""}

        ${business.location ? `
          <div class="mf-business-profile-field">
            <strong>Location</strong>
            <span>${esc(business.location)}</span>
          </div>
        ` : ""}

        ${business.employee_count ? `
          <div class="mf-business-profile-field">
            <strong>Company Size</strong>
            <span>${esc(business.employee_count)}</span>
          </div>
        ` : ""}

        ${business.description ? `
          <div class="mf-business-profile-field">
            <strong>About the Business</strong>
            <p>${esc(business.description)}</p>
          </div>
        ` : ""}

        ${website ? `
          <div class="mf-business-profile-field">
            <strong>Website</strong>
            <a href="${esc(website)}"
              target="_blank"
              rel="noopener noreferrer">
              Visit Business Website ↗
            </a>
          </div>
        ` : ""}

      </div>
    `;
  }

  network.viewMemberProfile = async function(userId) {
    await showPersonalProfile(userId);
  };

  document.addEventListener("click", async event => {
    const businessButton = event.target.closest(
      "[data-mf-view-business]"
    );

    if (businessButton) {
      const userId = network.viewingProfileId;
      if (!userId) return;

      businessButton.disabled = true;

      const business = await getPublicBusinessProfile(userId);

      if (business) {
        showBusinessProfile(business, userId);
      } else {
        businessButton.disabled = false;
      }

      return;
    }

    const personalButton = event.target.closest(
      "[data-mf-view-personal]"
    );

    if (personalButton) {
      const userId = network.viewingProfileId;
      if (!userId) return;

      await showPersonalProfile(userId);
    }
  });

  const style = document.createElement("style");
  style.textContent = `
    .mf-profile-switch-button {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 14px 16px;
      margin-bottom: 18px;
      border: 1px solid rgba(255,114,0,.35);
      border-radius: 12px;
      background: rgba(255,114,0,.07);
      color: inherit;
      font-size: 14px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
    }

    .mf-profile-switch-button:disabled {
      opacity: .6;
      cursor: wait;
    }

    .mf-profile-switch-arrow {
      margin-left: auto;
      color: #FF7200;
      font-size: 22px;
    }

    .mf-business-profile-heading {
      text-align: center;
      padding: 24px 12px;
      margin-bottom: 18px;
      border-radius: 14px;
      background: rgba(255,114,0,.07);
    }

    .mf-business-profile-icon {
      font-size: 42px;
      margin-bottom: 10px;
    }

    .mf-business-profile-heading h2 {
      margin: 0 0 6px;
    }

    .mf-business-profile-heading p {
      margin: 0;
      opacity: .65;
      font-size: 13px;
    }

    .mf-business-profile-field {
      padding: 15px 4px;
      border-bottom: 1px solid rgba(128,128,128,.2);
    }

    .mf-business-profile-field strong {
      display: block;
      margin-bottom: 7px;
      font-size: 13px;
      opacity: .7;
    }

    .mf-business-profile-field span,
    .mf-business-profile-field p {
      font-size: 14px;
      line-height: 1.6;
    }

    .mf-business-profile-field a {
      color: #FF7200;
      text-decoration: none;
      font-weight: 600;
    }
  `;

  document.head.appendChild(style);

  console.log("MarketFlow Profile Switcher loaded.");
})();
