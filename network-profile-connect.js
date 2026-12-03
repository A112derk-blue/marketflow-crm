
/* MarketFlow Elite — Member profile connections
   Supports sending, cancelling, accepting and disconnecting.
   Uses the existing connections table and Supabase RLS policies.
*/
(() => {
  "use strict";

  const STYLE_ID = "mf-profile-connect-style";

  function getNetwork() {
    return window.MarketFlowNetwork || null;
  }

  function setButton(button, state, memberId, connectionId) {
    button.disabled = false;

    button.removeAttribute("data-connect");
    button.removeAttribute("data-cancel-connect");
    button.removeAttribute("data-accept-profile-request");
    button.removeAttribute("data-disconnect-connection");

    button.classList.remove("mf-orange", "mf-dark");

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
      button.textContent = "Disconnect";
      button.classList.add("mf-dark");
      button.dataset.disconnectConnection = connectionId;

    } else {
      button.textContent = "Request declined";
      button.classList.add("mf-dark");
      button.disabled = true;
    }
  }

  async function refreshState(net, profileId, button) {
    const sb = net.client();
    const user = net.user();

    if (!sb || !user || !profileId || user.id === profileId || !button) {
      return;
    }

    button.disabled = true;
    button.textContent = "Checking...";

    try {
      const { data, error } = await sb
        .from("connections")
        .select("id,requester_id,receiver_id,status")
        .or(
          `and(requester_id.eq.${user.id},receiver_id.eq.${profileId}),and(requester_id.eq.${profileId},receiver_id.eq.${user.id})`
        )
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setButton(button, "none", profileId);

      } else if (data.status === "accepted") {
        setButton(button, "connected", profileId, data.id);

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
      console.error("Could not check profile connection:", error);
      button.textContent = "Connection unavailable";
      button.disabled = true;
      button.classList.add("mf-dark");
    }
  }

  async function disconnectMember(net, connectionId) {
    const sb = net.client();

    if (!sb || !connectionId) {
      throw new Error("Connection information is unavailable.");
    }

    const confirmed = window.confirm(
      "Are you sure you want to disconnect from this member?"
    );

    if (!confirmed) return false;

    const { data, error } = await sb
      .from("connections")
      .delete()
      .eq("id", connectionId)
      .eq("status", "accepted")
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error(
        "The connection could not be removed. Please refresh and try again."
      );
    }

    return true;
  }
  function confirmDisconnect() {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "mf-disconnect-overlay";
      overlay.innerHTML = `
        <div class="mf-disconnect-modal" role="dialog"
             aria-modal="true" aria-labelledby="mfDisconnectTitle">
          <div class="mf-disconnect-icon">!</div>
          <h3 id="mfDisconnectTitle">Disconnect connection?</h3>
          <p>
            Are you sure you want to disconnect from this member?
            You can send them another connection request later.
          </p>
          <div class="mf-disconnect-actions">
            <button type="button" class="mf-disconnect-cancel">
              Keep connected
            </button>
            <button type="button" class="mf-disconnect-confirm">
              Disconnect
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      document.body.style.overflow = "hidden";

      const close = (confirmed) => {
        overlay.remove();
        document.body.style.overflow = "";
        document.removeEventListener("keydown", handleKey);
        resolve(confirmed);
      };

      const handleKey = (event) => {
        if (event.key === "Escape") close(false);
      };

      overlay.querySelector(".mf-disconnect-cancel")
        .addEventListener("click", () => close(false));

      overlay.querySelector(".mf-disconnect-confirm")
        .addEventListener("click", () => close(true));

      overlay.addEventListener("click", (event) => {
        if (event.target === overlay) close(false);
      });

      document.addEventListener("keydown", handleKey);
    });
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
              : button.dataset.disconnectConnection
                ? "disconnect"
                : "";

        if (!state) return;

        if (
          state === "disconnect" &&
          !window.confirm(
            "Are you sure you want to disconnect from this member?"
          )
        ) {
          return;
        }

        button.disabled = true;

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

          } else if (state === "disconnect") {
            const sb = net.client();

            if (!sb) {
              throw new Error("Please sign in and try again.");
            }

            const connectionId = button.dataset.disconnectConnection;

            const { data, error } = await sb
              .from("connections")
              .delete()
              .eq("id", connectionId)
              .eq("status", "accepted")
              .select("id")
              .maybeSingle();

            if (error) throw error;

            if (!data) {
              throw new Error(
                "Connection could not be removed. Please refresh and try again."
              );
            }

            alert("You have disconnected from this member.");
          }

        } catch (error) {
          console.error("Profile connection action failed:", error);
          alert("Could not update connection: " + error.message);

        } finally {
          await refreshState(net, profile.id, button);
        }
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

    console.log("MarketFlow profile connection controls installed.");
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
