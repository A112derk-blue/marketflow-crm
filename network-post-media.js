
(() => {
  const n = window.MarketFlowNetwork;

  if (!n) {
    console.error("MarketFlow Network has not loaded.");
    return;
  }

  const MAX_MEDIA_SIZE = 100 * 1024 * 1024;
  const FFMPEG_SCRIPT = "/vendor/ffmpeg/ffmpeg.js";
  const FFMPEG_CORE_BASE =
    "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";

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
    .mf-media-trim button:disabled,
    .mf-media-modal button:disabled {
      opacity:.55;cursor:wait;
    }
  `;
  document.head.appendChild(style);

  let previewUrl = null;
  let ffmpegInstance = null;
  let ffmpegLoading = null;
  let trimBusy = false;

  function revokePreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function createBlobURL(url, mimeType) {
    return fetch(url).then(response => {
      if (!response.ok) {
        throw new Error("Could not download the FFmpeg processing engine.");
      }
      return response.blob();
    }).then(blob => URL.createObjectURL(
      new Blob([blob], { type: mimeType })
    ));
  }

  function loadFFmpegScript() {
    if (window.FFmpegWASM?.FFmpeg) {
      return Promise.resolve();
    }

    if (window.__mfFFmpegScriptPromise) {
      return window.__mfFFmpegScriptPromise;
    }

    window.__mfFFmpegScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = FFMPEG_SCRIPT;
      script.async = true;

      script.onload = () => {
        if (window.FFmpegWASM?.FFmpeg) {
          resolve();
        } else {
          reject(new Error("FFmpeg loader did not initialise correctly."));
        }
      };

      script.onerror = () => {
        window.__mfFFmpegScriptPromise = null;
        reject(new Error(
          "Could not load the MarketFlow FFmpeg loader. Check the uploaded files."
        ));
      };

      document.head.appendChild(script);
    });

    return window.__mfFFmpegScriptPromise;
  }

  async function getFFmpeg() {
    if (ffmpegInstance?.loaded) return ffmpegInstance;
    if (ffmpegLoading) return ffmpegLoading;

    ffmpegLoading = (async () => {
      await loadFFmpegScript();

      const FFmpegClass = window.FFmpegWASM?.FFmpeg;

      if (!FFmpegClass) {
        throw new Error("FFmpeg is unavailable in this browser.");
      }

      const ffmpeg = new FFmpegClass();

      ffmpeg.on("log", ({ message }) => {
        console.log("[MarketFlow FFmpeg]", message);
      });

      let coreBlobURL = null;
      let wasmBlobURL = null;

      try {
        coreBlobURL = await createBlobURL(
          `${FFMPEG_CORE_BASE}/ffmpeg-core.js`,
          "text/javascript"
        );

        wasmBlobURL = await createBlobURL(
          `${FFMPEG_CORE_BASE}/ffmpeg-core.wasm`,
          "application/wasm"
        );

        await ffmpeg.load({
          coreURL: coreBlobURL,
          wasmURL: wasmBlobURL
        });

        ffmpegInstance = ffmpeg;
        return ffmpeg;

      } catch (error) {
        try {
          ffmpeg.terminate();
        } catch (_) {}

        throw error;

      } finally {
        if (coreBlobURL) URL.revokeObjectURL(coreBlobURL);
        if (wasmBlobURL) URL.revokeObjectURL(wasmBlobURL);
      }
    })();

    try {
      return await ffmpegLoading;
    } finally {
      ffmpegLoading = null;
    }
  }

  function getInputExtension(file) {
    const name = (file.name || "").toLowerCase();
    const match = name.match(/\.([a-z0-9]{2,5})$/);

    if (match) return match[1];

    const types = {
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov",
      "video/x-matroska": "mkv",
      "video/3gpp": "3gp",
      "video/x-msvideo": "avi",
      "video/mpeg": "mpeg"
    };

    return types[file.type] || "mp4";
  }

  async function trimVideoWithFFmpeg(file, start, end, status) {
    if (trimBusy) {
      throw new Error("Another video is currently being processed.");
    }

    if (file.size > MAX_MEDIA_SIZE) {
      throw new Error("This video exceeds the 100 MB media limit.");
    }

    trimBusy = true;

    let ffmpeg;
    let inputName;
    let outputName;

    try {
      status.textContent =
        "Loading video processor. The first load may take a little time...";

      ffmpeg = await getFFmpeg();

      status.textContent = "Preparing your video...";

      const extension = getInputExtension(file);
      const unique = Date.now() + "-" +
        Math.random().toString(36).slice(2, 8);

      inputName = `mf-input-${unique}.${extension}`;
      outputName = `mf-trimmed-${unique}.mp4`;

      await ffmpeg.writeFile(
        inputName,
        new Uint8Array(await file.arrayBuffer())
      );

      status.textContent = "Trimming video. Please keep this page open...";

      const duration = end - start;

      const exitCode = await ffmpeg.exec([
        "-i", inputName,
        "-ss", start.toFixed(3),
        "-t", duration.toFixed(3),
        "-map", "0:v:0",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        outputName
      ]);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not finish trimming this video.");
      }

      status.textContent = "Preparing trimmed video...";

      const data = await ffmpeg.readFile(outputName);

      if (!(data instanceof Uint8Array) || !data.length) {
        throw new Error("The trimmed video is empty.");
      }

      const trimmedFile = new File(
        [data],
        `marketflow-trimmed-${Date.now()}.mp4`,
        {
          type: "video/mp4",
          lastModified: Date.now()
        }
      );

      if (trimmedFile.size > MAX_MEDIA_SIZE) {
        throw new Error("The trimmed video exceeds the 100 MB limit.");
      }

      return trimmedFile;

    } finally {
      if (ffmpeg && inputName) {
        try {
          await ffmpeg.deleteFile(inputName);
        } catch (_) {}
      }

      if (ffmpeg && outputName) {
        try {
          await ffmpeg.deleteFile(outputName);
        } catch (_) {}
      }

      trimBusy = false;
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
        <button type="button" id="mfTrimButton">
          Create trimmed video
        </button>
        <p class="mf-media-muted" id="mfTrimStatus"></p>
      </div>
    `;

    const video = container.querySelector("#mfMediaPreviewVideo");
    const startInput = container.querySelector("#mfTrimStart");
    const endInput = container.querySelector("#mfTrimEnd");
    const trimButton = container.querySelector("#mfTrimButton");
    const status = container.querySelector("#mfTrimStatus");
    const info = container.querySelector("#mfTrimInfo");

    video.onloadedmetadata = () => {
      if (!Number.isFinite(video.duration)) {
        info.textContent = "Could not read this video's duration.";
        return;
      }

      endInput.value = video.duration.toFixed(1);
      endInput.max = video.duration;
      startInput.max = video.duration;

      info.textContent =
        "Original duration: " + video.duration.toFixed(1) + " seconds.";
    };

    trimButton.onclick = async () => {
      const start = Number(startInput.value);
      const end = Number(endInput.value);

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

      if (file.size > MAX_MEDIA_SIZE) {
        status.textContent = "Maximum media size is 100 MB.";
        return;
      }

      trimButton.disabled = true;

      try {
        const trimmedFile = await trimVideoWithFFmpeg(
          file,
          start,
          end,
          status
        );

        onTrimmed(trimmedFile);

        status.textContent =
          "Trim complete! Selected section: " +
          start.toFixed(1) + "s to " + end.toFixed(1) + "s.";

      } catch (error) {
        console.error("MarketFlow video trimming:", error);
        status.textContent =
          (error.message || "Video trimming failed.") +
          " Your original video is still available.";

      } finally {
        trimButton.disabled = false;
      }
    };
  }

  function validateMediaFile(file) {
    if (!file) return "Choose a file first.";

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      return "Choose an image or video.";
    }

    if (file.size > MAX_MEDIA_SIZE) {
      return "Maximum media size is 100 MB.";
    }

    return null;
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

      const problem = validateMediaFile(file);

      if (problem) {
        alert(problem);
        return;
      }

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
      if (photo.files?.[0]) {
        if (video) video.value = "";
        showFile(photo.files[0]);
      }
    });

    video?.addEventListener("change", () => {
      if (video.files?.[0]) {
        if (photo) photo.value = "";
        showFile(video.files[0]);
      }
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

  function getMarketFlowStoragePath(publicUrl) {
    if (!publicUrl) return null;

    try {
      const url = new URL(publicUrl);
      const marker = "/storage/v1/object/public/marketflow-media/";
      const index = url.pathname.indexOf(marker);

      if (index === -1) return null;

      return decodeURIComponent(
        url.pathname.slice(index + marker.length)
      );

    } catch (_) {
      return null;
    }
  }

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
    const status = modal.querySelector("#mfEditStatus");

    let selectedFile = null;

    fileInput.onchange = () => {
      selectedFile = fileInput.files?.[0] || null;
      remove.checked = false;
      preview.innerHTML = "";

      if (!selectedFile) return;

      const problem = validateMediaFile(selectedFile);

      if (problem) {
        alert(problem);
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
      const currentUser = this.user();
      const button = modal.querySelector("#mfSaveEdit");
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
          const problem = validateMediaFile(selectedFile);
          if (problem) throw new Error(problem);

          const ext = selectedFile.name.split(".").pop() || "file";

          newPath =
            `${currentUser.id}/posts/${Date.now()}-${Math.random().toString(36).slice(2,7)}.${ext}`;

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
          .eq("user_id", currentUser.id);

        if (error) throw error;

        if (post.media_url && (selectedFile || remove.checked)) {
          const oldPath = getMarketFlowStoragePath(post.media_url);

          if (oldPath) {
            const { error: cleanupError } = await sb.storage
              .from("marketflow-media")
              .remove([oldPath]);

            if (cleanupError) {
              console.warn("Old media cleanup warning:", cleanupError);
            }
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
