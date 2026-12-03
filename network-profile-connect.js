
/* MarketFlow Elite — Connect button on member profiles
   Reuses the existing connections table, RLS policies and network methods.
*/
(() => {
  "use strict";

  const STYLE_ID = "mf-profile-connect-style";

  function getNetwork() {
    return window.MarketFlowNetwork || null;
  }

  function setButton(button, state, memberId, connectionId) {
    button.removeAttribute("data-connect");
    button.removeAttribute("data-cancel-connect");
    button.removeAttribute("data-accept-profile-request");
    button.classList.remove("mf-orange", "mf-dark");

    button.disabled = false;

    if (state === "none") {
      button.textContent = "Connect";
      button.classList.add("mf-orange");
      button.dataset.connect = memberId;
    } else if (state === "outgoing") {
      button.textContent = "Requested · Cancel";
      button.classList.add("mf-dark");
      button.dataset.cancelConnect = memberId;
    } else if (state === "incoming") {
      button.textContent = "Accept Request";
      button.classList.add("mf-orange");
      button.dataset.acceptProfileRequest = connectionId;
    } else if (state === "connected") {
      button.textContent = "Connected ✓";
      button.classList.add("mf-dark");
      button.disabled = true;
    } else if (state === "unavailable") {
      button.textContent = "Try Again";
      button.classList.add("mf-dark");
      button.dataset.retryConnect = memberId;
    } else {
      button.textContent = "Request declined";
      button.classList.add("mf-dark");
      button.disabled = true;
    }
  }

  async function refreshState(net, profileId, button) {
    if (!button || !profileId) return;

    button.disabled = true;
    button.textContent = "Checking...";

    try {
      if (
        typeof net.client !== "function" ||
        typeof net.user !== "function"
      ) {
        throw new Error("Network client methods are unavailable.");
      }

      const sb = net.client();
      const user = net.user();

      if (!sb || !user || !user.id) {
        throw new Error("Your login session could not be verified.");
      }

      if (user.id === profileId) {
        button.textContent = "Your Profile";
        button.disabled = true;
        return;
      }

      const query = sb
        .from("connections")
        .select("id,requester_id,receiver_id,status")
        .or(
          `and(requester_id.eq.${user.id},receiver_id.eq.${profileId}),and(requester_id.eq.${profileId},receiver_id.eq.${user.id})`
        )
        .maybeSingle();

      let timeoutId;

      const result = await Promise.race([
        query,
        new Promise((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error("Connection check timed out.")),
            12000
          );
        })
      ]).finally(() => clearTimeout(timeoutId));

      const { data, error } = result;

      if (error) throw error;

      if (!data) {
        setButton(button, "none", profileId);
      } else if (data.status === "accepted") {
        setButton(button, "connected", profileId);
      } else if (
        data.status === "pending" &&
        data.requester_id === user.id
      ) {
        setButton(button, "outgoing", profileId);
      } else if (
        data.status === "pending" &&
        data.receiver_id === user.id
      ) {
        setButton(button, "incoming", profileId, data.id);
      } else {
        setButton(button, "declined", profileId);
      }
    } catch (error) {
      console.error("MarketFlow connection check failed:", error);

      button.textContent = "Try Again";
      button.disabled = false;
      button.classList.remove("mf-orange");
      button.classList.add("mf-dark");
      button.dataset.retryConnect = profileId;
    }
  }

  function attachButton(net, profile, isOwn) {
    if (isOwn || !profile?.id || !net.overlay) return;

    const actions = net.overlay.querySelector(
      "#mfMyProfile .mf-network-actions"
    );

    if (!actions) return;

    let button = actions.querySelector("#mfProfileConnect");

    if (!button) {
      button = document.createElement("button");
      button.id = "mfProfileConnect";
      button.type = "button";
      button.className = "mf-orange";
      button.textContent = "Checking...";

      const messageButton = actions.querySelector("#mfProfileMessage");

      if (messageButton) {
        messageButton.insertAdjacentElement("afterend", button);
      } else {
        actions.appendChild(button);
      }
    }

    if (button.dataset.memberId !== profile.id) {
      button.dataset.memberId = profile.id;

      button.onclick = async () => {
        if (button.disabled) return;

        const state = button.dataset.connect
          ? "connect"
          : button.dataset.cancelConnect
            ? "cancel"
            : button.dataset.acceptProfileRequest
              ? "accept"
              : button.dataset.retryConnect
                ? "retry"
                : "";

        if (state === "retry") {
          await refreshState(net, profile.id, button);
          return;
        }

        try {
          if (state === "connect") {
            await net.sendConnection(profile.id, button);
          } else if (state === "cancel") {
            await net.cancelConnectionRequest(profile.id, button);
          } else if (state === "accept") {
            await net.respondConnection(
              button.dataset.acceptProfileRequest,
              "accepted"
            );
          }
        } catch (error) {
          console.error("Profile connection action failed:", error);
        }

        await refreshState(net, profile.id, button);
      };
    }

    refreshState(net, profile.id, button);
  }

  function install() {
    const net = getNetwork();

    if (!net || typeof net.showProfile !== "function") {
      return false;
    }

    if (net.showProfile.__mfConnectEnhanced) {
      return true;
    }

    const originalShowProfile = net.showProfile;

    function enhancedShowProfile(profile, isOwn = false) {
      originalShowProfile.call(this, profile, isOwn);
      attachButton(this, profile, isOwn);
    }

    enhancedShowProfile.__mfConnectEnhanced = true;
    net.showProfile = enhancedShowProfile;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = `
        #mfProfileConnect {
          min-width: 132px;
        }

        @media (max-width: 600px) {
          #mfMyProfile .mf-network-actions {
            gap: 8px;
          }

          #mfProfileConnect {
            flex: 1 1 42%;
            min-width: 120px;
          }
        }
      `;

      document.head.appendChild(style);
    }

    console.log("MarketFlow profile Connect button installed.");
    return true;
  }

  if (!install()) {
    const timer = window.setInterval(() => {
      if (install()) {
        window.clearInterval(timer);
      }
    }, 500);

    window.setTimeout(() => {
      window.clearInterval(timer);
    }, 30000);
  }
})();
