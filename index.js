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

  function renderQuoteCanvas({ text, charName, sourceLabel, theme }) {
    const isDark = theme === "dark";
    const scale = 2;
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

    // 1. 카드 배경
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

    // 2. 좌측 상단 포인트 바
    c.fillStyle = isDark ? "#8b5cf6" : "#374151";
    c.fillRect(0, 0, 8, Math.min(185, height * 0.42));

    // 3. 상단 큰따옴표 워터마크
    c.fillStyle = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.12)";
    c.font = `900 84px Georgia, serif`;
    c.fillText("“", padX - 6, 114);

    // 4. 본문 텍스트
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

  function safeCloseModal(modal) {
    if (!modal || modal.dataset.closing === "1") return;
    modal.dataset.closing = "1";
    modal.style.opacity = "0";
    setTimeout(() => {
      modal.remove();
    }, 150);
  }

  function openQuoteModal(selectedText, detectedCharName) {
    const existing = document.getElementById("spindle-quote-modal");
    if (existing) existing.remove();

    let currentTheme = getSavedTheme();
    let currentText = selectedText;
    let currentChar = detectedCharName;
    let currentSource = getSavedSource();
    const openedAt = Date.now();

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
        "overflow-y: auto !important",
        "transition: opacity 0.12s ease !important"
      ].join(";")
    );

    modal.innerHTML = `
      <div id="sq-card-box" style="
        width: 100%; max-width: 400px; background: #1e1c26;
        border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 20px;
        padding: 18px; color: #f3f4f6;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.75);
        display: flex; flex-direction: column; gap: 12px;
      ">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:16px; font-weight:700; color:#fff;">발췌 카드</span>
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
              background:transparent; border:none; color:#9ca3af; font-size:20px; cursor:pointer; padding:4px 8px; margin-left:2px;
            ">✕</button>
          </div>
        </div>

        <div id="sq-preview-wrap" style="
          width:100%; max-height:250px; overflow-y:auto; border-radius:12px;
          background:#121118; padding:8px; box-sizing:border-box;
          display:flex; justify-content:center; align-items:flex-start;
        ">
          <img id="sq-preview-img" style="width:100%; height:auto; border-radius:10px; display:block;" />
        </div>

        <div>
          <div style="font-size:11px; color:#9ca3af; margin-bottom:4px;">선택된 문구 (줄바꿈 등 미세 수정 가능)</div>
          <textarea id="sq-text-input" rows="3" style="
            width:100%; box-sizing:border-box; background:#13121a; border:1px solid #374151;
            border-radius:10px; padding:10px; color:#f3f4f6; font-size:13px; line-height:1.5;
            resize:vertical; outline:none; font-family:inherit;
          "></textarea>
        </div>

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
    const closeBtn = modal.querySelector("#sq-close");

    textInput.value = selectedText;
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

    darkBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      currentTheme = "dark";
      setSavedTheme("dark");
      updatePreview();
    });

    lightBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      currentTheme = "light";
      setSavedTheme("light");
      updatePreview();
    });

    downloadBtn.addEventListener("click", (e) => {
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

    const blockEvent = (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    ["pointerdown", "touchstart", "touchend", "click"].forEach((evtName) => {
      closeBtn.addEventListener(evtName, (e) => {
        blockEvent(e);
        if (Date.now() - openedAt < 350) return;
        if (evtName === "click" || evtName === "touchend") {
          safeCloseModal(modal);
        }
      });
    });

    modal.addEventListener("click", (e) => {
      if (Date.now() - openedAt < 350) {
        blockEvent(e);
        return;
      }
      if (e.target === modal) {
        blockEvent(e);
        safeCloseModal(modal);
      }
    });
  }

  function detectCharacterNameFromRoom() {
    try {
      const visibleTexts = Array.from(document.querySelectorAll("header *, nav *, div, span, h1, h2, h3, p")).filter((el) => {
        if (el.children.length > 0) return false;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= 4 &&
          rect.top <= 68 &&
          rect.left >= 40 &&
          rect.left <= window.innerWidth * 0.68
        );
      });

      const blacklisted = /^(자료|메뉴|설정|채팅|목록|검색|프로필|추론|프리셋|연결|탐색기|weaver|loom|lumiverse|openrouter|gemini|claude|gpt)$/i;

      for (const el of visibleTexts) {
        const txt = (el.textContent || "").trim();
        if (!txt || txt.length > 20 || blacklisted.test(txt)) continue;
        const parentText = (el.parentElement?.parentElement?.innerText || "").trim();
        if (parentText.includes("·") || /gemini|claude|gpt|argon|flash|carbon/i.test(parentText)) {
          return txt;
        }
      }

      if (document.title) {
        const titlePart = document.title.split(/[-|·]/)[0].trim();
        if (titlePart && titlePart.length <= 20 && !blacklisted.test(titlePart)) {
          return titlePart;
        }
      }

      const toolbars = Array.from(document.querySelectorAll("div")).filter((bar) => {
        const r = bar.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const btns = Array.from(bar.children).filter((c) => c.tagName === "BUTTON");
        return btns.length >= 5 && btns.length <= 10;
      });

      for (const bar of toolbars) {
        const row = bar.parentElement;
        if (!row || !row.querySelector("img")) continue;
        const nameEl = Array.from(row.querySelectorAll("span, div, p")).find((n) => {
          if (n.children.length > 0 || n.closest("button")) return false;
          const t = (n.textContent || "").trim();
          return t.length >= 1 && t.length <= 20 && !blacklisted.test(t);
        });
        if (nameEl) return nameEl.textContent.trim();
      }
    } catch (_) {}
    return "";
  }

  let floatingBtn = null;
  let lastSelectedText = "";
  let lastCharName = "";

  function hideFloatingButton() {
    if (floatingBtn) {
      floatingBtn.remove();
      floatingBtn = null;
    }
  }

  function showFloatingButton(rect, selectedText, charName) {
    hideFloatingButton();
    lastSelectedText = selectedText;
    lastCharName = charName;

    const btn = document.createElement("button");
    btn.id = "spindle-drag-quote-btn";
    btn.type = "button";
    btn.textContent = "” 발췌";

    const topPos = Math.max(12, rect.top - 46);
    const leftPos = Math.min(
      window.innerWidth - 96,
      Math.max(12, rect.left + rect.width / 2 - 42)
    );

    btn.setAttribute(
      "style",
      [
        "position: fixed !important",
        `top: ${topPos}px !important`,
        `left: ${leftPos}px !important`,
        "z-index: 2147483646 !important",
        "background: #8b5cf6 !important",
        "color: #ffffff !important",
        "border: 1px solid rgba(255,255,255,0.25) !important",
        "border-radius: 999px !important",
        "padding: 7px 14px !important",
        "font-size: 13px !important",
        "font-weight: 700 !important",
        "box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5) !important",
        "cursor: pointer !important",
        "pointer-events: auto !important",
        "user-select: none !important",
        "-webkit-user-select: none !important"
      ].join(";")
    );

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const textToUse = lastSelectedText;
      const charToUse = lastCharName;
      hideFloatingButton();
      try {
        window.getSelection()?.removeAllRanges();
      } catch (_) {}
      openQuoteModal(textToUse, charToUse);
    });

    document.documentElement.appendChild(btn);
    floatingBtn = btn;
  }

  // 루미버스 기본 롱프레스 메뉴(복사/편집/삭제 팝업) 억제 — 텍스트 드래그 방해 방지
  document.addEventListener(
    "contextmenu",
    (e) => {
      // 입력창(textarea, input)은 기본 붙여넣기 메뉴 유지를 위해 제외
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      // 채팅 본문 영역에서 꾹 눌렀을 때 루미버스 컨텍스트 메뉴 차단
      const inMainChat =
        e.target?.closest("[class*='message' i], [data-message-id], article, main") ||
        (window.getSelection && window.getSelection().toString().trim().length > 0);

      if (inMainChat) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  let selTimer = null;
  function handleSelectionChange() {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (document.getElementById("spindle-quote-modal")) {
        hideFloatingButton();
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        hideFloatingButton();
        return;
      }

      const text = sel.toString().trim();
      if (!text || text.length < 2) {
        hideFloatingButton();
        return;
      }

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        hideFloatingButton();
        return;
      }

      const charName = detectCharacterNameFromRoom();
      showFloatingButton(rect, text, charName);
    }, 180);
  }

  document.addEventListener("selectionchange", handleSelectionChange);
  document.addEventListener("touchend", handleSelectionChange, { passive: true });
  document.addEventListener("mouseup", handleSelectionChange, { passive: true });
}
