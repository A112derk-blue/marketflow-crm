
(() => {
  const network = window.MarketFlowNetwork;
  if (!network) {
    console.error("MarketFlow Network must load before network-phase2.js");
    return;
  }

  const reactions = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  const style = document.createElement("style");
  style.id = "mf-phase2-comment-avatar-style";
  style.textContent = `
    .mf-reaction-row{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}
    .mf-reaction-button{background:#222228;color:#eee;border:1px solid #38383f!important;padding:8px 11px!important}
    .mf-reaction-button.active{background:#382719;color:#ff963d;border:1px solid #ff7200!important}
    .mf-reaction-button:disabled{opacity:.6}
    .mf-comment-highlight{background:#33200f!important;border:1px solid #ff7200!important;border-radius:9px;padding:12px!important}

    .mf-comment{
      display:flex;align-items:flex-start;gap:9px;padding:10px 8px;
      border-bottom:1px solid #29292f;min-width:0;
    }
    .mf-comment-avatar-button{
      display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;
      width:34px;height:34px;padding:0!important;margin:0;border:0!important;
      border-radius:50%;background:transparent!important;cursor:pointer;
      overflow:hidden;line-height:0;
    }
    .mf-comment-avatar-button .mf-network-avatar,
    .mf-comment-avatar-button .mf-network-avatar-placeholder{
      display:flex;align-items:center;justify-content:center;
      width:34px;height:34px;min-width:34px;border-radius:50%;
      object-fit:cover;font-size:13px;
    }
    .mf-comment-content{flex:1;min-width:0;overflow-wrap:anywhere}
    .mf-comment-author{
      display:inline-block;padding:0!important;margin:0 0 4px;
      border:0!important;background:transparent!important;color:#f7f7f8!important;
      font-size:12px;font-weight:800;text-align:left;cursor:pointer;
    }
    .mf-comment-author:hover{color:#ff963d!important}
    .mf-comment-text{font-size:12px;line-height:1.5;color:#e5e5e7}
    .mf-comment .mf-network-muted{font-size:10px;margin-top:4px}
    .mf-comment-compose{display:flex;gap:7px;padding:10px 4px}
    .mf-comment-compose input{flex:1;min-width:0}

    .mf-phase2-share-panel{
      display:none;padding:12px;margin:8px 0 12px;
      border:1px solid #38383f;border-radius:12px;background:#17171b;
    }
    .mf-phase2-share-panel.open{display:block}
    .mf-phase2-share-buttons{display:flex;flex-wrap:wrap;gap:8px}
    .mf-phase2-share-buttons button{
      border:1px solid #38383f!important;border-radius:8px;
      background:#242429!important;color:#f7f7f8!important;
      padding:9px 12px!important;font-size:12px!important;
    }
    .mf-phase2-share-buttons button:hover{
      border-color:#ff7200!important;color:#ff963d!important;
    }
    .mf-phase2-share-status{font-size:11px;color:#ff963d;margin-top:9px}

    @media(max-width:600px){
      .mf-comment-avatar-button,
      .mf-comment-avatar-button .mf-network-avatar,
      .mf-comment-avatar-button .mf-network-avatar-placeholder{
        width:31px;height:31px;min-width:31px;
      }
      .mf-comment{gap:8px;padding:9px 5px}
    }
  `;

  const oldStyle = document.getElementById(style.id);
  if (oldStyle) oldStyle.remove();
  document.head.appendChild(style);

  async function openCommentProfile(memberId) {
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
      console.error("Could not open commenter's profile:", error);
    }
  }

  function commentAvatar(profile) {
    const name = network.escape(profile?.full_name || "MarketFlow member");
    const avatarUrl = profile?.avatar_url || "";
    const memberId = network.escape(profile?.id || "");

    const image = avatarUrl
      ? `<img class="mf-network-avatar" src="${network.escape(avatarUrl)}" alt="${name}">`
      : `<div class="mf-network-avatar-placeholder">${name.charAt(0).toUpperCase()}</div>`;

    return `
      <button type="button"
        class="mf-comment-avatar-button"
        data-comment-profile="${memberId}"
        aria-label="View ${name}'s profile"
        title="View profile">
        ${image}
      </button>
    `;
  }

  // This renderer replaces the original renderer, so it must include
  // all post actions, including the post-sharing controls.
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
      const safePostId = this.escape(post.id);

      return `<article class="mf-network-card" id="mf-post-${safePostId}">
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
          <button class="mf-social-button" data-toggle-comments="${safePostId}">💬 Comment</button>
          <span class="mf-social-count" data-comment-count="${safePostId}">${comments[post.id] || 0}</span>

          <button class="mf-social-button ${isReposted ? "selected" : ""}" data-repost-post="${safePostId}">${isReposted ? "↻ Reposted" : "↻ Repost"}</button>
          <span class="mf-social-count">${reposts[post.id] || 0}</span>

          <button class="mf-social-button ${isBookmarked ? "selected" : ""}" data-bookmark-post="${safePostId}">${isBookmarked ? "★ Saved" : "☆ Bookmark"}</button>

          <button class="mf-social-button" data-toggle-post-share="${safePostId}">↗ Share</button>
        </div>

        <div class="mf-phase2-share-panel" data-post-share-panel="${safePostId}">
          <div class="mf-network-muted" style="margin-bottom:9px">Share this post</div>
          <div class="mf-phase2-share-buttons">
            <button type="button" data-copy-post-link="${safePostId}">🔗 Copy link</button>
            <button type="button" data-share-post-platform="whatsapp" data-post-id="${safePostId}">WhatsApp</button>
            <button type="button" data-share-post-platform="facebook" data-post-id="${safePostId}">Facebook</button>
            <button type="button" data-share-post-platform="x" data-post-id="${safePostId}">X</button>
            <button type="button" data-share-post-platform="telegram" data-post-id="${safePostId}">Telegram</button>
            <button type="button" data-share-post-platform="native" data-post-id="${safePostId}">More options</button>
          </div>
          <div class="mf-phase2-share-status" data-post-share-status="${safePostId}"></div>
        </div>

        <div class="mf-comments-panel" data-comments-panel="${safePostId}"></div>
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

    // Open and close the share panel for the selected post.
    feed.querySelectorAll("[data-toggle-post-share]").forEach(button => {
      button.onclick = () => {
        if (typeof this.togglePostShare === "function") {
          this.togglePostShare(button.dataset.togglePostShare);
        } else {
          const panel = feed.querySelector(
            `[data-post-share-panel="${button.dataset.togglePostShare}"]`
          );
          if (panel) panel.classList.toggle("open");
        }
      };
    });

    // Copy the direct link to the selected post.
    feed.querySelectorAll("[data-copy-post-link]").forEach(button => {
      button.onclick = async () => {
        if (typeof this.copyPostLink === "function") {
          await this.copyPostLink(button.dataset.copyPostLink);
        } else {
          console.error("The post-link copying function is missing from network.js.");
          alert("Post sharing is unavailable. Please refresh and try again.");
        }
      };
    });

    // Share through WhatsApp, Facebook, X, Telegram or the device share sheet.
    feed.querySelectorAll("[data-share-post-platform]").forEach(button => {
      button.onclick = async () => {
        const post = posts.find(p => p.id === button.dataset.postId);
        if (!post) return;

        if (typeof this.sharePost === "function") {
          await this.sharePost(button.dataset.sharePostPlatform, post);
        } else {
          console.error("The post-sharing function is missing from network.js.");
          alert("Post sharing is unavailable. Please refresh and try again.");
        }
      };
    });
  };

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

      input.value = "";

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

      const profileMap = {};

      if (comments?.length) {
        const ids = [...new Set(comments.map(c => c.user_id))];

        const { data: profiles, error: profileError } = await sb
          .from("profiles")
          .select("id,full_name,avatar_url")
          .in("id", ids);

        if (profileError) throw profileError;

        (profiles || []).forEach(p => profileMap[p.id] = p);
      }

      panel.innerHTML = `<div class="mf-comments-list">
        ${comments?.length ? comments.map(c => {
          const profile = profileMap[c.user_id] || {};
          const name = this.escape(profile.full_name || "MarketFlow member");

          return `
            <div class="mf-comment" id="mf-comment-${this.escape(c.id)}">
              ${commentAvatar(profile)}
              <div class="mf-comment-content">
                <button type="button"
                  class="mf-comment-author"
                  data-comment-profile="${this.escape(c.user_id)}">
                  ${name}
                </button>
                <div class="mf-comment-text">${this.escape(c.content || "")}</div>
                <div class="mf-network-muted">
                  ${this.escape(new Date(c.created_at).toLocaleString())}
                </div>
              </div>
            </div>
          `;
        }).join("") : '<p class="mf-network-muted">No comments yet. Start the conversation.</p>'}
      </div>

      <div class="mf-comment-compose">
        <input type="text" maxlength="2000" placeholder="Write a comment..." data-comment-input="${this.escape(postId)}">
        <button class="mf-orange" data-submit-comment="${this.escape(postId)}">Send</button>
      </div>`;

      panel.querySelectorAll("[data-comment-profile]").forEach(button => {
        button.onclick = () => openCommentProfile(button.dataset.commentProfile);
      });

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

  console.log("MarketFlow Phase 2 reactions, post sharing, clickable comment profiles and notification routing loaded.");
})();
