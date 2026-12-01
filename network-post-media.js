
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
      background:#09090b;border-radius:12px;margin-top:10px;
    }
    .mf-media-tools button,.mf-post-edit-actions button {
      border-radius:9px;padding:9px 12px;margin:4px 4px 4px 0;
    }
    .mf-trim-editor {
      background:#17171b;border:1px solid #33333a;
      border-radius:13px;padding:13px;margin-top:12px;
    }
    .mf-trim-heading {
      display:flex;justify-content:space-between;align-items:center;
      gap:8px;margin-bottom:10px;font-size:14px;font-weight:700;
    }
    .mf-trim-duration {
      color:#ff8a32;font-size:12px;font-weight:600;
      white-space:nowrap;
    }
    .mf-trim-track {
      position:relative;height:76px;border-radius:9px;
      overflow:visible;background:#29292e;touch-action:pan-y;
      user-select:none;margin:14px 9px 20px;
    }
    .mf-trim-thumbs {
      position:absolute;inset:0;display:flex;overflow:hidden;
      border-radius:9px;pointer-events:none;
    }
    .mf-trim-thumbs img {
      width:10%;height:100%;object-fit:cover;min-width:0;
      opacity:.72;
    }
    .mf-trim-dim {
      position:absolute;top:0;bottom:0;background:#08080a9c;
      pointer-events:none;
    }
    .mf-trim-dim.left {left:0}
    .mf-trim-dim.right {right:0}
    .mf-trim-selected {
      position:absolute;top:0;bottom:0;
      border-top:2px solid #ff7200;
      border-bottom:2px solid #ff7200;
      pointer-events:none;
    }
    .mf-trim-handle {
      position:absolute;top:-5px;bottom:-5px;width:16px;
      background:#ff7200;border:2px solid #fff;border-radius:7px;
      z-index:3;touch-action:none;cursor:ew-resize;
      box-shadow:0 1px 8px #0009;
    }
    .mf-trim-handle::after {
      content:"";position:absolute;top:23px;bottom:23px;
      left:5px;width:2px;background:#fff;border-radius:2px;
    }
    .mf-trim-playhead {
      position:absolute;top:-5px;bottom:-5px;width:2px;
      background:#fff;z-index:2;pointer-events:none;
      box-shadow:0 0 4px #000;
    }
    .mf-trim-time-row {
      display:flex;justify-content:space-between;gap:8px;
      color:#ddd;font-size:12px;margin:8px 0;
    }
    .mf-trim-actions {
      display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;
    }
    .mf-trim-actions button {
      border:0;border-radius:8px;padding:10px 12px;
      cursor:pointer;font-weight:600;
    }
    .mf-trim-apply {background:#ff7200;color:#fff}
    .mf-trim-preview {background:#303037;color:#fff}
    .mf-trim-muted {
      color:#aaa;font-size:12px;line-height:1.5;margin-top:8px;
    }
    .mf-media-trim-status {
      font-size:12px;line-height:1.5;color:#ffb36d;margin-top:8px;
      overflow-wrap:anywhere;min-height:18px;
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
    .mf-media-modal button:disabled,
    .mf-trim-actions button:disabled {
      opacity:.55;cursor:wait;
    }
    @media(max-width:480px) {
      .mf-trim-track {height:65px}
      .mf-trim-actions button {flex:1}
      .mf-media-modal-box {padding:14px}
    }
  `;
  document.head.appendChild(style);

  let previewUrl = null;
  let ffmpegInstance = null;
  let ffmpegLoading = null;
  let trimBusy = false;
  let activeTrimStatus = null;
  let activeTrimPhase = "";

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
    if (window.FFmpegWASM?.FFmpeg) return Promise.resolve();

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
        reject(new Error("Could not load the MarketFlow FFmpeg loader."));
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

      // Show live processing progress when FFmpeg reports it.
      ffmpeg.on("progress", ({ progress }) => {
        if (!activeTrimStatus || !Number.isFinite(progress)) return;

        const percent = Math.min(
          100,
          Math.max(0, Math.round(progress * 100))
        );

        activeTrimStatus.textContent =
          activeTrimPhase + " " + percent + "%";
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
        try { ffmpeg.terminate(); } catch (_) {}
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
    activeTrimStatus = status;

    let ffmpeg;
    let inputName;
    let outputName;

    try {
      status.textContent =
        "Loading video processor. The first load may take a little time...";

      ffmpeg = await getFFmpeg();

      const unique = Date.now() + "-" +
        Math.random().toString(36).slice(2, 8);

      inputName = `mf-input-${unique}.${getInputExtension(file)}`;
      outputName = `mf-trimmed-${unique}.mp4`;

      status.textContent = "Preparing your video...";

      await ffmpeg.writeFile(
        inputName,
        new Uint8Array(await file.arrayBuffer())
      );

      const duration = end - start;

      // FIRST ATTEMPT: fast stream-copy trimming.
      // This avoids re-encoding and is usually much faster.
      let fastTrimWorked = false;

      try {
        activeTrimPhase = "Trying fast trim...";

        status.textContent =
          "Trying fast trim. This should be much quicker...";

        const fastExitCode = await ffmpeg.exec([
          "-ss", start.toFixed(3),
          "-i", inputName,
          "-t", duration.toFixed(3),
          "-map", "0:v:0",
          "-map", "0:a?",
          "-c", "copy",
          "-avoid_negative_ts", "make_zero",
          "-movflags", "+faststart",
          outputName
        ]);

        if (fastExitCode === 0) {
          const fastData = await ffmpeg.readFile(outputName);

          if (fastData instanceof Uint8Array && fastData.length > 0) {
            fastTrimWorked = true;
          }
        }

      } catch (fastError) {
        console.warn(
          "MarketFlow fast trim unavailable; switching to precise trim:",
          fastError
        );
      }

      // SECOND ATTEMPT: precise re-encoding fallback.
      if (!fastTrimWorked) {
        try {
          await ffmpeg.deleteFile(outputName);
        } catch (_) {}

        activeTrimPhase = "Precise trimming...";

        status.textContent =
          "Fast trim was unavailable. Switching to precise trimming...";

        const preciseExitCode = await ffmpeg.exec([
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

        if (preciseExitCode !== 0) {
          throw new Error("FFmpeg could not finish trimming this video.");
        }
      }

      status.textContent = "Preparing trimmed video...";

      const data = await ffmpeg.readFile(outputName);

      if (!(data instanceof Uint8Array) || !data.length) {
        throw new Error("The trimmed video is empty.");
      }

      const trimmedFile = new File(
        [data],
        `marketflow-trimmed-${Date.now()}.mp4`,
        { type: "video/mp4", lastModified: Date.now() }
      );

      if (trimmedFile.size > MAX_MEDIA_SIZE) {
        throw new Error("The trimmed video exceeds the 100 MB limit.");
      }

      if (fastTrimWorked) {
        status.textContent =
          "Fast trim completed. Preparing your video...";
      }

      return trimmedFile;

    } finally {
      activeTrimStatus = null;
      activeTrimPhase = "";

      if (ffmpeg && inputName) {
        try { await ffmpeg.deleteFile(inputName); } catch (_) {}
      }

      if (ffmpeg && outputName) {
        try { await ffmpeg.deleteFile(outputName); } catch (_) {}
      }

      trimBusy = false;
    }
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";

    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const secs = total % 60;

    return String(minutes).padStart(2, "0") + ":" +
      String(secs).padStart(2, "0");
  }

  function waitForEvent(target, eventName, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("Video timeline preparation timed out."));
      }, timeout);

      const cleanup = () => {
        clearTimeout(timer);
        target.removeEventListener(eventName, done);
        target.removeEventListener("error", failed);
      };

      const done = () => {
        cleanup();
        resolve();
      };

      const failed = () => {
        cleanup();
        reject(new Error("Could not read video frames."));
      };

      target.addEventListener(eventName, done, { once: true });
      target.addEventListener("error", failed, { once: true });
    });
  }

  async function makeFilmstrip(file, strip, duration, status) {
    strip.innerHTML = "";

    const thumbVideo = document.createElement("video");
    const thumbUrl = URL.createObjectURL(file);

    thumbVideo.muted = true;
    thumbVideo.playsInline = true;
    thumbVideo.preload = "auto";
    thumbVideo.src = thumbUrl;

    try {
      await waitForEvent(thumbVideo, "loadedmetadata");

      const canvas = document.createElement("canvas");
      canvas.width = 120;
      canvas.height = 76;

      const ctx = canvas.getContext("2d");
      const count = 10;

      for (let i = 0; i < count; i++) {
        const time = Math.min(
          Math.max(0, duration * ((i + 0.5) / count)),
          Math.max(0, duration - 0.05)
        );

        if (Math.abs(thumbVideo.currentTime - time) > 0.05) {
          const seekPromise = waitForEvent(thumbVideo, "seeked", 6000);
          thumbVideo.currentTime = time;
          await seekPromise;
        }

        try {
          ctx.drawImage(thumbVideo, 0, 0, canvas.width, canvas.height);

          const img = document.createElement("img");
          img.src = canvas.toDataURL("image/jpeg", 0.65);
          img.alt = "";
          strip.appendChild(img);
        } catch (_) {
          break;
        }
      }

      if (!strip.children.length) {
        status.textContent =
          "Timeline thumbnails unavailable. You can still trim using the handles.";
      }

    } catch (error) {
      console.warn("MarketFlow filmstrip:", error);
      status.textContent =
        "Timeline thumbnails unavailable. You can still trim using the handles.";
    } finally {
      thumbVideo.removeAttribute("src");
      thumbVideo.load();
      URL.revokeObjectURL(thumbUrl);
    }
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
        src="${previewUrl}" controls playsinline preload="metadata"></video>

      <div class="mf-trim-editor">
        <div class="mf-trim-heading">
          <span>Trim your video</span>
          <span class="mf-trim-duration" id="mfTrimDuration">
            Select a section
          </span>
        </div>

        <div class="mf-trim-track" id="mfTrimTrack">
          <div class="mf-trim-thumbs" id="mfTrimThumbs"></div>
          <div class="mf-trim-dim left" id="mfTrimLeftDim"></div>
          <div class="mf-trim-dim right" id="mfTrimRightDim"></div>
          <div class="mf-trim-selected" id="mfTrimSelected"></div>
          <div class="mf-trim-playhead" id="mfTrimPlayhead"></div>
          <div class="mf-trim-handle" id="mfTrimStartHandle"
            role="slider" aria-label="Trim start"></div>
          <div class="mf-trim-handle" id="mfTrimEndHandle"
            role="slider" aria-label="Trim end"></div>
        </div>

        <div class="mf-trim-time-row">
          <span id="mfTrimStartLabel">00:00</span>
          <span id="mfTrimEndLabel">00:00</span>
        </div>

        <div class="mf-trim-actions">
          <button type="button" class="mf-trim-preview"
            id="mfTrimPreviewButton">▶ Preview selection</button>
          <button type="button" class="mf-trim-apply"
            id="mfTrimButton">Apply trim</button>
        </div>

        <p class="mf-trim-muted" id="mfTrimInfo">
          Drag the orange handles to choose the part you want to keep.
        </p>
        <p class="mf-media-trim-status" id="mfTrimStatus"></p>
      </div>
    `;

    const video = container.querySelector("#mfMediaPreviewVideo");
    const track = container.querySelector("#mfTrimTrack");
    const strip = container.querySelector("#mfTrimThumbs");
    const startHandle = container.querySelector("#mfTrimStartHandle");
    const endHandle = container.querySelector("#mfTrimEndHandle");
    const selected = container.querySelector("#mfTrimSelected");
    const leftDim = container.querySelector("#mfTrimLeftDim");
    const rightDim = container.querySelector("#mfTrimRightDim");
    const playhead = container.querySelector("#mfTrimPlayhead");
    const startLabel = container.querySelector("#mfTrimStartLabel");
    const endLabel = container.querySelector("#mfTrimEndLabel");
    const durationLabel = container.querySelector("#mfTrimDuration");
    const info = container.querySelector("#mfTrimInfo");
    const status = container.querySelector("#mfTrimStatus");
    const trimButton = container.querySelector("#mfTrimButton");
    const previewButton = container.querySelector("#mfTrimPreviewButton");

    let duration = 0;
    let start = 0;
    let end = 0;
    let dragging = null;
    let previewing = false;

    function updateTimeline() {
      if (!duration) return;

      const left = (start / duration) * 100;
      const right = (end / duration) * 100;

      startHandle.style.left = `calc(${left}% - 8px)`;
      endHandle.style.left = `calc(${right}% - 8px)`;

      selected.style.left = left + "%";
      selected.style.width = (right - left) + "%";

      leftDim.style.width = left + "%";
      rightDim.style.width = (100 - right) + "%";

      startLabel.textContent = formatTime(start);
      endLabel.textContent = formatTime(end);

      durationLabel.textContent =
        formatTime(end - start) + " selected";

      startHandle.setAttribute("aria-valuenow", start.toFixed(1));
      endHandle.setAttribute("aria-valuenow", end.toFixed(1));
    }

    function updatePlayhead() {
      if (!duration) return;
      const percent = Math.min(100, Math.max(
        0, (video.currentTime / duration) * 100
      ));
      playhead.style.left = percent + "%";
    }

    function setHandleFromPointer(which, clientX) {
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;

      const percent = Math.min(
        1,
        Math.max(0, (clientX - rect.left) / rect.width)
      );

      const time = percent * duration;
      const minGap = Math.min(0.5, duration / 10);

      if (which === "start") {
        start = Math.max(0, Math.min(time, end - minGap));
      } else {
        end = Math.min(duration, Math.max(time, start + minGap));
      }

      updateTimeline();
    }

    function startDragging(which, event) {
      event.preventDefault();
      event.stopPropagation();
      dragging = which;

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch (_) {}

      setHandleFromPointer(which, event.clientX);
    }

    [startHandle, endHandle].forEach((handle, index) => {
      const which = index === 0 ? "start" : "end";

      handle.addEventListener("pointerdown", event => {
        startDragging(which, event);
      });

      handle.addEventListener("pointermove", event => {
        if (dragging === which) {
          setHandleFromPointer(which, event.clientX);
        }
      });

      const stopDragging = () => {
        if (dragging === which) dragging = null;
      };

      handle.addEventListener("pointerup", stopDragging);
      handle.addEventListener("pointercancel", stopDragging);
      handle.addEventListener("lostpointercapture", stopDragging);
    });

    track.addEventListener("pointerdown", event => {
      if (
        event.target === startHandle ||
        event.target === endHandle
      ) return;

      const rect = track.getBoundingClientRect();
      const time = ((event.clientX - rect.left) / rect.width) * duration;

      const which = Math.abs(time - start) <= Math.abs(time - end)
        ? "start"
        : "end";

      setHandleFromPointer(which, event.clientX);
    });

    video.onloadedmetadata = async () => {
      duration = video.duration;

      if (!Number.isFinite(duration) || duration <= 0) {
        info.textContent = "Could not read this video's duration.";
        trimButton.disabled = true;
        return;
      }

      start = 0;
      end = duration;
      updateTimeline();

      info.textContent =
        "Drag the orange handles to select the exact section to keep.";

      await makeFilmstrip(file, strip, duration, status);
    };

    video.addEventListener("timeupdate", () => {
      updatePlayhead();

      if (previewing && video.currentTime >= end) {
        video.pause();
        previewing = false;
        video.currentTime = start;
        previewButton.textContent = "▶ Preview selection";
      }
    });

    previewButton.onclick = async () => {
      if (!duration) return;

      if (previewing) {
        video.pause();
        previewing = false;
        previewButton.textContent = "▶ Preview selection";
        return;
      }

      video.currentTime = start;
      previewing = true;
      previewButton.textContent = "Ⅱ Pause preview";

      try {
        await video.play();
      } catch (error) {
        previewing = false;
        previewButton.textContent = "▶ Preview selection";
        status.textContent = "Could not play the selected section.";
      }
    };

    trimButton.onclick = async () => {
      if (!duration || trimBusy) return;

      if (end <= start) {
        status.textContent = "Choose a valid video section.";
        return;
      }

      trimButton.disabled = true;
      previewButton.disabled = true;
      video.pause();
      previewing = false;
      previewButton.textContent = "▶ Preview selection";

      try {
        const trimmedFile = await trimVideoWithFFmpeg(
          file,
          start,
          end,
          status
        );

        if (typeof onTrimmed === "function") {
          onTrimmed(trimmedFile);
        }

        status.textContent =
          "Trim saved! You can adjust the handles and apply another trim. " +
          "The original video is preserved while this editor stays open.";

        info.textContent =
          "Your latest trimmed version is ready for posting. " +
          "You can still adjust the selection and apply trim again.";

      } catch (error) {
        console.error("MarketFlow video trimming:", error);
        status.textContent =
          (error.message || "Video trimming failed.") +
          " Your original video is still available.";

      } finally {
        trimButton.disabled = false;
        previewButton.disabled = false;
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
        status.textContent = "Trimmed video ready to publish.";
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
        status.textContent = "Trimmed replacement ready to save.";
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

  console.log("MarketFlow fast video trimming tools loaded.");
})();
