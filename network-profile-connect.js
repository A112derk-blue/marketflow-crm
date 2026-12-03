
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

  function confirmDisconnect() {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");

      overlay.className = "mf-disconnect-overlay";

      overlay.innerHTML = `
        <div class="mf-disconnect-modal"
             role="dialog"
             aria-modal="true"
             aria-labelledby="mfDisconnectTitle"
             aria-describedby="mfDisconnectDescription">

          <div class="mf-disconnect-icon">
            <svg viewBox="0 0 24 24"
                 width="27"
                 height="27"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
              <path d="M10 17l5-5-5-5"/>
              <path d="M15 12H3"/>
              <path d="M21 4v16"/>
            </svg>
          </div>

          <h3 id="mfDisconnectTitle">
            Disconnect connection?
          </h3>

          <p id="mfDisconnectDescription">
            Are you sure you want to disconnect from this member?
            You can always send them another connection request later.
          </p>

          <div class="mf-disconnect-actions">
            <button type="button"
                    class="mf-disconnect-cancel">
              Keep connected
            </button>

            <button type="button"
                    class="mf-disconnect-confirm">
              Disconnect
            </button>
          </div>
        </div>
      `;

      const previousOverflow = document.body.style.overflow;
      let settled = false;

      const cancelButton = overlay.querySelector(
        ".mf-disconnect-cancel"
      );

      const confirmButton = overlay.querySelector(
        ".mf-disconnect-confirm"
      );

      function close(confirmed) {
        if (settled) return;

        settled = true;
        overlay.remove();

        document.body.style.overflow = previousOverflow;
        document.removeEventListener("keydown", handleKey);

        resolve(confirmed);
      }

      function handleKey(event) {
        if (event.key === "Escape") {
          close(false);
        }
      }

      cancelButton.addEventListener("click", () => {
        close(false);
      });

      confirmButton.addEventListener("click", () => {
        close(true);
      });

      overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
          close(false);
        }
      });

      document.addEventListener("keydown", handleKey);

      document.body.appendChild(overlay);
      document.body.style.overflow = "hidden";

      cancelButton.focus();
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

        if (state === "disconnect") {
          const confirmed = await confirmDisconnect();

          if (!confirmed) return;
        }

        // Connect and Cancel manage their own button state
        // inside the existing network.js methods.
        // Accept and Disconnect are managed here.
        if (state === "accept" || state === "disconnect") {
          button.disabled = true;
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

          } else if (state === "disconnect") {
            const sb = net.client();

            if (!sb) {
              throw new Error("Please sign in and try again.");
            }

            const connectionId =
              button.dataset.disconnectConnection;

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
          }

        } catch (error) {
          console.error(
            "Profile connection action failed:",
            error
          );

          alert(
            "Could not update connection: " + error.message
          );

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

        /* Disconnect confirmation overlay */

        .mf-disconnect-overlay {
          position: fixed;
          inset: 0;
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(10, 15, 28, .70);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          animation: mfDisconnectFade .2s ease;
        }

        .mf-disconnect-modal {
          box-sizing: border-box;
          width: 100%;
          max-width: 390px;
          padding: 30px 24px 24px;
          border: 1px solid rgba(255,255,255,.5);
          border-radius: 22px;
          background: #ffffff;
          color: #172033;
          text-align: center;
          box-shadow: 0 24px 80px rgba(0,0,0,.28);
          animation: mfDisconnectPop .24s ease;
        }

        .mf-disconnect-icon {
          width: 58px;
          height: 58px;
          margin: 0 auto 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 19px;
          background: #fff0e9;
          color: #e45b32;
        }

        .mf-disconnect-modal h3 {
          margin: 0 0 10px;
          color: #172033;
          font-size: 21px;
          font-weight: 750;
          letter-spacing: -.45px;
          line-height: 1.3;
        }

        .mf-disconnect-modal p {
          margin: 0 auto 25px;
          max-width: 310px;
          color: #687386;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.7;
        }

        .mf-disconnect-actions {
          display: flex;
          gap: 10px;
          width: 100%;
        }

        .mf-disconnect-actions button {
          flex: 1;
          min-width: 0;
          min-height: 47px;
          padding: 10px 12px;
          border: 0;
          border-radius: 12px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition:
            background .2s ease,
            transform .2s ease,
            opacity .2s ease;
        }

        .mf-disconnect-cancel {
          background: #f0f2f5;
          color: #344054;
        }

        .mf-disconnect-cancel:hover {
          background: #e5e8ed;
        }

        .mf-disconnect-confirm {
          background: #e45b32;
          color: #ffffff;
        }

        .mf-disconnect-confirm:hover {
          background: #cf4825;
        }

        .mf-disconnect-actions button:active {
          transform: scale(.97);
        }

        .mf-disconnect-actions button:focus-visible {
          outline: 3px solid rgba(228,91,50,.35);
          outline-offset: 3px;
        }

        @keyframes mfDisconnectFade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes mfDisconnectPop {
          from {
            opacity: 0;
            transform: translateY(12px) scale(.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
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

        @media (max-width: 480px) {
          .mf-disconnect-modal {
            max-width: 340px;
            padding: 26px 19px 20px;
            border-radius: 20px;
          }

          .mf-disconnect-modal h3 {
            font-size: 19px;
          }

          .mf-disconnect-modal p {
            font-size: 13px;
          }

          .mf-disconnect-actions button {
            font-size: 12px;
            min-height: 45px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .mf-disconnect-overlay,
          .mf-disconnect-modal {
            animation: none;
          }

          .mf-disconnect-actions button {
            transition: none;
          }
        }
      `;

      document.head.appendChild(style);
    }

    console.log(
      "MarketFlow profile connection controls installed."
    );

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
