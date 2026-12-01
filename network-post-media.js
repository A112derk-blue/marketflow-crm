
(() => {
  const n = window.MarketFlowNetwork;

  if (!n) {
    console.error("MarketFlow Network has not loaded.");
    return;
  }

  const style = document.createElement("style");
  style.textContent = `
    .mf-media-tools { margin-top:12px; }
    .mf-media-preview {
      display:block;width:100%;max-height:260px;object-fit:contain;
      background:#09090b;border-radius:10px;margin-top:10px;
    }
    .mf-media-tools button,.mf-post-edit-actions button {
      border-radius:9px;padding:9px 12px;margin:4px 4px 4px 0;
    }
    .mf-media-trim {
      background:#202025;padding:12px;border-radius:10px;margin-top:10px;
    }
    .mf-media-trim input {
      width:100%;background:#29292f;color:white;padding:8px;
      border:1px solid #444;border-radius:7px;margin:5px 0;
    }
    .mf-post-edit-actions { margin-top:10px; }
    .mf-media-modal {
      position:fixed;inset:0;z-index:10020;background:#000c;
      display:flex;align-items:center;justify-content:center;
      padding:14px;overflow-y:auto;
    }
    .mf-media-modal-box {
      width:min(560px,100%);max-height:92vh;overflow-y:auto;
      background:#151518;color:white;border:1px solid #393940;
      border-radius:15px;padding:18px;
    }
    .mf-media-modal-box textarea {
      width:100%;min-height:110px;background:#202025;color:white;
      border:1px solid #444;border-radius:9px;padding:11px;
      margin:10px 0;
    }
    .mf-media-modal-box input[type=file] {
      width:100%;margin:12px 0;
    }
    .mf-media-modal-box button {
      padding:10px 13px;border-radius:9px;margin:5px 5px 5px 0;
    }
    .mf-media-muted {font-size:12px;color:#aaa;line-height:1.6}
    .mf-media-danger {color:#ffaaaa;font-size:13px;margin:12px 0}
  `;
  document.head.appendChild(style);

  let previewUrl = null;

  function revokePreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function makePreview(file, container, onTrimmed) {
    revokePreview();
    previewUrl = URL.createObjectURL(file);

    if (file.type.startsWith("image/")) {
      container.innerHTML = `
        <img class="mf-media-preview"
          src="${previewUrl}" alt="Selected photo preview">
      `;
      return;
    }

    if (!file.type.startsWith("video/")) return;

    container.innerHTML = `
      <video class="mf-media-preview" id="mfMediaPreviewVideo"
        src="${previewUrl}" controls playsinline></video>
      <div class="mf-media-trim">
        <b>Trim video</b>
        <p class="mf-media-muted" id="mfTrimInfo">
          Preparing video...
        </p>
        <label>Start time (seconds)</label>
        <input id="mfTrimStart" type="number" min="0" step="0.1" value="0">
        <label>End time (seconds)</label>
        <input id="mfTrimEnd" type="number" min="0" step="0.1">
        <button type="button" id="mfTrimButton">Create trimmed video</button>
        <p class="mf-media-muted" id="mfTrimStatus"></p>
      </div>
    `;

    const video = container.querySelector("#mfMediaPreviewVideo");

    video.onloadedmetadata = () => {
      container.querySelector("#mfTrimEnd").value =
        video.duration.toFixed(1);

      container.querySelector("#mfTrimEnd").max = video.duration;
      container.querySelector("#mfTrimStart").max = video.duration;

      container.querySelector("#mfTrimInfo").textContent =
        "Original duration: " + video.duration.toFixed(1) + " seconds.";
    };

    container.querySelector("#mfTrimButton").onclick = async () => {
      const status = container.querySelector("#mfTrimStatus");
      const start = Number(container.querySelector("#mfTrimStart").value);
      const end = Number(container.querySelector("#mfTrimEnd").value);

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end <= start ||
        end > video.duration
      ) {
        status.textContent = "Enter a valid start and end time.";
        return;
      }

      if (!video.captureStream || !window.MediaRecorder) {
        status.textContent =
          "Video trimming is not supported by this browser. Please select a shorter video instead.";
        return;
      }

      const button = container.querySelector("#mfTrimButton");
      button.disabled = true;
      status.textContent = "Creating trimmed video...";

      let stream = null;
      let frameCallbackId = null;
      let safetyTimer = null;
      let finished = false;

      try {
        const mimeTypes = [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm"
        ];

        const mime = mimeTypes.find(type =>
          MediaRecorder.isTypeSupported(type)
        );

        if (!mime) {
          throw new Error("No supported video recording format.");
        }

        video.pause();

        await new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error("Video seeking timed out.")),
            10000
          );

          const onSeeked = () => {
            clearTimeout(timeout);
            resolve();
          };

          video.addEventListener("seeked", onSeeked, { once: true });
          video.currentTime = start;

          if (Math.abs(video.currentTime - start) < 0.01 && video.readyState >= 2) {
            clearTimeout(timeout);
            resolve();
          }
        });

        stream = video.captureStream();

        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks = [];

        const recording = new Promise((resolve, reject) => {
          recorder.ondataavailable = event => {
            if (event.data && event.data.size) {
              chunks.push(event.data);
            }
          };

          recorder.onerror = () => {
            reject(new Error("Video recording failed."));
          };

          recorder.onstop = resolve;
        });

        const stopAtEnd = () => {
          if (finished) return;
          finished = true;

          video.pause();

          if (recorder.state !== "inactive") {
            recorder.stop();
          }
        };

        // Main stop condition: use the actual video timestamp.
        const checkVideoTime = () => {
          if (finished) return;

          if (video.currentTime >= end) {
            stopAtEnd();
            return;
          }

          if (video.requestVideoFrameCallback) {
            frameCallbackId = video.requestVideoFrameCallback(
              (now, metadata) => {
                if (metadata.mediaTime >= end) {
                  stopAtEnd();
                } else {
                  checkVideoTime();
                }
              }
            );
          }
        };

        // Fallback for browsers without requestVideoFrameCallback.
        video.ontimeupdate = () => {
          if (video.currentTime >= end) {
            stopAtEnd();
          }
        };

        video.onended = stopAtEnd;

        recorder.start(100);

        // Safety fallback if the browser stops advancing video time.
        safetyTimer = setTimeout(() => {
          stopAtEnd();
        }, Math.max(10000, (end - start) * 3000 + 10000));

        await video.play();

        checkVideoTime();

        await recording;

        if (safetyTimer) clearTimeout(safetyTimer);

        if (
          frameCallbackId !== null &&
          video.cancelVideoFrameCallback
        ) {
          video.cancelVideoFrameCallback(frameCallbackId);
        }

        video.pause();
        video.ontimeupdate = null;
        video.onended = null;

        stream.getTracks().forEach(track => track.stop());

        const blob = new Blob(chunks, { type: mime });

        if (!blob.size) {
          throw new Error("The trimmed video is empty.");
        }

        const trimmedFile = new File(
          [blob],
          "marketflow-trimmed-" + Date.now() + ".webm",
          { type: mime }
        );

        onTrimmed(trimmedFile);

        status.textContent =
          "Trimmed video ready. Selected section: " +
          start.toFixed(1) + "s to " + end.toFixed(1) + "s.";

      } catch (error) {
        if (safetyTimer) clearTimeout(safetyTimer);

        if (
          frameCallbackId !== null &&
          video.cancelVideoFrameCallback
        ) {
          video.cancelVideoFrameCallback(frameCallbackId);
        }

        video.pause();
        video.ontimeupdate = null;
        video.onended = null;

        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }

        status.textContent =
          error.message + " You can still choose a shorter video.";

        console.error("MarketFlow video trimming:", error);

      } finally {
        button.disabled = false;
      }
    };
  }

  // Enhance the existing new-post composer.
  const originalRender = n.render;

  n.render = async function(...args) {
    await originalRender.apply(this, args);

    const overlay = this.overlay;
    const fileName = overlay?.querySelector("#mfFileName");

    if (!fileName) return;

    if (overlay.querySelector("#mfComposerPreview")) return;

    const tools = document.createElement("div");
    tools.className = "mf-media-tools";

    tools.innerHTML = `
      <div id="mfComposerPreview"></div>
      <button type="button" class="mf-dark" id="mfRemoveComposerMedia">
        Remove attachment
      </button>
      <p class="mf-media-muted" id="mfComposerMediaStatus"></p>
    `;

    fileName.insertAdjacentElement("afterend", tools);

    const photo = overlay.querySelector("#mfPhotoInput");
    const video = overlay.querySelector("#mfVideoInput");
    const preview = tools.querySelector("#mfComposerPreview");
    const remove = tools.querySelector("#mfRemoveComposerMedia");
    const status = tools.querySelector("#mfComposerMediaStatus");

    const showFile = file => {
      if (!file) return;

      this.selectedFile = file;
      fileName.textContent = "Selected: " + file.name;

      makePreview(file, preview, trimmed => {
        this.selectedFile = trimmed;
        fileName.textContent = "Selected: " + trimmed.name;

        makePreview(trimmed, preview, () => {});
      });

      status.textContent = "";
    };

    photo?.addEventListener("change", () => {
      if (photo.files?.[0]) showFile(photo.files[0]);
    });

    video?.addEventListener("change", () => {
      if (video.files?.[0]) showFile(video.files[0]);
    });

    remove.onclick = () => {
      this.selectedFile = null;

      if (photo) photo.value = "";
      if (video) video.value = "";

      revokePreview();
      preview.innerHTML = "";

      fileName.textContent = "No photo or video selected";
      status.textContent = "Attachment removed.";
    };
  };

  // Add an Edit button to the signed-in user's feed posts.
  const originalLoadFeed = n.loadFeed;

  n.loadFeed = async function(...args) {
    await originalLoadFeed.apply(this, args);

    const feed = this.overlay?.querySelector("#mfFeed");
    const user = this.user();
    const sb = this.client();

    if (!feed || !user || !sb) return;

    const { data: posts, error } = await sb
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Post editing buttons:", error);
      return;
    }

    const cards = feed.querySelectorAll("article.mf-network-card");

    (posts || []).forEach((post, index) => {
      if (post.user_id !== user.id) return;

      const card = cards[index];

      if (!card || card.dataset.mfEditReady) return;

      card.dataset.mfEditReady = "true";

      const actions = document.createElement("div");
      actions.className = "mf-post-edit-actions";

      const edit = document.createElement("button");
      edit.className = "mf-dark";
      edit.type = "button";
      edit.textContent = "✏️ Edit post";

      edit.onclick = () => this.openMediaPostEditor(post);

      actions.appendChild(edit);
      card.appendChild(actions);
    });
  };

  n.closeMediaPostEditor = function() {
    revokePreview();
    this.overlay?.querySelector("#mfMediaPostEditor")?.remove();
  };

  n.openMediaPostEditor = function(post) {
    const user = this.user();

    if (!user || post.user_id !== user.id) return;

    this.closeMediaPostEditor();

    const modal = document.createElement("div");
    modal.id = "mfMediaPostEditor";
    modal.className = "mf-media-modal";

    const existing = post.media_url
      ? post.media_type === "video"
        ? `<video class="mf-media-preview" src="${this.escape(post.media_url)}" controls playsinline></video>`
        : `<img class="mf-media-preview" src="${this.escape(post.media_url)}" alt="Current attachment">`
      : '<p class="mf-media-muted">No current attachment.</p>';

    modal.innerHTML = `
      <div class="mf-media-modal-box">
        <h3>Edit your post</h3>

        <label>Post text</label>
        <textarea id="mfEditText">${this.escape(post.content || "")}</textarea>

        <b>Current attachment</b>
        <div>${existing}</div>

        <label>Choose a replacement photo or video</label>
        <input type="file" id="mfEditFile" accept="image/*,video/*">

        <div id="mfEditPreview"></div>

        <label class="mf-media-danger">
          <input type="checkbox" id="mfRemoveMedia">
          Remove current attachment
        </label>

        <p class="mf-media-muted" id="mfEditStatus"></p>

        <button class="mf-orange" id="mfSaveEdit">Save changes</button>
        <button class="mf-dark" id="mfCancelEdit">Cancel</button>
      </div>
    `;

    this.overlay.appendChild(modal);

    const fileInput = modal.querySelector("#mfEditFile");
    const preview = modal.querySelector("#mfEditPreview");
    const remove = modal.querySelector("#mfRemoveMedia");

    let selectedFile = null;

    fileInput.onchange = () => {
      selectedFile = fileInput.files?.[0] || null;
      remove.checked = false;
      preview.innerHTML = "";

      if (!selectedFile) return;

      if (
        !selectedFile.type.startsWith("image/") &&
        !selectedFile.type.startsWith("video/")
      ) {
        alert("Choose an image or video.");
        fileInput.value = "";
        selectedFile = null;
        return;
      }

      if (selectedFile.size > 100 * 1024 * 1024) {
        alert("Maximum media size is 100 MB.");
        fileInput.value = "";
        selectedFile = null;
        return;
      }

      makePreview(selectedFile, preview, trimmed => {
        selectedFile = trimmed;
        makePreview(trimmed, preview, () => {});
      });
    };

    remove.onchange = () => {
      if (remove.checked) {
        selectedFile = null;
        fileInput.value = "";
        preview.innerHTML = "";
        revokePreview();
      }
    };

    modal.querySelector("#mfCancelEdit").onclick =
      () => this.closeMediaPostEditor();

    modal.querySelector("#mfSaveEdit").onclick = async () => {
      const sb = this.client();
      const user = this.user();
      const button = modal.querySelector("#mfSaveEdit");
      const status = modal.querySelector("#mfEditStatus");
      const content = modal.querySelector("#mfEditText").value.trim();

      if (
        !content &&
        !selectedFile &&
        (remove.checked || !post.media_url)
      ) {
        status.textContent = "Add text or attach media.";
        return;
      }

      button.disabled = true;
      status.textContent = "Saving changes...";

      let newPath = null;
      let mediaUrl = post.media_url || null;
      let mediaType = post.media_type || null;

      try {
        if (selectedFile) {
          const ext = selectedFile.name.split(".").pop() || "file";

          newPath =
            `${user.id}/posts/${Date.now()}-${Math.random().toString(36).slice(2,7)}.${ext}`;

          const { error: uploadError } = await sb.storage
            .from("marketflow-media")
            .upload(newPath, selectedFile, { upsert: false });

          if (uploadError) throw uploadError;

          mediaUrl = sb.storage
            .from("marketflow-media")
            .getPublicUrl(newPath).data.publicUrl;

          mediaType = selectedFile.type.startsWith("video/")
            ? "video"
            : "image";

        } else if (remove.checked) {
          mediaUrl = null;
          mediaType = null;
        }

        const { error } = await sb
          .from("posts")
          .update({
            content,
            media_url: mediaUrl,
            media_type: mediaType
          })
          .eq("id", post.id)
          .eq("user_id", user.id);

        if (error) throw error;

        if (post.media_url && (selectedFile || remove.checked)) {
          const oldPath = this.getStoragePath(post.media_url);

          if (oldPath) {
            const { error: cleanupError } = await sb.storage
              .from("marketflow-media")
              .remove([oldPath]);

            if (cleanupError) console.warn(cleanupError);
          }
        }

        alert("Post updated successfully!");

        this.closeMediaPostEditor();
        await this.loadFeed();

      } catch (error) {
        console.error("Post update failed:", error);

        if (newPath) {
          await sb.storage
            .from("marketflow-media")
            .remove([newPath]);
        }

        status.textContent = "Could not save: " + error.message;
        button.disabled = false;
      }
    };
  };

  console.log("MarketFlow post media tools loaded.");
})();
