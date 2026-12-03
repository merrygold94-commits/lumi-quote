export function setup(ctx) {
  const THEME_STORAGE = "spindle_quote_theme_v1";
  const SOURCE_STORAGE = "spindle_quote_source_v1";

  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_STORAGE) || "dark";
    } catch (_) {
      return "dark";
    }
  }

  function setSavedTheme(theme) {
    try {
      localStorage.setItem(THEME_STORAGE, theme);
    } catch (_) {}
  }

  function getSavedSource() {
    try {
      return localStorage.getItem(SOURCE_STORAGE) || "Lumiverse";
    } catch (_) {
      return "Lumiverse";
    }
  }

  function setSavedSource(src) {
    try {
      localStorage.setItem(SOURCE_STORAGE, src);
    } catch (_) {}
  }

  // 한글/영문 줄바꿈 처리 유틸리티
  function wrapCanvasText(context, text, maxWidth) {
    const paragraphs = (text || "").split("\n");
    const lines = [];

    for (const para of paragraphs) {
      if (para.trim() === "") {
        lines.push("");
        continue;
      }
      let currentLine = "";
      for (let i = 0; i < para.length; i++) {
        const char = para[i];
        const testLine = currentLine + char;
        const width = context.measureText(testLine).width;
        if (width > maxWidth && currentLine.length > 0) {
          lines.push(currentLine);
          currentLine = char === " " ? "" : char;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
    }
    return lines;
  }

  // 고해상도(2x) 발췌 카드 Canvas 렌더링
  function renderQuoteCanvas({ text, charName, sourceLabel, theme }) {
    const isDark = theme === "dark";
    const scale = 2; // 레티나 고화질
    const width = 900;
    const padX = 82;
    const maxTextWidth = width - padX * 2;
    const fontSize = 33;
    const lineHeight = 58;

    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");
    mCtx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Malgun Gothic", sans-serif`;

    const wrappedLines = wrapCanvasText(mCtx, text.trim(), maxTextWidth);
    const bodyHeight = Math.max(lineHeight * 2, wrappedLines.length * lineHeight);

    const topArea = 148;
    const bottomArea = 132;
    const height = topArea + bodyHeight + bottomArea;

    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;

    const c = canvas.getContext("2d");
    c.scale(scale, scale);

    // 1. 카드 배경 (둥근 모서리)
    const radius = 28;
    c.fillStyle = isDark ? "#181622" : "#e6e7eb";
    c.beginPath();
    c.moveTo(radius, 0);
    c.lineTo(width - radius, 0);
    c.quadraticCurveTo(width, 0, width, radius);
    c.lineTo(width, height - radius);
    c.quadraticCurveTo(width, height, width - radius, height);
    c.lineTo(radius, height);
    c.quadraticCurveTo(0, height, 0, height - radius);
    c.lineTo(0, radius);
    c.quadraticCurveTo(0, 0, radius, 0);
    c.closePath();
    c.fill();

    // 2. 좌측 상단 보라색 포인트 세로 바
    c.fillStyle = isDark ? "#8b5cf6" : "#374151";
    c.fillRect(0, 0, 8, Math.min(185, height * 0.42));

    // 3. 상단 큰따옴표 워터마크
    c.fillStyle = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.12)";
    c.font = `900 84px Georgia, serif`;
    c.fillText("“", padX - 6, 114);

    // 4. 본문 텍스트 렌더링
    c.fillStyle = isDark ? "#f3f4f6" : "#1f2937";
    c.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Malgun Gothic", sans-serif`;
    c.textBaseline = "top";

    let y = topArea;
    for (const line of wrappedLines) {
      if (line === "") {
        y += lineHeight * 0.65;
      } else {
        c.fillText(line, padX, y);
        y += lineHeight;
      }
    }

    // 5. 하단 구분선
    const dividerY = height - 86;
    c.strokeStyle = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(padX, dividerY);
    c.lineTo(width - padX, dividerY);
    c.stroke();

    // 6. 하단 좌측 점 + 출처명
    const footerY = height - 48;
    c.fillStyle = isDark ? "#8b5cf6" : "#374151";
    c.beginPath();
    c.arc(padX + 6, footerY + 11, 5.5, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = isDark ? "#9ca3af" : "#4b5563";
    c.font = `500 23px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif`;
    c.fillText(sourceLabel || "Lumiverse", padX + 22, footerY);

    // 7. 하단 우측 캐릭터 이름
    if (charName) {
      c.textAlign = "right";
      c.fillStyle = isDark ? "#9ca3af" : "#4b5563";
      c.fillText(charName, width - padX, footerY);
      c.textAlign = "left";
    }

    return canvas;
  }

  // 발췌 편집 & 이미지 저장 모달
  function openQuoteModal(initialText, initialCharName) {
    const existing = document.getElementById("spindle-quote-modal");
    if (existing) existing.remove();

    let currentTheme = getSavedTheme();
    let currentText = initialText;
    let currentChar = initialCharName;
    let currentSource = getSavedSource();

    const modal = document.createElement("div");
    modal.id = "spindle-quote-modal";
    modal.setAttribute(
      "style",
      [
        "position: fixed !important",
        "inset: 0 !important",
        "width: 100vw !important",
        "height: 100vh !important",
        "background: rgba(8, 8, 12, 0.86) !important",
        "backdrop-filter: blur(8px) !important",
        "z-index: 2147483647 !important",
        "display: flex !important",
        "align-items: center !important",
        "justify-content: center !important",
        "padding: 16px !important",
        "box-sizing: border-box !important",
        "pointer-events: auto !important",
        "overflow-y: auto !important"
      ].join(";")
    );

    modal.innerHTML = `
      <div style="
        width: 100%; max-width: 400px; background: #1e1c26;
        border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 20px;
        padding: 18px; color: #f3f4f6;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.75);
        display: flex; flex-direction: column; gap: 12px;
      ">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:16px; font-weight:700; color:#fff;">발췌 카드 만들기</span>
          <div style="display:flex; align-items:center; gap:6px;">
            <button id="sq-theme-dark" type="button" style="
              padding:4px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;
              border:1px solid #8b5cf6; background:#2e2645; color:#ddd6fe;
            ">다크</button>
            <button id="sq-theme-light" type="button" style="
              padding:4px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;
              border:1px solid #374151; background:#262433; color:#9ca3af;
            ">라이트</button>
            <button id="sq-close" type="button" style="
              background:transparent; border:none; color:#9ca3af; font-size:20px; cursor:pointer; padding:0 4px; margin-left:4px;
            ">✕</button>
          </div>
        </div>

        <!-- 실시간 이미지 미리보기 영역 -->
        <div id="sq-preview-wrap" style="
          width:100%; max-height:240px; overflow-y:auto; border-radius:12px;
          background:#121118; padding:8px; box-sizing:border-box;
          display:flex; justify-content:center; align-items:flex-start;
        ">
          <img id="sq-preview-img" style="width:100%; height:auto; border-radius:10px; display:block;" />
        </div>

        <!-- 발췌할 문장 편집창 -->
        <div>
          <div style="font-size:11px; color:#9ca3af; margin-bottom:4px;">발췌 문구 편집 (원하는 문장만 남기고 지우세요)</div>
          <textarea id="sq-text-input" rows="4" style="
            width:100%; box-sizing:border-box; background:#13121a; border:1px solid #374151;
            border-radius:10px; padding:10px; color:#f3f4f6; font-size:13px; line-height:1.5;
            resize:vertical; outline:none; font-family:inherit;
          ">${initialText}</textarea>
        </div>

        <!-- 하단 출처 및 캐릭터 이름 수정 -->
        <div style="display:flex; gap:8px;">
          <input id="sq-source-input" type="text" placeholder="출처 (예: 유니챗)" value="${currentSource}" style="
            flex:1; min-width:0; box-sizing:border-box; background:#13121a; border:1px solid #374151;
            border-radius:10px; padding:8px 10px; color:#e5e7eb; font-size:12px; outline:none;
          " />
          <input id="sq-char-input" type="text" placeholder="캐릭터 이름" value="${currentChar}" style="
            flex:1; min-width:0; box-sizing:border-box; background:#13121a; border:1px solid #374151;
            border-radius:10px; padding:8px 10px; color:#e5e7eb; font-size:12px; outline:none;
          " />
        </div>

        <!-- 저장 버튼 -->
        <button id="sq-download-btn" type="button" style="
          width:100%; padding:12px 0; border-radius:12px; border:none;
          background:#8b5cf6; color:#ffffff; font-size:14px; font-weight:700; cursor:pointer;
        ">이미지로 저장 (PNG)</button>
      </div>
    `;

    document.documentElement.appendChild(modal);

    const previewImg = modal.querySelector("#sq-preview-img");
    const textInput = modal.querySelector("#sq-text-input");
    const sourceInput = modal.querySelector("#sq-source-input");
    const charInput = modal.querySelector("#sq-char-input");
    const darkBtn = modal.querySelector("#sq-theme-dark");
    const lightBtn = modal.querySelector("#sq-theme-light");
    const downloadBtn = modal.querySelector("#sq-download-btn");

    let latestCanvas = null;

    function updatePreview() {
      currentText = textInput.value;
      currentSource = sourceInput.value;
      currentChar = charInput.value;
      setSavedSource(currentSource);

      darkBtn.style.borderColor = currentTheme === "dark" ? "#8b5cf6" : "#374151";
      darkBtn.style.background = currentTheme === "dark" ? "#2e2645" : "#262433";
      darkBtn.style.color = currentTheme === "dark" ? "#ddd6fe" : "#9ca3af";

      lightBtn.style.borderColor = currentTheme === "light" ? "#8b5cf6" : "#374151";
      lightBtn.style.background = currentTheme === "light" ? "#2e2645" : "#262433";
      lightBtn.style.color = currentTheme === "light" ? "#ddd6fe" : "#9ca3af";

      latestCanvas = renderQuoteCanvas({
        text: currentText || "발췌할 문구를 입력해 주세요.",
        charName: currentChar,
        sourceLabel: currentSource,
        theme: currentTheme
      });
      previewImg.src = latestCanvas.toDataURL("image/png");
    }

    updatePreview();

    textInput.addEventListener("input", updatePreview);
    sourceInput.addEventListener("input", updatePreview);
    charInput.addEventListener("input", updatePreview);

    darkBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      currentTheme = "dark";
      setSavedTheme("dark");
      updatePreview();
    });

    lightBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      currentTheme = "light";
      setSavedTheme("light");
      updatePreview();
    });

    downloadBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (!latestCanvas) return;

      const dataUrl = latestCanvas.toDataURL("image/png");
      const fileName = `quote_${currentChar || "card"}_${Date.now()}.png`;

      const link = document.createElement("a");
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();

      downloadBtn.textContent = "저장 완료!";
      setTimeout(() => {
        downloadBtn.textContent = "이미지로 저장 (PNG)";
      }, 1500);
    });

    const close = () => modal.remove();
    modal.querySelector("#sq-close").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      close();
    });
    modal.addEventListener("pointerdown", (e) => {
      if (e.target === modal) close();
    });
  }

  // 메시지 본문과 캐릭터 이름 깔끔하게 추출
  function extractMessageInfo(bar) {
    const msgContainer =
      bar.closest("[class*='message' i], [data-message-id], article, li") ||
      bar.parentElement?.parentElement;

    let charName = "";
    const headerTitle = document.querySelector("header h1, header h2, [class*='header' i] [class*='name' i]");
    if (headerTitle) {
      charName = headerTitle.textContent.trim().split("\n")[0].trim();
    }

    let rawText = "";
    if (msgContainer) {
      const clone = msgContainer.cloneNode(true);
      // 툴바 버튼 텍스트 및 상태창(<details>, code, pre) 제외하고 순수 본문만 추출
      clone.querySelectorAll("button, nav, details, pre, style, script").forEach((el) => el.remove());
      rawText = (clone.innerText || "").trim();

      // 맨 첫 줄이 캐릭터 이름이면 분리
      const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length > 1 && lines[0].length <= 15) {
        if (!charName) charName = lines[0];
        if (lines[0] === charName) {
          lines.shift();
        }
        rawText = lines.join("\n\n");
      }
    }

    return { rawText, charName };
  }

  // 메시지 상단 툴바에 발췌(따옴표) 버튼 추가
  function injectQuoteButtons() {
    const toolbars = document.querySelectorAll("div, nav");
    for (const bar of toolbars) {
      if (bar.dataset.spindleQuoteBar === "1") continue;

      const buttons = Array.from(bar.children).filter((el) => el.tagName === "BUTTON");
      if (buttons.length < 5 || buttons.length > 10) continue;
      if (!buttons.every((btn) => btn.querySelector("svg"))) continue;

      const refBtn = buttons[0];
      const trashBtn = buttons[buttons.length - 1];
      if (!refBtn || !trashBtn) continue;

      bar.dataset.spindleQuoteBar = "1";

      const quoteBtn = document.createElement("button");
      quoteBtn.type = "button";
      quoteBtn.title = "발췌 카드 만들기";
      quoteBtn.className = refBtn.className;
      quoteBtn.style.cssText = refBtn.style.cssText;
      quoteBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
          <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
        </svg>
      `;

      quoteBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const { rawText, charName } = extractMessageInfo(bar);
        openQuoteModal(rawText, charName);
      });

      bar.insertBefore(quoteBtn, trashBtn);
    }
  }

  let timer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(injectQuoteButtons, 200);
  });

  injectQuoteButtons();
  observer.observe(document.body, { childList: true, subtree: true });
}
