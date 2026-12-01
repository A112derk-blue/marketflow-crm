
(() => {
  const style = document.createElement("style");
  style.textContent = `
    .mf-network-launcher {
      position:fixed;right:18px;bottom:18px;z-index:9998;
      background:#ff7200;color:white;border:0;border-radius:30px;
      padding:14px 20px;font-weight:800;cursor:pointer;
      box-shadow:0 8px 30px #0008;
    }
    .mf-network-overlay {
      position:fixed;inset:0;z-index:9999;background:#09090b;
      color:#f7f7f8;overflow:auto;font-family:Arial,sans-serif;
    }
    .mf-network {max-width:850px;margin:auto;padding:18px;}
    .mf-network-top {
      display:flex;justify-content:space-between;align-items:center;
      gap:12px;padding:12px 0 20px;border-bottom:1px solid #303036;
    }
    .mf-network-title {font-size:23px;font-weight:900}
    .mf-network-title span {color:#ff7200}
    .mf-network button {
      cursor:pointer;border:0;border-radius:9px;padding:10px 14px;
      font-weight:700;
    }
    .mf-network .mf-orange {background:#ff7200;color:white}
    .mf-network .mf-dark {background:#222228;color:#fff}
    .mf-network-tabs {
      display:flex;gap:8px;overflow-x:auto;padding:15px 0;
    }
    .mf-network-tabs button {white-space:nowrap;background:#19191d;color:#ddd}
    .mf-network-tabs button.active {background:#ff7200;color:white}
    .mf-network-card {
      background:#121215;border:1px solid #303036;border-radius:15px;
      padding:17px;margin:14px 0;
    }
    .mf-network textarea {
      width:100%;min-height:100px;resize:vertical;box-sizing:border-box;
      background:#19191d;color:white;border:1px solid #303036;
      border-radius:10px;padding:13px;font:inherit;
    }
    .mf-network input[type=file] {display:none}
    .mf-network-actions {
      display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;
    }
    .mf-network-muted {color:#a1a1aa;font-size:13px}
    .mf-network-post {line-height:1.6;white-space:pre-wrap;margin:14px 0}
    .mf-network-media {
      width:100%;max-height:480px;object-fit:contain;
      border-radius:10px;background:#09090b;margin-top:10px;
    }
    .mf-network-post-head {font-weight:800}
    .mf-network-status {padding:12px;color:#ff963d}
    .mf-network-close {background:#222228;color:white;font-size:18px}
    @media(max-width:600px) {
      .mf-network {padding:12px}
      .mf-network-title {font-size:19px}
    }
  `;
  document.head.appendChild(style);

  const network = {
    overlay: null,
    selectedFile: null,

    escape(value) {
      return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;",
        '"':"&quot;", "'":"&#39;"
      })[char]);
    },

    client() {
      return window.MF?.sb?.();
    },

    user() {
      return window.MF?.user?.();
    },

    open() {
      if (!this.overlay) {
        this.overlay = document.createElement("div");
        this.overlay.className = "mf-network-overlay";
        document.body.appendChild(this.overlay);
      }
      this.render();
    },

    close() {
      if (this.overlay) this.overlay.remove();
      this.overlay = null;
    },

    async render(message = "") {
      if (!this.overlay) return;

      this.selectedFile = null;
      const user = this.user();

      this.overlay.innerHTML = `
        <div class="mf-network">
          <div class="mf-network-top">
            <div class="mf-network-title">MarketFlow <span>Network</span></div>
            <button class="mf-network-close" id="mfClose">✕</button>
          </div>

          <div class="mf-network-tabs">
            <button class="active">Home</button>
            <button data-section="Discover">Discover</button>
            <button data-section="Connections">Connections</button>
            <button data-section="Messages">Messages</button>
            <button data-section="Opportunities">Opportunities</button>
            <button data-section="Businesses">Businesses</button>
          </div>

          <div id="mfNetworkContent">
            ${!user ? `
              <div class="mf-network-card">
                Please sign in to publish and view the MarketFlow feed.
              </div>
            ` : `
              <div class="mf-network-card">
                <div style="font-weight:800;margin-bottom:12px">Create a post</div>
                <textarea id="mfPostText" placeholder="What would you like to share?"></textarea>
                <div id="mfFileName" class="mf-network-muted" style="margin-top:8px">
                  No photo or video selected
                </div>
                <div class="mf-network-actions">
                  <button class="mf-dark" id="mfPhoto">📷 Photo</button>
                  <button class="mf-dark" id="mfVideo">🎥 Video</button>
                  <button class="mf-orange" id="mfPublish">Publish</button>
                </div>
                <input id="mfPhotoInput" type="file" accept="image/*">
                <input id="mfVideoInput" type="file" accept="video/*">
              </div>

              <div class="mf-network-card">
                <div style="font-weight:800">Your Home Feed</div>
                <div class="mf-network-muted">Posts shared by the MarketFlow community</div>
                <div id="mfFeed" class="mf-network-status">Loading posts...</div>
                <button class="mf-dark" id="mfRefresh">Refresh feed</button>
              </div>
            `}
          </div>
        </div>
      `;

      this.overlay.querySelector("#mfClose").onclick = () => this.close();

      this.overlay.querySelectorAll("[data-section]").forEach(button => {
        button.onclick = () => {
          this.overlay.querySelectorAll(".mf-network-tabs button")
            .forEach(item => item.classList.remove("active"));
          button.classList.add("active");
          this.overlay.querySelector("#mfNetworkContent").innerHTML = `
            <div class="mf-network-card">
              <h3>${this.escape(button.dataset.section)}</h3>
              <p class="mf-network-muted">This section is coming in a future development step.</p>
            </div>
          `;
        };
      });

      if (!user) return;

      const photoInput = this.overlay.querySelector("#mfPhotoInput");
      const videoInput = this.overlay.querySelector("#mfVideoInput");

      this.overlay.querySelector("#mfPhoto").onclick = () => photoInput.click();
      this.overlay.querySelector("#mfVideo").onclick = () => videoInput.click();

      const updateFile = file => {
        this.selectedFile = file || null;
        this.overlay.querySelector("#mfFileName").textContent =
          file ? "Selected: " + file.name : "No photo or video selected";
      };

      photoInput.onchange = () => updateFile(photoInput.files[0]);
      videoInput.onchange = () => updateFile(videoInput.files[0]);

      this.overlay.querySelector("#mfPublish").onclick = () => this.publish();

      this.overlay.querySelector("#mfRefresh").onclick = () => this.loadFeed();

      await this.loadFeed();
    },

    async publish() {
      const sb = this.client();
      const user = this.user();
      if (!sb || !user) return alert("Please sign in first.");

      const content = this.overlay.querySelector("#mfPostText").value.trim();
      const file = this.selectedFile;
      const publishButton = this.overlay.querySelector("#mfPublish");

      if (!content && !file) {
        return alert("Write something or choose a photo or video.");
      }

      publishButton.disabled = true;
      publishButton.textContent = "Publishing...";

      try {
        let mediaUrl = null;
        let mediaType = null;

        if (file) {
          const extension = file.name.split(".").pop() || "file";
          const filePath = `${user.id}/posts/${Date.now()}.${extension}`;

          const { error: uploadError } = await sb.storage
            .from("marketflow-media")
            .upload(filePath, file, { upsert: false });

          if (uploadError) throw uploadError;

          const { data } = sb.storage
            .from("marketflow-media")
            .getPublicUrl(filePath);

          mediaUrl = data.publicUrl;
          mediaType = file.type.startsWith("video/") ? "video" : "image";
        }

        const { error } = await sb.from("posts").insert({
          user_id: user.id,
          content,
          media_url: mediaUrl,
          media_type: mediaType
        });

        if (error) throw error;

        alert("Your post has been published!");
        await this.render();
      } catch (error) {
        console.error("MarketFlow publishing error:", error);
        alert("Could not publish your post: " + (error.message || "Please try again."));
        publishButton.disabled = false;
        publishButton.textContent = "Publish";
      }
    },

    async loadFeed() {
      const sb = this.client();
      const feed = this.overlay?.querySelector("#mfFeed");
      if (!sb || !feed) return;

      feed.textContent = "Loading posts...";

      try {
        const { data: posts, error } = await sb
          .from("posts")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);

        if (error) throw error;

        if (!posts || posts.length === 0) {
          feed.innerHTML = '<p class="mf-network-muted">No posts yet. Be the first to share something!</p>';
          return;
        }

        const ids = [...new Set(posts.map(post => post.user_id))];
        const { data: profiles, error: profileError } = await sb
          .from("profiles")
          .select("id,full_name,headline,avatar_url")
          .in("id", ids);

        if (profileError) throw profileError;

        const profileMap = {};
        (profiles || []).forEach(profile => profileMap[profile.id] = profile);

        feed.innerHTML = posts.map(post => {
          const profile = profileMap[post.user_id] || {};
          const name = this.escape(profile.full_name || "MarketFlow member");
          const headline = this.escape(profile.headline || "");
          const content = this.escape(post.content || "");
          const date = new Date(post.created_at).toLocaleString();

          let media = "";
          if (post.media_url && post.media_type === "image") {
            media = `<img class="mf-network-media" src="${this.escape(post.media_url)}" alt="Post image">`;
          } else if (post.media_url && post.media_type === "video") {
            media = `<video class="mf-network-media" src="${this.escape(post.media_url)}" controls playsinline></video>`;
          }

          return `
            <article class="mf-network-card">
              <div class="mf-network-post-head">${name}</div>
              ${headline ? `<div class="mf-network-muted">${headline}</div>` : ""}
              <div class="mf-network-muted">${this.escape(date)}</div>
              ${content ? `<div class="mf-network-post">${content}</div>` : ""}
              ${media}
            </article>
          `;
        }).join("");

      } catch (error) {
        console.error("MarketFlow feed error:", error);
        feed.textContent = "Unable to load posts: " + (error.message || "Please try again.");
      }
    }
  };

  window.MarketFlowNetwork = network;

  function addLauncher() {
    if (document.querySelector(".mf-network-launcher")) return;

    const button = document.createElement("button");
    button.className = "mf-network-launcher";
    button.textContent = "MarketFlow Network";
    button.onclick = () => network.open();
    document.body.appendChild(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addLauncher);
  } else {
    addLauncher();
  }
})();
