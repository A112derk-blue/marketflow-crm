
(() => {
  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow Network must load before message reactions.");
    return;
  }

  /* =========================================
     COMPACT MARKETFLOW MESSAGING DESIGN
  ========================================= */

  const style = document.createElement("style");
  style.id = "mf-compact-message-reactions-style";

  style.textContent = `
    #mfMessagesArea {
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
      overflow: hidden;
    }

    #mfMessagesArea .mf-network-profile {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px;
      min-height: 52px;
      flex-shrink: 0;
    }

    #mfMessagesArea .mf-network-avatar,
    #mfMessagesArea .mf-network-avatar-placeholder {
      width: 36px;
      height: 36px;
      min-width: 36px;
      border-radius: 50%;
    }

    #mfMessagesArea .mf-network-profile-info {
      min-width: 0;
    }

    #mfMessagesArea .mf-network-profile-name {
      font-size: 13px;
      font-weight: 700;
      line-height: 1.3;
    }

    #mfMessagesArea .mf-network-profile-info .mf-network-muted {
      font-size: 10px;
      line-height: 1.3;
      margin-top: 2px;
    }

    #mfMessagesArea .mf-network-divider {
      margin: 3px 0;
      opacity: .35;
      flex-shrink: 0;
    }

    #mfMessagesArea .mf-chat-window {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
      gap: 5px;
    }

    #mfMessagesArea .mf-chat-messages {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 120px;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      padding: 9px 9px 5px;
      gap: 7px;
      scroll-behavior: smooth;
    }

    #mfMessagesArea .mf-chat-bubble {
      width: fit-content;
      max-width: 82%;
      padding: 8px 10px 6px;
      margin: 0;
      border-radius: 12px 12px 12px 4px;
      font-size: 12px;
      line-height: 1.45;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    #mfMessagesArea .mf-chat-bubble.mine {
      align-self: flex-end;
      border-radius: 12px 12px 4px 12px;
    }

    #mfMessagesArea .mf-chat-time-small {
      font-size: 9px;
      opacity: .62;
      margin-top: 4px;
      text-align: right;
      line-height: 1.2;
    }

    /* Reaction controls */

    #mfMessagesArea .mf-message-reaction-tools {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 5px;
    }

    #mfMessagesArea .mf-message-reaction-tools button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 23px;
      padding: 3px 7px;
      border-radius: 15px;
      border: 1px solid rgba(255,255,255,.12);
      background: rgba(0,0,0,.16);
      color: inherit;
      font-size: 10px;
      line-height: 1;
      cursor: pointer;
    }

    #mfMessagesArea .mf-message-reaction-tools button:active {
      transform: scale(.96);
    }

    #mfMessagesArea .mf-message-reaction-picker {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 5px;
      padding: 5px;
      width: fit-content;
      max-width: 100%;
      background: #17171b;
      border: 1px solid #35353c;
      border-radius: 10px;
    }

    #mfMessagesArea .mf-message-reaction-picker.open {
      display: flex;
    }

    #mfMessagesArea .mf-message-reaction-picker button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 29px;
      height: 29px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 8px;
      background: #25252b;
      color: white;
      font-size: 16px;
      cursor: pointer;
    }

    #mfMessagesArea .mf-message-reaction-picker button.selected {
      background: rgba(255,114,0,.17);
      border-color: #ff7200;
    }

    #mfMessagesArea .mf-message-reaction-summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin-top: 5px;
    }

    #mfMessagesArea .mf-message-reaction-summary span {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 20px;
      padding: 2px 6px;
      border-radius: 12px;
      background: rgba(0,0,0,.17);
      border: 1px solid rgba(255,255,255,.1);
      font-size: 10px;
      line-height: 1;
    }

    /* Compact message composer */

    #mfMessagesArea .mf-chat-compose {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      padding: 7px 8px;
      margin: 0;
      border-top: 1px solid rgba(255,255,255,.09);
      flex-shrink: 0;
    }

    #mfMessagesArea #mfMessageText {
      flex: 1;
      width: 0;
      min-width: 0;
      min-height: 37px;
      max-height: 90px;
      resize: vertical;
      padding: 9px 11px;
      border-radius: 11px;
      font-size: 12px;
      line-height: 1.4;
    }

    #mfMessagesArea #mfSendMessage {
      min-height: 36px;
      min-width: 55px;
      padding: 7px 12px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 700;
      flex-shrink: 0;
    }

    #mfMessagesArea #mfMessageStatus {
      padding: 0 9px 5px;
      font-size: 10px;
      flex-shrink: 0;
    }

    #mfMessagesArea .mf-network-status {
      padding: 10px;
      font-size: 12px;
    }

    @media (max-width: 600px) {
      #mfMessagesArea .mf-chat-bubble {
        max-width: 88%;
        font-size: 12px;
      }

      #mfMessagesArea .mf-chat-messages {
        padding: 7px 7px 4px;
        gap: 6px;
      }

      #mfMessagesArea .mf-chat-compose {
        padding: 6px;
        gap: 5px;
      }

      #mfMessagesArea #mfMessageText {
        min-height: 35px;
        padding: 8px 9px;
      }

      #mfMessagesArea #mfSendMessage {
        min-width: 51px;
        padding: 7px 9px;
      }
    }
  `;

  const oldStyle = document.getElementById(
    "mf-compact-message-reactions-style"
  );

  if (oldStyle) oldStyle.remove();

  document.head.appendChild(style);

  const emojis = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  network.messageReactionChannel = null;
  network.messageReactionChannelUser = null;

  /* =========================================
     REAL-TIME MESSAGE REACTION UPDATES
  ========================================= */

  network.ensureMessageReactionChannel = async function(memberId) {
    const sb = this.client();
    const user = this.user();

    if (!sb || !user) return;

    if (
      this.messageReactionChannel &&
      this.messageReactionChannelUser === memberId
    ) return;

    if (this.messageReactionChannel) {
      await sb.removeChannel(this.messageReactionChannel);
      this.messageReactionChannel = null;
    }

    this.messageReactionChannelUser = memberId;

    this.messageReactionChannel = sb
      .channel("mf-message-reactions-" + user.id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "message_reactions"
        },
        async () => {
          if (
            this.activeSection === "Messages" &&
            this.chatUserId === memberId
          ) {
            await this.renderConversation(memberId);
          }
        }
      )
      .subscribe();
  };

  /* =========================================
     ADD, CHANGE OR REMOVE A REACTION
  ========================================= */

  network.toggleMessageReaction = async function(
    messageId,
    emoji,
    button
  ) {
    const sb = this.client();
    const user = this.user();

    if (!sb || !user || !emojis.includes(emoji)) return;

    if (button) button.disabled = true;

    try {
      const { data: existing, error: checkError } = await sb
        .from("message_reactions")
        .select("id,reaction")
        .eq("message_id", messageId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing && existing.reaction === emoji) {
        const { error } = await sb
          .from("message_reactions")
          .delete()
          .eq("id", existing.id)
          .eq("user_id", user.id);

        if (error) throw error;

      } else if (existing) {
        const { error } = await sb
          .from("message_reactions")
          .update({ reaction: emoji })
          .eq("id", existing.id)
          .eq("user_id", user.id);

        if (error) throw error;

      } else {
        const { error } = await sb
          .from("message_reactions")
          .insert({
            message_id: messageId,
            user_id: user.id,
            reaction: emoji
          });

        if (error) throw error;
      }

      await this.renderConversation(this.chatUserId);

    } catch (error) {
      console.error("Message reaction error:", error);
      alert("Could not update message reaction: " + error.message);

      if (button) button.disabled = false;
    }
  };

  /* =========================================
     RENDER COMPACT CONVERSATION
  ========================================= */

  network.renderConversation = async function(memberId) {
    const sb = this.client();
    const user = this.user();
    const area = this.overlay?.querySelector("#mfMessagesArea");

    if (!sb || !user || !area) return;

    area.innerHTML =
      '<div class="mf-network-status">Opening conversation...</div>';

    try {
      const { data: person, error: profileError } = await sb
        .from("profiles")
        .select("id,full_name,headline,avatar_url")
        .eq("id", memberId)
        .single();

      if (profileError) throw profileError;

      const { data: messages, error } = await sb
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},recipient_id.eq.${memberId}),and(sender_id.eq.${memberId},recipient_id.eq.${user.id})`
        )
        .order("created_at", { ascending: true })
        .limit(200);

      if (error) throw error;

      const messageList = messages || [];

      /* Mark incoming messages as read */

      const unread = messageList
        .filter(m => m.recipient_id === user.id && !m.read_at)
        .map(m => m.id);

      if (unread.length) {
        const { error: readError } = await sb
          .from("messages")
          .update({ read_at: new Date().toISOString() })
          .in("id", unread)
          .eq("recipient_id", user.id);

        if (readError) console.warn(readError);
      }

      /* Load reactions */

      const messageIds = messageList.map(m => m.id);
      let reactions = [];

      if (messageIds.length) {
        const { data, error: reactionError } = await sb
          .from("message_reactions")
          .select("message_id,user_id,reaction")
          .in("message_id", messageIds);

        if (reactionError) throw reactionError;

        reactions = data || [];
      }

      const reactionMap = {};

      reactions.forEach(r => {
        if (!reactionMap[r.message_id]) {
          reactionMap[r.message_id] = [];
        }

        reactionMap[r.message_id].push(r);
      });

      /* Conversation header */

      const name = this.escape(
        person.full_name || "MarketFlow member"
      );

      const avatar = person.avatar_url
        ? `<img class="mf-network-avatar" src="${this.escape(person.avatar_url)}" alt="">`
        : `<div class="mf-network-avatar-placeholder">${this.escape(name.charAt(0))}</div>`;

      area.innerHTML = `
        <div class="mf-network-profile">
          ${avatar}

          <div class="mf-network-profile-info">
            <div class="mf-network-profile-name">${name}</div>
            <div class="mf-network-muted">
              ${this.escape(person.headline || "MarketFlow member")}
            </div>
          </div>
        </div>

        <hr class="mf-network-divider">

        <div class="mf-chat-window">

          <div class="mf-chat-messages" id="mfChatMessages">

            ${
              messageList.length
                ? messageList.map(m => {
                    const mine = m.sender_id === user.id;

                    const messageReactions =
                      reactionMap[m.id] || [];

                    const counts = {};

                    messageReactions.forEach(r => {
                      counts[r.reaction] =
                        (counts[r.reaction] || 0) + 1;
                    });

                    const summary = Object.entries(counts)
                      .map(([emoji, count]) =>
                        `<span>${emoji} ${count}</span>`
                      )
                      .join("");

                    const myReaction = messageReactions.find(
                      r => r.user_id === user.id
                    )?.reaction;

                    return `
                      <div class="mf-chat-bubble ${mine ? "mine" : ""}">

                        <div class="mf-chat-message-content">
                          ${this.escape(m.content)}
                        </div>

                        <div class="mf-chat-time-small">
                          ${this.escape(
                            new Date(m.created_at).toLocaleString()
                          )}
                        </div>

                        ${
                          summary
                            ? `
                              <div class="mf-message-reaction-summary">
                                ${summary}
                              </div>
                            `
                            : ""
                        }

                        <div class="mf-message-reaction-tools">
                          <button
                            type="button"
                            data-message-react-toggle="${this.escape(m.id)}"
                            aria-label="Open message reactions"
                            aria-expanded="false"
                          >${myReaction || "☺"} React</button>
                        </div>

                        <div
                          class="mf-message-reaction-picker"
                          data-message-react-picker="${this.escape(m.id)}"
                        >
                          ${emojis.map(emoji => `
                            <button
                              type="button"
                              class="${myReaction === emoji ? "selected" : ""}"
                              data-message-id="${this.escape(m.id)}"
                              data-message-emoji="${emoji}"
                              aria-label="React with ${emoji}"
                            >${emoji}</button>
                          `).join("")}
                        </div>

                      </div>
                    `;
                  }).join("")
                : `
                  <p class="mf-network-muted">
                    This is the beginning of your conversation. Say hello!
                  </p>
                `
            }

          </div>

          <div class="mf-chat-compose">
            <textarea
              id="mfMessageText"
              maxlength="5000"
              placeholder="Write a message..."
              aria-label="Write a message"
            ></textarea>

            <button
              class="mf-orange"
              id="mfSendMessage"
              type="button"
            >Send</button>
          </div>

          <div id="mfMessageStatus" class="mf-network-muted"></div>

        </div>
      `;

      /* Open and close reaction picker */

      area.querySelectorAll(
        "[data-message-react-toggle]"
      ).forEach(button => {
        button.onclick = () => {
          const id = button.dataset.messageReactToggle;

          const picker = area.querySelector(
            `[data-message-react-picker="${id}"]`
          );

          if (!picker) return;

          const willOpen = !picker.classList.contains("open");

          area.querySelectorAll(
            ".mf-message-reaction-picker.open"
          ).forEach(item => item.classList.remove("open"));

          area.querySelectorAll(
            "[data-message-react-toggle]"
          ).forEach(item => {
            item.setAttribute("aria-expanded", "false");
          });

          if (willOpen) {
            picker.classList.add("open");
            button.setAttribute("aria-expanded", "true");
          }
        };
      });

      /* Select an emoji */

      area.querySelectorAll(
        "[data-message-emoji]"
      ).forEach(button => {
        button.onclick = () => this.toggleMessageReaction(
          button.dataset.messageId,
          button.dataset.messageEmoji,
          button
        );
      });

      /* Send messages */

      const send = area.querySelector("#mfSendMessage");
      const input = area.querySelector("#mfMessageText");

      const sendMessage = () => this.sendMessage(memberId);

      send.onclick = sendMessage;

      input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          sendMessage();
        }
      });

      /* Keep latest messages visible */

      const chat = area.querySelector("#mfChatMessages");

      chat.scrollTop = chat.scrollHeight;

      await this.ensureMessageReactionChannel(memberId);
      await this.updateUnreadMessageCount();

    } catch (error) {
      console.error(error);

      area.textContent =
        "Could not open this conversation: " + error.message;
    }
  };

  console.log("MarketFlow compact message reactions loaded.");
})();
