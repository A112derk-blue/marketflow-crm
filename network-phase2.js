
(() => {
  const network = window.MarketFlowNetwork;
  if (!network) {
    console.error("MarketFlow Network must load before network-phase2.js");
    return;
  }

  const reactions = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  const style = document.createElement("style");
  style.textContent = `
    .mf-reaction-row{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}
    .mf-reaction-button{background:#222228;color:#eee;border:1px solid #38383f!important;padding:8px 11px!important}
    .mf-reaction-button.active{background:#382719;color:#ff963d;border:1px solid #ff7200!important}
    .mf-reaction-button:disabled{opacity:.6}
    .mf-comment-highlight{background:#33200f!important;border:1px solid #ff7200!important;border-radius:9px;padding:12px!important}
  `;
  document.head.appendChild(style);

  // Replace the old Like system with emoji reactions.
  network.renderPostCollection = async function(posts, feed) {
    const sb = this.client();
    const user = this.user();
    if (!feed || !sb) return;

    if (!posts.length) {
      feed.innerHTML = '<p class="mf-network-muted">No posts to show yet.</p>';
      return;
    }

    const ids = [...new Set(posts.map(p => p.user_id))];
    const postIds = posts.map(p => p.id);

    const [pr, rr, cr, repostResult, bookmarks] = await Promise.all([
      sb.from("profiles").select("id,full_name,headline,avatar_url").in("id", ids),
      sb.from("post_reactions").select("post_id,user_id,reaction").in("post_id", postIds),
      sb.from("post_comments").select("post_id").in("post_id", postIds),
      sb.from("post_reposts").select("post_id,user_id").in("post_id", postIds),
      sb.from("post_bookmarks").select("post_id,user_id").eq("user_id", user.id).in("post_id", postIds)
    ]);

    for (const result of [pr, rr, cr, repostResult, bookmarks]) {
      if (result.error) throw result.error;
    }

    const profileMap = {};
    (pr.data || []).forEach(p => profileMap[p.id] = p);

    const counts = {};
    const myReactions = {};
    const comments = {};
    const reposts = {};
    const reposted = new Set();
    const bookmarked = new Set();

    (rr.data || []).forEach(r => {
      counts[r.post_id] ||= {};
      counts[r.post_id][r.reaction] = (counts[r.post_id][r.reaction] || 0) + 1;
      if (r.user_id === user.id) myReactions[r.post_id] = r.reaction;
    });

    (cr.data || []).forEach(c => {
      comments[c.post_id] = (comments[c.post_id] || 0) + 1;
    });

    (repostResult.data || []).forEach(r => {
      reposts[r.post_id] = (reposts[r.post_id] || 0) + 1;
      if (r.user_id === user.id) reposted.add(r.post_id);
    });

    (bookmarks.data || []).forEach(b => bookmarked.add(b.post_id));

    feed.innerHTML = posts.map(post => {
      const p = profileMap[post.user_id] || {};
      const name = this.escape(p.full_name || "MarketFlow member");
      const initial = this.escape((p.full_name || "M").charAt(0).toUpperCase());

      const avatar = p.avatar_url
        ? `<img class="mf-network-avatar" src="${this.escape(p.avatar_url)}" alt="${name}">`
        : `<div class="mf-network-avatar-placeholder">${initial}</div>`;

      const media =
        post.media_type === "image" && post.media_url
          ? `<img class="mf-network-media" src="${this.escape(post.media_url)}" alt="Post image">`
          : post.media_type === "video" && post.media_url
            ? `<video class="mf-network-media" src="${this.escape(post.media_url)}" controls playsinline></video>`
            : "";

      const del = post.user_id === user.id
        ? `<div class="mf-network-post-actions"><button class="mf-delete" data-delete-post="${this.escape(post.id)}">Delete post</button></div>`
        : "";

      const reactionButtons = reactions.map(emoji => {
        const count = counts[post.id]?.[emoji] || 0;
        const active = myReactions[post.id] === emoji;
        return `<button class="mf-reaction-button ${active ? "active" : ""}"
          data-react-post="${this.escape(post.id)}"
          data-reaction="${emoji}"
          aria-label="${emoji} reaction">${emoji} ${count || ""}</button>`;
      }).join("");

      const isReposted = reposted.has(post.id);
      const isBookmarked = bookmarked.has(post.id);

      return `<article class="mf-network-card">
        <div class="mf-post-person" data-view-profile="${this.escape(post.user_id)}">
          ${avatar}
          <div class="mf-network-profile-info">
            <div class="mf-network-profile-name">${name}</div>
            <div class="mf-network-muted">${this.escape(p.headline || "")}</div>
            <div class="mf-network-muted">${this.escape(new Date(post.created_at).toLocaleString())}</div>
          </div>
        </div>

        ${post.content ? `<div class="mf-network-post">${this.escape(post.content)}</div>` : ""}
        ${media}

        <div class="mf-network-like-row">
          <div class="mf-reaction-row">${reactionButtons}</div>
        </div>

        <div class="mf-post-like-row">
          <button class="mf-social-button" data-toggle-comments="${this.escape(post.id)}">💬 Comment</button>
          <span class="mf-social-count" data-comment-count="${this.escape(post.id)}">${comments[post.id] || 0}</span>

          <button class="mf-social-button ${isReposted ? "selected" : ""}" data-repost-post="${this.escape(post.id)}">${isReposted ? "↻ Reposted" : "↻ Repost"}</button>
          <span class="mf-social-count">${reposts[post.id] || 0}</span>

          <button class="mf-social-button ${isBookmarked ? "selected" : ""}" data-bookmark-post="${this.escape(post.id)}">${isBookmarked ? "★ Saved" : "☆ Bookmark"}</button>
        </div>

        <div class="mf-comments-panel" data-comments-panel="${this.escape(post.id)}"></div>
        ${del}
      </article>`;
    }).join("");

    feed.querySelectorAll("[data-delete-post]").forEach(b =>
      b.onclick = () => {
        const post = posts.find(p => p.id === b.dataset.deletePost);
        if (post) this.deletePost(post);
      }
    );

    feed.querySelectorAll("[data-react-post]").forEach(b =>
      b.onclick = () => this.toggleReaction(b.dataset.reactPost, b.dataset.reaction, b)
    );

    feed.querySelectorAll("[data-toggle-comments]").forEach(b =>
      b.onclick = () => this.toggleComments(b.dataset.toggleComments)
    );

    feed.querySelectorAll("[data-repost-post]").forEach(b =>
      b.onclick = () => this.toggleRepost(b.dataset.repostPost, b)
    );

    feed.querySelectorAll("[data-bookmark-post]").forEach(b =>
      b.onclick = () => this.toggleBookmark(b.dataset.bookmarkPost, b)
    );

    feed.querySelectorAll("[data-view-profile]").forEach(b =>
      b.onclick = () => this.viewMemberProfile(b.dataset.viewProfile)
    );
  };

  // Add, change or remove a reaction.
  network.toggleReaction = async function(postId, reaction, button) {
    const sb = this.client();
    const user = this.user();
    if (!sb || !user || !reactions.includes(reaction)) return;

    button.disabled = true;

    try {
      const { data: post, error: postError } = await sb
        .from("posts").select("user_id").eq("id", postId).maybeSingle();

      if (postError) throw postError;

      const { data: existing, error } = await sb
        .from("post_reactions")
        .select("id,reaction")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (existing?.reaction === reaction) {
        const result = await sb.from("post_reactions")
          .delete().eq("post_id", postId).eq("user_id", user.id);
        if (result.error) throw result.error;
      } else if (existing) {
        const result = await sb.from("post_reactions")
          .update({ reaction })
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (result.error) throw result.error;

        if (post?.user_id) {
          await this.createSocialNotification(post.user_id, "reaction", {
            post_id: postId,
            reaction_emoji: reaction
          });
        }
      } else {
        const result = await sb.from("post_reactions")
          .insert({ post_id: postId, user_id: user.id, reaction });
        if (result.error) throw result.error;

        if (post?.user_id) {
          await this.createSocialNotification(post.user_id, "reaction", {
            post_id: postId,
            reaction_emoji: reaction
          });
        }
      }

      await this.refreshCurrentFeed();
    } catch (error) {
      console.error("Reaction error:", error);
      alert("Could not update reaction: " + error.message);
      button.disabled = false;
    }
  };

  // Comments now save their exact comment ID in the notification.
  network.submitComment = async function(postId, input, panel) {
    const sb = this.client();
    const user = this.user();
    if (!sb || !user || !input) return;

    const content = input.value.trim();
    if (!content) return;

    const button = panel.querySelector("[data-submit-comment]");
    button.disabled = true;
    button.textContent = "Sending...";

    try {
      const { data: post, error: postError } = await sb
        .from("posts").select("user_id").eq("id", postId).maybeSingle();

      if (postError) throw postError;

      const { data: comment, error } = await sb
        .from("post_comments")
        .insert({ post_id: postId, user_id: user.id, content })
        .select("id")
        .single();

      if (error) throw error;

      if (post?.user_id) {
        await this.createSocialNotification(post.user_id, "comment", {
          post_id: postId,
          comment_id: comment.id
        });
      }

      await this.loadComments(postId, panel);

      const count = panel.closest("article")?.querySelector(`[data-comment-count="${postId}"]`);
      if (count) count.textContent = String(Number(count.textContent || 0) + 1);

    } catch (error) {
      console.error(error);
      alert("Could not post comment: " + error.message);
      button.disabled = false;
      button.textContent = "Send";
    }
  };

  // Give each comment a permanent target ID.
  const originalLoadComments = network.loadComments;
  network.loadComments = async function(postId, panel) {
    const sb = this.client();
    if (!sb || !panel) return;

    panel.innerHTML = '<div class="mf-network-muted">Loading comments...</div>';

    try {
      const { data: comments, error } = await sb
        .from("post_comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (error) throw error;

      let profileMap = {};
      if (comments?.length) {
        const ids = [...new Set(comments.map(c => c.user_id))];
        const { data: profiles, error: profileError } = await sb
          .from("profiles").select("id,full_name").in("id", ids);

        if (profileError) throw profileError;
        (profiles || []).forEach(p => profileMap[p.id] = p);
      }

      panel.innerHTML = `<div class="mf-comments-list">
        ${comments?.length ? comments.map(c => `
          <div class="mf-comment" id="mf-comment-${this.escape(c.id)}">
            <strong>${this.escape(profileMap[c.user_id]?.full_name || "MarketFlow member")}</strong>
            <div>${this.escape(c.content || "")}</div>
            <div class="mf-network-muted">${this.escape(new Date(c.created_at).toLocaleString())}</div>
          </div>
        `).join("") : '<p class="mf-network-muted">No comments yet. Start the conversation.</p>'}
      </div>
      <div class="mf-comment-compose">
        <input type="text" maxlength="2000" placeholder="Write a comment..." data-comment-input="${this.escape(postId)}">
        <button class="mf-orange" data-submit-comment="${this.escape(postId)}">Send</button>
      </div>`;

      const input = panel.querySelector("[data-comment-input]");
      const send = () => this.submitComment(postId, input, panel);
      panel.querySelector("[data-submit-comment]").onclick = send;

      input.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          send();
        }
      });
    } catch (error) {
      console.error(error);
      panel.textContent = "Could not load comments: " + error.message;
    }
  };

  // Open the actual post, and optionally the exact comment.
  network.openPostFromNotification = async function(postId, commentId = null) {
    const sb = this.client();
    if (!sb || !postId) return;

    if (!this.overlay) await this.open();

    this.navigationHistory = [];
    this.chatUserId = null;
    this.viewingProfileId = null;
    this.activeSection = "Home";

    await this.render();

    try {
      const { data: post, error } = await sb
        .from("posts").select("*").eq("id", postId).maybeSingle();

      if (error) throw error;

      if (!post) {
        alert("This post may have been deleted.");
        return;
      }

      const feed = this.overlay?.querySelector("#mfFeed");
      if (!feed) return;

      await this.renderPostCollection([post], feed);

      if (commentId) {
        const panel = feed.querySelector(`[data-comments-panel="${postId}"]`);
        if (panel) {
          panel.classList.add("open");
          await this.loadComments(postId, panel);

          const target = document.getElementById("mf-comment-" + commentId);
          if (target) {
            target.classList.add("mf-comment-highlight");
            target.scrollIntoView({ behavior: "smooth", block: "center" });
          } else {
            panel.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }
      } else {
        feed.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      console.error("Could not open notification post:", error);
      alert("Could not open this post: " + error.message);
    }
  };

  // Notification clicks now open the right destination.
  network.openSocialNotification = async function(item) {
    const sb = this.client();
    const user = this.user();
    if (!sb || !user || !item) return;

    const { error } = await sb.from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", item.id)
      .eq("recipient_id", user.id);

    if (error) console.warn("Could not mark notification as read:", error);

    await this.updateSocialNotificationCount();

    if (item.type === "connection_request" || item.type === "connection_accepted") {
      await this.viewMemberProfile(item.actor_id);
      return;
    }

    if (["like", "reaction", "repost"].includes(item.type) && item.post_id) {
      await this.openPostFromNotification(item.post_id);
      return;
    }

    if (item.type === "comment" && item.post_id) {
      await this.openPostFromNotification(item.post_id, item.comment_id);
      return;
    }

    await this.viewMemberProfile(item.actor_id);
  };

  // Refresh notification labels and use the new routing.
  network.loadSocialNotifications = async function() {
    const sb = this.client();
    const user = this.user();
    const area = this.overlay?.querySelector("#mfNotificationsList");
    if (!sb || !user || !area) return;

    area.innerHTML = '<div class="mf-network-muted">Loading notifications...</div>';

    try {
      const { data: items, error } = await sb.from("notifications")
        .select("*")
        .eq("recipient_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      if (!items?.length) {
        area.innerHTML = '<div class="mf-notification-empty">You’re all caught up.<br>No notifications yet.</div>';
        await this.updateSocialNotificationCount();
        return;
      }

      const actorIds = [...new Set(items.map(item => item.actor_id))];
      const { data: profiles, error: profileError } = await sb.from("profiles")
        .select("id,full_name").in("id", actorIds);

      if (profileError) throw profileError;

      const names = {};
      (profiles || []).forEach(p => names[p.id] = p.full_name || "A MarketFlow member");

      const labels = {
        like: "liked your post",
        reaction: "reacted to your post",
        comment: "commented on your post",
        repost: "reposted your post",
        connection_request: "sent you a connection request",
        connection_accepted: "accepted your connection request"
      };

      area.innerHTML = items.map(item => {
        const name = this.escape(names[item.actor_id] || "A MarketFlow member");
        const emoji = item.type === "reaction" ? this.escape(item.reaction_emoji || "✨") + " " : "";
        const label = labels[item.type] || "interacted with you";

        return `<button class="mf-social-notification ${item.read_at ? "" : "unread"}"
          data-notification-id="${this.escape(item.id)}">
          <strong>${emoji}${name}</strong>
          <span>${label}</span>
          <small>${this.escape(new Date(item.created_at).toLocaleString())}${item.read_at ? "" : " · New"}</small>
        </button>`;
      }).join("");

      area.querySelectorAll("[data-notification-id]").forEach(button => {
        button.onclick = async () => {
          const item = items.find(x => x.id === button.dataset.notificationId);
          if (item) await this.openSocialNotification(item);
        };
      });

      await this.updateSocialNotificationCount();
    } catch (error) {
      console.error("Could not load social notifications:", error);
      area.textContent = "Could not load notifications: " + error.message;
    }
  };

  console.log("MarketFlow Phase 2 reactions and notification routing loaded.");
})();
