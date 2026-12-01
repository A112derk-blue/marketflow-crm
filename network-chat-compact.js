
(() => {
  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow must load before network-chat-compact.js");
    return;
  }

  const reactions = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  const style = document.createElement("style");
  style.id = "mf-chat-compact-style";

  style.textContent = `
    #mfMessagesArea {
      padding: 0 !important;
      color: #f7f7f8;
    }

    #mfMessagesArea .mf-chat-header {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 5px 0 10px;
      border-bottom: 1px solid #29292f;
      min-width: 0;
    }

    #mfMessagesArea .mf-chat-header .mf-network-avatar,
    #mfMessagesArea .mf-chat-header .mf-network-avatar-placeholder {
      width: 36px;
      height: 36px;
      font-size: 14px;
    }

    #mfMessagesArea .mf-chat-header-info {
      flex: 1;
      min-width: 0;
    }

    #mfMessagesArea .mf-chat-header-name {
      font-size: 13px;
      font-weight: 800;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    #mfMessagesArea .mf-chat-header-subtitle {
      font-size: 10px;
      color: #9999a2;
      margin-top: 2px;
    }

    #mfMessagesArea .mf-chat-back {
      padding: 6px 9px !important;
      background: #222228;
      color: #eee;
      font-size: 11px;
      border-radius: 7px;
    }

    #mfMessagesArea .mf-chat-window {
      display: flex;
      flex-direction: column;
      height: min(65vh, 620px);
      min-height: 300px;
      box-sizing: border-box;
      padding-bottom: 20px;
    }

    #mfMessagesArea .mf-chat-messages {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px 3px;
      overscroll-behavior: contain;
    }

    #mfMessagesArea .mf-chat-message {
      display: flex;
      flex-direction: row;
      align-items: flex-end;
      gap: 6px;
      max-width: 92%;
      align-self: flex-start;
      min-width: 0;
    }

    #mfMessagesArea .mf-chat-message.mine {
      align-self: flex-end;
      flex-direction: row-reverse;
    }

    #mfMessagesArea .mf-chat-message-content {
      display: flex;
      flex-direction: column;
      max-width: calc(100% - 34px);
      min-width: 0;
    }

    #mfMessagesArea .mf-chat-message.mine .mf-chat-message-content {
      align-items: flex-end;
    }

    #mfMessagesArea .mf-chat-avatar-button,
    #mfMessagesArea .mf-chat-header-avatar-button {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      padding: 0 !important;
      margin: 0 0 18px;
      border: 0;
      background: transparent;
      cursor: pointer;
      line-height: 0;
    }

    #mfMessagesArea .mf-chat-header-avatar-button {
      margin: 0;
    }

    #mfMessagesArea .mf-chat-avatar-button .mf-network-avatar,
    #mfMessagesArea .mf-chat-avatar-button .mf-network-avatar-placeholder {
      width: 27px;
      height: 27px;
      min-width: 27px;
      border-radius: 50%;
      object-fit: cover;
      font-size: 11px;
    }

    #mfMessagesArea .mf-chat-header-avatar-button .mf-network-avatar,
    #mfMessagesArea .mf-chat-header-avatar-button .mf-network-avatar-placeholder {
      width: 36px;
      height: 36px;
      min-width: 36px;
      border-radius: 50%;
      object-fit: cover;
    }

    #mfMessagesArea .mf-chat-profile-name {
      padding: 0 !important;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    #mfMessagesArea .mf-chat-profile-name:hover {
      color: #ff963d;
    }

    #mfMessagesArea .mf-chat-bubble {
      max-width: 100%;
      box-sizing: border-box;
      padding: 8px 10px;
      border-radius: 12px 12px 12px 4px;
      background: #222228;
      color: #f5f5f5;
      font-size: 12px;
      line-height: 1.45;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    #mfMessagesArea .mf-chat-message.mine .mf-chat-bubble {
      background: #713300;
      border-radius: 12px 12px 4px 12px;
    }

    #mfMessagesArea .mf-chat-time-small {
      font-size: 9px;
      color: #b9b9c0;
      margin-top: 4px;
    }

    #mfMessagesArea .mf-message-reaction-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 4px;
      min-height: 0;
    }

    #mfMessagesArea .mf-message-reaction-summary {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #19191e;
      border: 1px solid #38383f;
      color: #eee;
      border-radius: 20px;
      padding: 3px 7px;
      font-size: 10px;
      cursor: pointer;
    }

    #mfMessagesArea .mf-message-reaction-summary.mine {
      border-color: #ff7200;
      background: #302014;
    }

    #mfMessagesArea .mf-message-react-trigger {
      background: transparent;
      color: #a1a1aa;
      border: 1px solid #34343b;
      border-radius: 20px;
      padding: 3px 7px !important;
      font-size: 10px;
      line-height: 1.2;
    }

    #mfMessagesArea .mf-message-react-trigger:active {
      color: #ff963d;
    }

    #mfMessagesArea .mf-message-reaction-picker {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 3px;
      padding: 5px;
      margin-top: 4px;
      background: #19191e;
      border: 1px solid #393941;
      border-radius: 9px;
      width: fit-content;
      max-width: 100%;
    }

    #mfMessagesArea .mf-message-reaction-picker.open {
      display: flex;
    }

    #mfMessagesArea .mf-message-reaction-option {
      background: transparent;
      color: white;
      padding: 4px 5px !important;
      font-size: 16px;
      line-height: 1;
      border-radius: 6px;
    }

    #mfMessagesArea .mf-message-reaction-option.active {
      background: #432b19;
      outline: 1px solid #ff7200;
    }

    #mfMessagesArea .mf-chat-compose {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      padding: 9px 0 2px;
      border-top: 1px solid #29292f;
      flex-shrink: 0;
    }

    #mfMessagesArea .mf-chat-compose textarea {
      flex: 1;
      min-width: 0;
      min-height: 38px;
      max-height: 90px;
      resize: none;
      margin: 0 !important;
      padding: 9px 10px !important;
      border-radius: 10px !important;
      font-size: 12px !important;
      line-height: 1.4;
    }

    #mfMessagesArea .mf-chat-compose button {
      min-height: 36px;
      padding: 8px 12px !important;
      border-radius: 9px;
      font-size: 11px;
    }

    #mfMessagesArea .mf-chat-status {
      font-size: 10px;
      color: #ff963d;
      min-height: 13px;
      padding-top: 4px;
    }

    #mfMessagesArea .mf-chat-empty {
      text-align: center;
      color: #9999a2;
      font-size: 12px;
      padding: 30px 12px;
    }

    #mfMessagesArea .mf-chat-row {
      padding: 9px 3px;
      gap: 9px;
    }

    #mfMessagesArea .mf-chat-row .mf-network-avatar,
    #mfMessagesArea .mf-chat-row .mf-network-avatar-placeholder {
      width: 39px;
      height: 39px;
      font-size: 15px;
    }

    #mfMessagesArea .mf-chat-row-name {
      font-size: 12px;
    }

    #mfMessagesArea .mf-chat-preview {
      font-size: 11px;
      margin-top: 3px;
    }

    #mfMessagesArea .mf-chat-time {
      font-size: 9px;
    }

    @media(max-width:600px) {
      #mfMessagesArea .mf-chat-window {
        height: 68vh;
        min-height: 280px;
        padding-bottom: calc(26px + env(safe-area-inset-bottom, 0px));
      }

      #mfMessagesArea .mf-chat-message {
        max-width: 96%;
      }

      #mfMessagesArea .mf-chat-bubble {
        font-size: 12px;
        padding: 8px 9px;
      }

      #mfMessagesArea .mf-chat-compose textarea {
        min-height: 36px;
        font-size: 12px !important;
      }

      #mfMessagesArea .mf-message-reaction-option {
        font-size: 15px;
      }
    }
  `;

  const existingStyle = document.getElementById(style.id);
  if (existingStyle) existingStyle.remove();
  document.head.appendChild(style);

  async function openMemberProfile(memberId) {
    if (!memberId) return;

    try {
      if (typeof network.viewMemberProfile === "function") {
        await network.viewMemberProfile(memberId);
      } else if (typeof network.showProfile === "function") {
        await network.showProfile(memberId);
      } else {
        console.warn("MarketFlow profile-opening function was not found.");
      }
    } catch (error) {
      console.error("Could not open member profile:", error);
    }
  }

  function makeAvatar(profile, extraClass = "") {
    const name = network.escape(profile?.full_name || "Member");
    const avatarUrl = profile?.avatar_url;

    const content = avatarUrl
      ? `<img class="mf-network-avatar" src="${network.escape(avatarUrl)}" alt="${name}">`
      : `<div class="mf-network-avatar-placeholder">${name.charAt(0)}</div>`;

    return `
      <button
        type="button"
        class="${extraClass}"
        data-open-member-profile="${network.escape(profile?.id || "")}"
        aria-label="View ${name}'s profile"
        title="View profile">
        ${content}
      </button>
    `;
  }

  /* =========================================
     MESSAGE REACTIONS
  ========================================= */

  network.toggleMessageReaction = async function(messageId, reaction) {
    const sb = this.client();
    const user = this.user();

    if (!sb || !user || !reactions.includes(reaction)) return;

    try {
      const { data: existing, error } = await sb
        .from("message_reactions")
        .select("message_id,user_id,reaction")
        .eq("message_id", messageId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (existing?.reaction === reaction) {
        const { error: deleteError } = await sb
          .from("message_reactions")
          .delete()
          .eq("message_id", messageId)
          .eq("user_id", user.id);

        if (deleteError) throw deleteError;
      } else if (existing) {
        const { error: updateError } = await sb
          .from("message_reactions")
          .update({ reaction })
          .eq("message_id", messageId)
          .eq("user_id", user.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await sb
          .from("message_reactions")
          .insert({
            message_id: messageId,
            user_id: user.id,
            reaction
          });

        if (insertError) throw insertError;
      }

      await this.renderConversation(this.chatUserId);

    } catch (error) {
      console.error("Message reaction error:", error);
      alert("Could not update message reaction: " + error.message);
    }
  };

  /* =========================================
     COMPACT CONVERSATION
  ========================================= */

  network.renderConversation = async function(memberId) {
    const sb = this.client();
    const user = this.user();
    const area = this.overlay?.querySelector("#mfMessagesArea");

    if (!sb || !user || !area) return;

    this.chatUserId = memberId;
    area.innerHTML = '<div class="mf-network-status">Opening conversation...</div>';

    try {
      const { data: person, error: profileError } = await sb
        .from("profiles")
        .select("id,full_name,headline,avatar_url")
        .eq("id", memberId)
        .single();

      if (profileError) throw profileError;

      const { data: currentPerson } = await sb
        .from("profiles")
        .select("id,full_name,avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      const ownProfile = currentPerson || {
        id: user.id,
        full_name: user.user_metadata?.full_name || "You",
        avatar_url: null
      };

      const { data: messages, error } = await sb
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},recipient_id.eq.${memberId}),and(sender_id.eq.${memberId},recipient_id.eq.${user.id})`
        )
        .order("created_at", { ascending: true })
        .limit(200);

      if (error) throw error;

      const unread = (messages || [])
        .filter(m => m.recipient_id === user.id && !m.read_at)
        .map(m => m.id);

      if (unread.length) {
        const { error: readError } = await sb
          .from("messages")
          .update({ read_at: new Date().toISOString() })
          .in("id", unread)
          .eq("recipient_id", user.id);

        if (readError) console.warn("Could not mark messages as read:", readError);
      }

      const messageIds = (messages || []).map(m => m.id);
      let reactionRows = [];

      if (messageIds.length) {
        const { data, error: reactionError } = await sb
          .from("message_reactions")
          .select("message_id,user_id,reaction")
          .in("message_id", messageIds);

        if (reactionError) {
          console.warn("Could not load message reactions:", reactionError);
        } else {
          reactionRows = data || [];
        }
      }

      const grouped = {};

      reactionRows.forEach(row => {
        grouped[row.message_id] ||= {};
        grouped[row.message_id][row.reaction] ||= {
          count: 0,
          mine: false
        };

        grouped[row.message_id][row.reaction].count++;

        if (row.user_id === user.id) {
          grouped[row.message_id][row.reaction].mine = true;
        }
      });

      const name = this.escape(person.full_name || "MarketFlow member");

      const messageHTML = messages?.length
        ? messages.map(message => {
            const mine = message.sender_id === user.id;
            const senderProfile = mine ? ownProfile : person;
            const reactionsForMessage = grouped[message.id] || {};

            const summaries = Object.entries(reactionsForMessage)
              .map(([emoji, info]) => `
                <button
                  class="mf-message-reaction-summary ${info.mine ? "mine" : ""}"
                  data-message-react="${this.escape(message.id)}"
                  data-message-emoji="${this.escape(emoji)}"
                  aria-label="React with ${emoji}">
                  ${emoji} ${info.count}
                </button>
              `).join("");

            const picker = reactions.map(emoji => `
              <button
                class="mf-message-reaction-option ${reactionsForMessage[emoji]?.mine ? "active" : ""}"
                data-message-react="${this.escape(message.id)}"
                data-message-emoji="${emoji}"
                aria-label="React with ${emoji}">
                ${emoji}
              </button>
            `).join("");

            return `
              <div class="mf-chat-message ${mine ? "mine" : ""}">
                ${makeAvatar(senderProfile, "mf-chat-avatar-button")}

                <div class="mf-chat-message-content">
                  <div class="mf-chat-bubble">
                    ${this.escape(message.content || "")}
                    <div class="mf-chat-time-small">
                      ${this.escape(new Date(message.created_at).toLocaleString())}
                    </div>
                  </div>

                  <div class="mf-message-reaction-line">
                    ${summaries}
                    <button
                      class="mf-message-react-trigger"
                      data-toggle-message-picker="${this.escape(message.id)}">
                      ☺ React
                    </button>
                  </div>

                  <div
                    class="mf-message-reaction-picker"
                    data-message-picker="${this.escape(message.id)}">
                    ${picker}
                  </div>
                </div>
              </div>
            `;
          }).join("")
        : '<div class="mf-chat-empty">This is the beginning of your conversation.<br>Say hello! 👋</div>';

      area.innerHTML = `
        <div class="mf-chat-header">
          <button class="mf-chat-back" id="mfChatBack">←</button>
          ${makeAvatar(person, "mf-chat-header-avatar-button")}
          <div class="mf-chat-header-info">
            <button
              type="button"
              class="mf-chat-profile-name mf-chat-header-name"
              data-open-member-profile="${this.escape(person.id)}">
              ${name}
            </button>
            <div class="mf-chat-header-subtitle">
              ${this.escape(person.headline || "MarketFlow member")}
            </div>
          </div>
        </div>

        <div class="mf-chat-window">
          <div class="mf-chat-messages" id="mfChatMessages">
            ${messageHTML}
          </div>

          <div class="mf-chat-compose">
            <textarea
              id="mfMessageText"
              maxlength="5000"
              rows="1"
              placeholder="Write a message..."></textarea>
            <button class="mf-orange" id="mfSendMessage">Send</button>
          </div>

          <div id="mfMessageStatus" class="mf-chat-status"></div>
        </div>
      `;

      area.querySelector("#mfChatBack").onclick = async () => {
        this.chatUserId = null;
        await this.renderInbox();
      };

      area.querySelectorAll("[data-open-member-profile]").forEach(button => {
        button.onclick = () => {
          openMemberProfile(button.dataset.openMemberProfile);
        };
      });

      const input = area.querySelector("#mfMessageText");
      const send = area.querySelector("#mfSendMessage");

      const sendMessage = () => this.sendMessage(memberId);

      send.onclick = sendMessage;

      input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          sendMessage();
        }
      });

      area.querySelectorAll("[data-toggle-message-picker]").forEach(button => {
        button.onclick = () => {
          const id = button.dataset.toggleMessagePicker;
          const picker = area.querySelector(
            `[data-message-picker="${id}"]`
          );

          if (picker) picker.classList.toggle("open");
        };
      });

      area.querySelectorAll("[data-message-react]").forEach(button => {
        button.onclick = () => {
          this.toggleMessageReaction(
            button.dataset.messageReact,
            button.dataset.messageEmoji
          );
        };
      });

      const chat = area.querySelector("#mfChatMessages");
      chat.scrollTop = chat.scrollHeight;

      await this.updateUnreadMessageCount();

    } catch (error) {
      console.error("Compact conversation error:", error);
      area.textContent = "Could not open this conversation: " + error.message;
    }
  };

  console.log("MarketFlow compact chat, clickable profile pictures and message reactions loaded.");
})();
