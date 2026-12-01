
(() => {
  "use strict";

  const style = document.createElement("style");
  style.textContent = `
    .mf-upload-input-hidden {
      position:absolute!important;
      width:1px!important;
      height:1px!important;
      padding:0!important;
      margin:-1px!important;
      overflow:hidden!important;
      clip:rect(0,0,0,0)!important;
      white-space:nowrap!important;
      border:0!important;
      opacity:0!important;
    }

    .mf-upload-button {
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      gap:10px!important;
      width:100%!important;
      min-height:58px!important;
      margin:10px 0!important;
      padding:14px!important;
      border:2px dashed #ff7200!important;
      border-radius:12px!important;
      background:#21180f!important;
      color:#ff963d!important;
      font-size:15px!important;
      font-weight:800!important;
      cursor:pointer!important;
      box-sizing:border-box!important;
    }

    .mf-upload-button:active {
      background:#382719!important;
    }

    .mf-upload-preview {
      display:flex;
      flex-wrap:wrap;
      gap:9px;
      margin:10px 0 16px;
    }

    .mf-upload-preview img {
      width:85px!important;
      height:85px!important;
      object-fit:cover!important;
      border-radius:9px!important;
      border:1px solid #444!important;
    }

    .mf-upload-preview-item {
      background:#202024;
      padding:6px;
      border-radius:9px;
      color:#ddd;
      font-size:11px;
      max-width:120px;
      overflow-wrap:anywhere;
    }

    .mf-upload-preview-name {
      color:#ff963d;
      font-size:13px;
      padding:10px;
      background:#21180f;
      border-radius:9px;
      margin:8px 0;
    }
  `;
  document.head.appendChild(style);

  function enhanceInput(input) {
    if (input.dataset.mfUploadEnhanced === "true") return;

    input.dataset.mfUploadEnhanced = "true";
    input.classList.add("mf-upload-input-hidden");

    const isImage = input.id === "mfProductImages";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mf-upload-button";
    button.innerHTML = isImage
      ? "＋ &nbsp; Upload Product Photos"
      : "▶ &nbsp; Upload Product Video";

    button.onclick = () => input.click();

    const preview = document.createElement("div");
    preview.className = "mf-upload-preview";

    input.insertAdjacentElement("afterend", button);
    button.insertAdjacentElement("afterend", preview);

    input.addEventListener("change", () => {
      preview.innerHTML = "";

      (input._mfObjectUrls || []).forEach(url => URL.revokeObjectURL(url));
      input._mfObjectUrls = [];

      const files = Array.from(input.files || []);

      if (!files.length) {
        preview.textContent = "No file selected.";
        return;
      }

      if (isImage) {
        files.forEach(file => {
          const item = document.createElement("div");
          item.className = "mf-upload-preview-item";

          const image = document.createElement("img");
          const url = URL.createObjectURL(file);
          input._mfObjectUrls.push(url);
          image.src = url;
          image.alt = file.name;

          const name = document.createElement("div");
          name.textContent = file.name;

          item.append(image, name);
          preview.appendChild(item);
        });
      } else {
        const file = files[0];
        const name = document.createElement("div");
        name.className = "mf-upload-preview-name";
        name.textContent = "Selected video: " + file.name +
          " (" + (file.size / (1024 * 1024)).toFixed(2) + " MB)";
        preview.appendChild(name);
      }

      button.textContent = isImage
        ? "＋ Upload More / Change Photos"
        : "▶ Change Product Video";
    });
  }

  function scan() {
    document.querySelectorAll(
      '#mfProductImages, #mfProductVideo'
    ).forEach(enhanceInput);
  }

  scan();

  const observer = new MutationObserver(scan);
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.info("MarketFlow product upload buttons enabled.");
})();
