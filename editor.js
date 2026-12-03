/* ===== C 代码编辑器：自动配对、自动缩进、高亮、主题 ===== */
(function () {

  /* ===== 运行时注入样式：不依赖外部 CSS，避免缓存导致错位 ===== */
  (function injectStyle() {
    if (document.getElementById("c-editor-style")) return;
    const s = document.createElement("style");
    s.id = "c-editor-style";
    s.textContent = 
      .editor { position: relative !important; border-radius: 12px !important;
        border: 1px solid #2e3d35 !important; background: var(--code-bg, #1f2a24) !important;
        overflow: hidden !important; }
      .editor pre.highlight, .editor textarea {
        margin: 0 !important; padding: 14px 16px !important;
        font-family: Consolas, "Cascadia Mono", "Courier New", monospace !important;
        font-size: var(--code-size, 14px) !important;
        line-height: 1.7 !important; letter-spacing: 0 !important;
        white-space: pre-wrap !important; overflow-wrap: anywhere !important;
        word-break: break-word !important; tab-size: 4 !important;
        box-sizing: border-box !important;
      }
      .editor pre.highlight {
        position: absolute !important; inset: 0 !important;
        overflow: hidden !important; color: var(--code-fg, #e7f2ea) !important;
        pointer-events: none !important;
      }
      .editor textarea {
        position: relative !important; display: block !important;
        width: 100% !important; min-height: 140px !important;
        border: 0 !important; background: transparent !important;
        color: transparent !important; caret-color: var(--code-fg, #e7f2ea) !important;
        resize: none !important; overflow: hidden !important; outline: none !important;
      }
      .editor textarea::selection { background: rgba(120,190,155,.28) !important; color: var(--code-fg, #e7f2ea) !important; }
      .cm-keyword { color: var(--cm-keyword, #7fb3ff) !important; }
      .cm-string  { color: var(--cm-string, #a5d6a7) !important; }
      .cm-comment { color: var(--cm-comment, #8a9a91) !important; font-style: italic !important; }
      .cm-number  { color: var(--cm-number, #ffcc80) !important; }
      .cm-pre     { color: var(--cm-pre, #c792ea) !important; }
    ;
    document.head.append(s);
  })();

  const THEME_KEY = "c-study-theme";

  const DEFAULTS = {
    bg: "#1f2a24",
    fg: "#e7f2ea",
    keyword: "#7fb3ff",
    string: "#a5d6a7",
    comment: "#8a9a91",
    number: "#ffcc80",
    pre: "#c792ea",
    size: 14
  };

  const KEYWORDS = [
    "auto", "break", "case", "char", "const", "continue", "default", "do",
    "double", "else", "enum", "extern", "float", "for", "goto", "if", "inline",
    "int", "long", "register", "restrict", "return", "short", "signed",
    "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned",
    "void", "volatile", "while", "include", "define", "printf", "scanf",
    "malloc", "free", "NULL", "size_t", "bool", "true", "false", "main"
  ];

  const TOKEN = new RegExp(
    "(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*)"
    + "|(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*')"
    + "|(^[ \\t]*#[ \\t]*[a-zA-Z_]+)"
    + "|\\b(" + KEYWORDS.join("|") + ")\\b"
    + "|\\b(0x[0-9a-fA-F]+|\\d+(?:\\.\\d+)?)\\b",
    "gm"
  );

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function highlight(code) {
    let out = "";
    let last = 0;
    let m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(code)) !== null) {
      out += escapeHtml(code.slice(last, m.index));
      const text = escapeHtml(m[0]);
      if (m[1]) out += '<span class="cm-comment">' + text + "</span>";
      else if (m[2]) out += '<span class="cm-string">' + text + "</span>";
      else if (m[3]) out += '<span class="cm-pre">' + text + "</span>";
      else if (m[4]) out += '<span class="cm-keyword">' + text + "</span>";
      else if (m[5]) out += '<span class="cm-number">' + text + "</span>";
      else out += text;
      last = m.index + m[0].length;
    }
    out += escapeHtml(code.slice(last));
    return out + "\n";
  }

  const PAIRS = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'" };
  const CLOSERS = { "}": "{", ")": "(", "]": "[", '"': '"', "'": "'" };

  function lineStart(text, pos) {
    const i = text.lastIndexOf("\n", pos - 1);
    return i + 1;
  }

  function currentIndent(text, pos) {
    const start = lineStart(text, pos);
    const line = text.slice(start, pos);
    const m = line.match(/^[ \t]*/);
    return m ? m[0] : "";
  }

  function insertText(ta, text, caretBack) {
    ta.focus();
    const ok = document.execCommand && document.execCommand("insertText", false, text);
    if (!ok) {
      const s = ta.selectionStart;
      const e = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
      ta.selectionStart = ta.selectionEnd = s + text.length;
    }
    if (caretBack) {
      const p = ta.selectionStart - caretBack;
      ta.selectionStart = ta.selectionEnd = p;
    }
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function enhance(ta) {
    if (ta.dataset.enhanced === "1") return;
    ta.dataset.enhanced = "1";
    ta.spellcheck = false;
    ta.setAttribute("wrap", "off");
    /* 内联样式：不依赖外部 CSS，避免缓存导致错位 */
    ta.style.whiteSpace = "pre-wrap";
    ta.style.overflowWrap = "anywhere";
    ta.style.wordBreak = "break-word";
    ta.style.overflow = "hidden";
    ta.style.letterSpacing = "0";
    ta.style.fontFamily = 'Consolas, "Cascadia Mono", "Courier New", monospace';
    ta.style.fontSize = "var(--code-size, 14px)";
    ta.style.lineHeight = "1.7";
    ta.style.padding = "14px 16px";
    ta.style.boxSizing = "border-box";

    const wrap = document.createElement("div");
    wrap.className = "editor";

    const pre = document.createElement("pre");
    pre.className = "highlight";
    pre.style.whiteSpace = "pre-wrap";
    pre.style.overflowWrap = "anywhere";
    pre.style.wordBreak = "break-word";
    pre.style.fontFamily = 'Consolas, "Cascadia Mono", "Courier New", monospace';
    pre.style.fontSize = "var(--code-size, 14px)";
    pre.style.lineHeight = "1.7";
    pre.style.padding = "14px 16px";
    pre.style.boxSizing = "border-box";
    pre.setAttribute("aria-hidden", "true");
    const code = document.createElement("code");
    pre.append(code);

    ta.parentNode.insertBefore(wrap, ta);
    wrap.append(pre, ta);

    function setHeight() {
      const prev = ta.style.height;
      ta.style.height = "auto";
      const h = Math.max(ta.scrollHeight, 140);
      ta.style.setProperty("height", h + "px", "important");
      ta.scrollLeft = 0;
      if (prev === "auto") return;
    }

    function refresh() {
      code.innerHTML = highlight(ta.value);
      setHeight();
      requestAnimationFrame(setHeight);
      setTimeout(setHeight, 60);
      setTimeout(setHeight, 200);
    }

    ta.addEventListener("input", refresh);
    ta.addEventListener("scroll", () => { if (ta.scrollLeft !== 0) ta.scrollLeft = 0; });

    ta.addEventListener("keydown", event => {
      const s = ta.selectionStart;
      const e = ta.selectionEnd;
      const value = ta.value;

      /* Tab：插入 4 个空格 */
      if (event.key === "Tab") {
        event.preventDefault();
        insertText(ta, "    ");
        return;
      }

      /* 回车：自动缩进 / 括号内换行 */
      if (event.key === "Enter") {
        const prev = value[s - 1];
        const next = value[s];
        const indent = currentIndent(value, s);

        if (prev === "{" && next === "}") {
          event.preventDefault();
          const inner = indent + "    ";
          insertText(ta, "\n" + inner + "\n" + indent, inner.length + 1);
          return;
        }
        if (prev === "{" || prev === ";" || prev === "{") {
          event.preventDefault();
          insertText(ta, "\n" + indent + "    ");
          return;
        }
        if (next === "}") {
          event.preventDefault();
          insertText(ta, "\n" + indent);
          return;
        }
        return;
      }

      /* 自动补右括号 */
      if (PAIRS[event.key]) {
        const open = event.key;
        const close = PAIRS[open];
        event.preventDefault();

        if (s !== e) {
          const sel = value.slice(s, e);
          insertText(ta, open + sel + close, close.length + sel.length);
          ta.selectionStart = s + 1;
          ta.selectionEnd = s + 1 + sel.length;
          return;
        }
        /* 输入引号时，如果下一个字符就是同样的引号，直接跳过 */
        if (next === close && (open === '"' || open === "'")) {
          ta.selectionStart = ta.selectionEnd = s + 1;
          return;
        }
        insertText(ta, open + close, close.length);
        return;
      }

      /* 输入右括号时，如果下一个字符就是它，跳过 */
      if (CLOSERS[event.key] && value[s] === event.key) {
        event.preventDefault();
        ta.selectionStart = ta.selectionEnd = s + 1;
        return;
      }

      /* 退格：删除空括号对 */
      if (event.key === "Backspace" && s === e && s > 0) {
        const prev = value[s - 1];
        const next = value[s];
        if (PAIRS[prev] && PAIRS[prev] === next) {
          event.preventDefault();
          ta.selectionStart = s - 1;
          ta.selectionEnd = s + 1;
          insertText(ta, "");
          return;
        }
      }
    });

    refresh();
    window.addEventListener("resize", refresh);
    return { refresh: refresh, textarea: ta };
  }

  window.initCodeEditors = function (root) {
    (root || document).querySelectorAll("textarea.code-input").forEach(enhance);
  };

  /* ===== 主题 ===== */
  function applyTheme(theme) {
    const t = Object.assign({}, DEFAULTS, theme || {});
    const s = document.documentElement.style;
    s.setProperty("--code-bg", t.bg);
    s.setProperty("--code-fg", t.fg);
    s.setProperty("--cm-keyword", t.keyword);
    s.setProperty("--cm-string", t.string);
    s.setProperty("--cm-comment", t.comment);
    s.setProperty("--cm-number", t.number);
    s.setProperty("--cm-pre", t.pre);
    s.setProperty("--code-size", t.size + "px");
  }

  function loadTheme() {
    try {
      const raw = localStorage.getItem(THEME_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function saveTheme(t) {
    try { localStorage.setItem(THEME_KEY, JSON.stringify(t)); } catch {}
  }

  window.initThemeControl = function () {
    applyTheme(loadTheme());

    const btn = document.createElement("button");
    btn.className = "theme-btn";
    btn.type = "button";
    btn.title = "代码配色";
    btn.textContent = "🎨";

    const panel = document.createElement("div");
    panel.className = "theme-panel";
    panel.hidden = true;

    const title = document.createElement("h4");
    title.textContent = "代码配色";
    panel.append(title);

    const theme = Object.assign({}, DEFAULTS, loadTheme() || {});
    const fields = [
      ["bg", "背景", "color"],
      ["fg", "文字", "color"],
      ["keyword", "关键字", "color"],
      ["string", "字符串", "color"],
      ["comment", "注释", "color"],
      ["number", "数字", "color"],
      ["pre", "预处理", "color"]
    ];

    fields.forEach(([key, label, kind]) => {
      const row = document.createElement("div");
      row.className = "row";
      const lab = document.createElement("span");
      lab.textContent = label;
      const input = document.createElement("input");
      input.type = "color";
      input.value = theme[key];
      input.addEventListener("input", () => {
        theme[key] = input.value;
        applyTheme(theme);
        saveTheme(theme);
      });
      row.append(lab, input);
      panel.append(row);
    });

    const sizeRow = document.createElement("div");
    sizeRow.className = "row";
    const sizeLabel = document.createElement("span");
    sizeLabel.textContent = "字号";
    const sizeInput = document.createElement("input");
    sizeInput.type = "range";
    sizeInput.min = "12";
    sizeInput.max = "20";
    sizeInput.value = theme.size;
    sizeInput.addEventListener("input", () => {
      theme.size = Number(sizeInput.value);
      applyTheme(theme);
      saveTheme(theme);
    });
    sizeRow.append(sizeLabel, sizeInput);
    panel.append(sizeRow);

    const foot = document.createElement("div");
    foot.className = "foot";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "theme-reset";
    reset.textContent = "恢复默认";
    reset.addEventListener("click", () => {
      Object.assign(theme, DEFAULTS);
      applyTheme(theme);
      saveTheme(theme);
      panel.querySelectorAll('input[type="color"]').forEach((input, i) => {
        input.value = theme[fields[i][0]];
      });
      sizeInput.value = theme.size;
    });
    foot.append(reset);
    panel.append(foot);

    btn.addEventListener("click", () => { panel.hidden = !panel.hidden; });

    document.body.append(btn, panel);
  };
})();
