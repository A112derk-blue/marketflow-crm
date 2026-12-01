
(() => {
  const network = window.MarketFlowNetwork;
  if (!network) {
    console.error("MarketFlow Network must load before message reactions.");
    return;
  }

  const style = document.createElement("style");
  style.textContent = `
    .mf-message-reaction-tools {
      display:flex;
      align-items:center;
      gap:5px;
      flex-wrap:wrap;
      margin-top:7px;
    }
    .mf-message-reaction-tools button {
      background:#19191d;
      color:#eee;
      border:1px solid #393940;
      border-radius:18px;
      padding:5px 8px;
      font-size:13px;
      min-height:30px;
    }
    .mf-message-reaction-tools button.selected {
      background:#382719;
      border-color:#ff7200;
    }
    .mf-message-reaction-picker {
      display:none;
      gap:4px;
      flex-wrap:wrap;
      margin-top:6px;
    }
    .mf-message-reaction-picker.open {
      display:flex;
    }
    .mf-message-reaction-picker button {
      padding:5px 7px;
      font-size:18px;
      background:#29292f;
      color:white;
      border-radius:9px;
    }
    .mf-message-reaction-summary {
      display:flex;
      flex-wrap:wrap;
      gap:5px;
      margin-top:7px;
    }
    .mf-message-reaction-summary span {
      background:#19191d;
      border:1px solid #393940;
      border-radius:20px;
      padding:3px 8px;
      font-size:12px;
    }
  `;
  document.head.appendChild(style);

  const emojis = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  network.messageReactionChannel = null;
  network.messageReactionChannelUser = null;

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

  network.toggleMessageReaction = async function(messageId, emoji, button) {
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

      if (existing) {
        const { error: deleteError } = await sb
          .from("message_reactions")
          .delete()
          .eq("id", existing.id)
          .eq("user_id", user.id);

        if (deleteError) throw deleteError;

        if (existing.reaction !== emoji) {
          const { error: insertError } = await sb
            .from("message_reactions")
            .insert({
              message_id: messageId,
              user_id: user.id,
              reaction: emoji
            });

          if (insertError) throw insertError;
        }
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

      const unread = (messages || [])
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

      const messageIds = (messages || []).map(m => m.id);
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

      const name = this.escape(person.full_name || "MarketFlow member");

      const avatar = person.avatar_url
        ? `<img class="mf-network-avatar" src="${this.escape(person.avatar_url)}" alt="">`
        : `<div class="mf-network-avatar-placeholder">${this.escape(name.charAt(0))}</div>`;

      area.innerHTML = `
        <div class="mf-network-profile">
          ${avatar}
          <div class="mf-network-profile-info">
            <div class="mf-network-profile-name">${name}</div>
            <div class="mf-network-muted">${this.escape(person.headline || "MarketFlow member")}</div>
          </div>
        </div>

        <hr class="mf-network-divider">

        <div class="mf-chat-window">
          <div class="mf-chat-messages" id="mfChatMessages">
            ${
              messages?.length
                ? messages.map(m => {
                    const mine = m.sender_id === user.id;
                    const messageReactions = reactionMap[m.id] || [];

                    const counts = {};
                    messageReactions.forEach(r => {
                      counts[r.reaction] = (counts[r.reaction] || 0) + 1;
                    });

                    const summary = Object.entries(counts)
                      .map(([emoji, count]) =>
                        `<span>${emoji} ${count}</span>`
                      ).join("");

                    const myReaction = messageReactions.find(
                      r => r.user_id === user.id
                    )?.reaction;

                    return `
                      <div class="mf-chat-bubble ${mine ? "mine" : ""}">
                        ${this.escape(m.content)}

                        <div class="mf-chat-time-small">
                          ${this.escape(new Date(m.created_at).toLocaleString())}
                        </div>

                        ${summary
                          ? `<div class="mf-message-reaction-summary">${summary}</div>`
                          : ""}

                        <div class="mf-message-reaction-tools">
                          <button
                            type="button"
                            data-message-react-toggle="${this.escape(m.id)}"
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
                : '<p class="mf-network-muted">This is the beginning of your conversation. Say hello!</p>'
            }
          </div>

          <div class="mf-chat-compose">
            <textarea
              id="mfMessageText"
              maxlength="5000"
              placeholder="Write a message..."
            ></textarea>
            <button class="mf-orange" id="mfSendMessage">Send</button>
          </div>

          <div id="mfMessageStatus" class="mf-network-muted"></div>
        </div>
      `;

      area.querySelectorAll("[data-message-react-toggle]").forEach(button => {
        button.onclick = () => {
          const id = button.dataset.messageReactToggle;
          const picker = area.querySelector(
            `[data-message-react-picker="${id}"]`
          );
          if (picker) picker.classList.toggle("open");
        };
      });

      area.querySelectorAll("[data-message-emoji]").forEach(button => {
        button.onclick = () => this.toggleMessageReaction(
          button.dataset.messageId,
          button.dataset.messageEmoji,
          button
        );
      });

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

  console.log("MarketFlow message reactions loaded.");
})();