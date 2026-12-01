(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network || window.marketFlowBusinessSetupLoaded) return;
  window.marketFlowBusinessSetupLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    .mf-create-business {
      background:#121215;
      border:1px solid #303036;
      border-radius:16px;
      padding:20px;
      max-width:650px;
      margin:15px auto;
    }
    .mf-create-business input,
    .mf-create-business textarea,
    .mf-create-business select {
      display:block;
      width:100%;
      box-sizing:border-box;
      background:#19191d;
      color:#fff;
      border:1px solid #38383f;
      border-radius:9px;
      padding:13px;
      margin:7px 0 15px;
      font:inherit;
    }
    .mf-create-business label {
      display:block;
      color:#ff963d;
      font-size:13px;
      font-weight:600;
    }
    .mf-create-business button {
      width:100%;
      padding:14px;
      border:0;
      border-radius:9px;
      background:#ff7200;
      color:white;
      font-weight:800;
      cursor:pointer;
    }
    .mf-create-business button:disabled {
      opacity:.6;
      cursor:wait;
    }
    .mf-create-business .mf-setup-note {
      color:#a1a1aa;
      font-size:13px;
      line-height:1.6;
    }
  `;
  document.head.appendChild(style);

  function showBusinessForm(box) {
    if (!box || box.querySelector("#mfCreateBusinessForm")) return;

    box.innerHTML = `
      <div class="mf-create-business">
        <h2>Create your business profile</h2>
        <p class="mf-setup-note">
          Set up your business storefront. Your personal account will remain
          unchanged. You can use this profile to display your products to
          other MarketFlow users.
        </p>

        <form id="mfCreateBusinessForm">
          <label>Business name *</label>
          <input id="mfNewBusinessName" maxlength="150"
            placeholder="e.g. My Creative Studio" required>

          <label>Industry *</label>
          <input id="mfNewBusinessIndustry" maxlength="100"
            placeholder="e.g. Graphic Design, Fashion, Technology" required>

          <label>Business type *</label>
          <select id="mfNewBusinessType" required>
            <option value="">Select business type</option>
            <option value="Sole proprietorship">Sole proprietorship</option>
            <option value="Partnership">Partnership</option>
            <option value="Limited liability company">Limited liability company</option>
            <option value="Corporation">Corporation</option>
            <option value="Non-profit">Non-profit</option>
            <option value="Other">Other</option>
          </select>

          <label>Number of employees *</label>
          <select id="mfNewBusinessEmployees" required>
            <option value="">Select number of employees</option>
            <option value="Just me">Just me</option>
            <option value="2-10">2–10</option>
            <option value="11-50">11–50</option>
            <option value="51-200">51–200</option>
            <option value="201-500">201–500</option>
            <option value="501+">501+</option>
          </select>

          <label>Business location *</label>
          <input id="mfNewBusinessLocation" maxlength="200"
            placeholder="e.g. Lagos, Nigeria" required>

          <label>Business description *</label>
          <textarea id="mfNewBusinessDescription" maxlength="3000"
            placeholder="Tell people what your business does..." required></textarea>

          <label>Business website (optional)</label>
          <input id="mfNewBusinessWebsite" type="url"
            placeholder="https://example.com">

          <p class="mf-setup-note">
            Your business profile will be created as Public so customers
            can discover your storefront and products. You can change its
            visibility later.
          </p>

          <p id="mfBusinessSetupMessage" class="mf-setup-note"></p>
          <button type="submit" id="mfCreateBusinessButton">
            Create Business Profile
          </button>
        </form>
      </div>
    `;

    const form = box.querySelector("#mfCreateBusinessForm");

    form.onsubmit = async event => {
      event.preventDefault();

      const button = box.querySelector("#mfCreateBusinessButton");
      const message = box.querySelector("#mfBusinessSetupMessage");
      const sb = network.client();
      const user = network.user();

      if (!user?.id) {
        message.textContent = "Please sign in again before creating your business.";
        return;
      }

      const name = box.querySelector("#mfNewBusinessName").value.trim();
      const industry = box.querySelector("#mfNewBusinessIndustry").value.trim();
      const businessType = box.querySelector("#mfNewBusinessType").value;
      const employees = box.querySelector("#mfNewBusinessEmployees").value;
      const location = box.querySelector("#mfNewBusinessLocation").value.trim();
      const description = box.querySelector("#mfNewBusinessDescription").value.trim();
      const website = box.querySelector("#mfNewBusinessWebsite").value.trim();

      if (!name || !industry || !businessType || !employees ||
          !location || !description) {
        message.textContent = "Please complete all required fields.";
        return;
      }

      button.disabled = true;
      button.textContent = "Creating your business...";
      message.textContent = "Please wait while your business profile is created.";

      let businessId = null;

      try {
        const { data: business, error: businessError } = await sb
          .from("businesses")
          .insert({
            name,
            owner_id: user.id,
            industry,
            business_type: businessType,
            employee_count: employees,
            location,
            description,
            website: website || null
          })
          .select()
          .single();

        if (businessError) throw businessError;
        businessId = business.id;

        const { error: profileError } = await sb
          .from("business_profiles")
          .insert({
            user_id: user.id,
            business_name: name,
            industry,
            business_type: businessType,
            employee_count: employees,
            location,
            description,
            website: website || null,
            visibility: "public"
          });

        if (profileError) {
          await sb.from("businesses").delete().eq("id", businessId);
          throw profileError;
        }

        message.textContent = "Your business profile was created successfully!";
        button.textContent = "Profile created";

        await network.render();

      } catch (error) {
        console.error("Business profile creation error:", error);
        message.textContent = "Could not create business profile: " + error.message;
        button.disabled = false;
        button.textContent = "Create Business Profile";
      }
    };
  }

  function checkMyStore() {
    if (network.activeSection !== "Businesses") return;

    const box = network.overlay?.querySelector("#mfBizBody");
    if (!box) return;

    if (
      box.textContent.includes("No business storefront found") &&
      !box.querySelector("#mfCreateBusinessForm")
    ) {
      showBusinessForm(box);
    }
  }

  const observer = new MutationObserver(checkMyStore);
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  checkMyStore();

  console.info("MarketFlow business profile setup loaded.");
})();