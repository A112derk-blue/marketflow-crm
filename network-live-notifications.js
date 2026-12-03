
/* MarketFlow Elite — live social notifications
   Add this script after network.js and the other network scripts in index.html.
   Uses the existing authenticated Supabase client and recipient-scoped RLS.
*/
(() => {
  "use strict";

  const LABELS = {
    like: "liked your post",
    comment: "commented on your post",
    repost: "reposted your post",
    connection_request: "sent you a connection request",
    connection_accepted: "accepted your connection request"
  };

  let channel = null;
  let activeUserId = null;
  let authSubscription = null;
  const seen = new Set();

  const getNetwork = () => window.MarketFlowNetwork || null;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  async function removeSubscription() {
    const net = getNetwork();
    const sb = net?.client?.();
    if (channel && sb) {
      try { await sb.removeChannel(channel); }
      catch (error) { console.warn("MarketFlow social notification unsubscribe:", error); }
    }
    channel = null;
    activeUserId = null;
    seen.clear();
  }

  async function refreshNotificationUI(net) {
    try {
      await net.updateSocialNotificationCount?.();
      if (net.overlay && net.activeSection === "Notifications") {
        await net.loadSocialNotifications?.();
      }
    } catch (error) {
      console.warn("MarketFlow notification refresh:", error);
    }
  }

  async function showToast(net, notification) {
    if (!notification?.id || seen.has(notification.id)) return;
    seen.add(notification.id);

    const sb = net.client?.();
    if (!sb) return;

    try {
      const { data: actor } = await sb
        .from("profiles")
        .select("full_name")
        .eq("id", notification.actor_id)
        .maybeSingle();

      const actorName = actor?.full_name || "A MarketFlow member";
      const label = LABELS[notification.type] || "interacted with you";

      document.querySelector(".mf-social-live-toast")?.remove();

      const toast = document.createElement("button");
      toast.type = "button";
      toast.className = "mf-social-live-toast";
      toast.setAttribute("aria-label", `${actorName} ${label}. Open notifications.`);
      toast.innerHTML = `<strong>${escapeHtml(actorName)}</strong><span>${escapeHtml(label)}</span><small>Tap to view notification</small>`;

      Object.assign(toast.style, {
        position: "fixed", top: "18px", right: "18px", zIndex: "10006",
        width: "min(350px, calc(100vw - 36px))", padding: "15px",
        border: "1px solid #ff7200", borderRadius: "14px",
        background: "#18181b", color: "#fff", textAlign: "left",
        boxShadow: "0 12px 38px #0009", cursor: "pointer",
        font: "14px Arial, sans-serif", lineHeight: "1.5"
      });

      const strong = toast.querySelector("strong");
      const span = toast.querySelector("span");
      const small = toast.querySelector("small");
      Object.assign(strong.style, { display: "block", color: "#ff963d" });
      Object.assign(span.style, { display: "block", marginTop: "3px" });
      Object.assign(small.style, { display: "block", marginTop: "8px", color: "#a1a1aa", fontSize: "11px" });

      const close = () => toast.remove();
      toast.addEventListener("click", async () => {
        close();
        try {
          if (!net.overlay) await net.open?.();
          net.navigationHistory = [];
          net.chatUserId = null;
          net.viewingProfileId = null;
          net.activeSection = "Notifications";
          await net.render?.();
        } catch (error) {
          console.warn("Could not open MarketFlow notifications:", error);
        }
      });
      document.body.appendChild(toast);
      window.setTimeout(close, 8500);
    } catch (error) {
      console.warn("MarketFlow live notification toast:", error);
    }
  }

  async function startForCurrentUser() {
    const net = getNetwork();
    const sb = net?.client?.();
    const user = net?.user?.();
    if (!sb || !user?.id) {
      if (activeUserId) await removeSubscription();
      return;
    }

    if (activeUserId === user.id && channel) return;
    if (channel) await removeSubscription();

    activeUserId = user.id;
    channel = sb
      .channel("marketflow-social-notifications-" + user.id)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: "recipient_id=eq." + user.id
      }, async payload => {
        const notification = payload?.new;
        if (!notification || notification.recipient_id !== user.id) return;
        await refreshNotificationUI(net);
        await showToast(net, notification);
      })
      .subscribe(status => {
        console.log("MarketFlow social notifications:", status);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("MarketFlow social notification channel status:", status);
        }
      });

    await refreshNotificationUI(net);
  }

  function initialize() {
    if (window.__MF_LIVE_SOCIAL_NOTIFICATIONS__) return;
    window.__MF_LIVE_SOCIAL_NOTIFICATIONS__ = true;

    const tryStart = () => {
      const net = getNetwork();
      if (!net) return;

      const sb = net.client?.();
      if (sb?.auth && !authSubscription) {
        const { data } = sb.auth.onAuthStateChange((_event, session) => {
          window.setTimeout(async () => {
            if (session?.user) await startForCurrentUser();
            else {
              await removeSubscription();
              document.querySelector(".mf-social-live-toast")?.remove();
            }
          }, 0);
        });
        authSubscription = data?.subscription || null;
      }
      startForCurrentUser();
    };

    tryStart();
    window.setInterval(tryStart, 2500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
