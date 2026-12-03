/* ===== C 代码编辑器（单层文本框，稳定版） ===== */
(function () {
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
    return out;
  }
  window.highlightC = highlight;

  const PAIRS = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'" };
  const CLOSERS = { "}": "{", ")": "(", "]": "[", '"': '"', "'": "'" };

  function currentIndent(text, pos) {
    const i = text.lastIndexOf("\n", pos - 1);
    const line = text.slice(i + 1, pos);
    const m = line.match(/^[ \t]*/);
    return m ? m[0] : "";
  }

  function insertText(ta, text, caretBack) {
    ta.focus();
    const ok = document.execCommand && document.execCommand("insertText", false, text);
    if (!ok) {
      const s = ta.selectionStart, e = ta.selectionEnd;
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

    const s = ta.style;
    s.display = "block";
    s.width = "100%";
    s.minHeight = "160px";
    s.padding = "14px 16px";
    s.border = "1px solid #2e3d35";
    s.borderRadius = "12px";
    s.background = "var(--code-bg, #1f2a24)";
    s.color = "var(--code-fg, #e7f2ea)";
    s.caretColor = "var(--code-fg, #e7f2ea)";
    s.fontFamily = 'Consolas, "Cascadia Mono", "Courier New", monospace';
    s.fontSize = "var(--code-size, 14px)";
    s.lineHeight = "1.7";
    s.whiteSpace = "pre-wrap";
    s.overflowWrap = "anywhere";
    s.wordBreak = "break-word";
    s.overflow = "hidden";
    s.resize = "none";
    s.boxSizing = "border-box";
    s.letterSpacing = "0";

    function setHeight() {
      ta.style.height = "auto";
      ta.style.height = Math.max(ta.scrollHeight, 160) + "px";
    }

    ta.addEventListener("input", setHeight);
    window.addEventListener("resize", setHeight);
    setTimeout(setHeight, 30);
    setTimeout(setHeight, 150);
    setHeight();

    ta.addEventListener("keydown", event => {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const value = ta.value;

      if (event.key === "Tab") {
        event.preventDefault();
        insertText(ta, "    ");
        return;
      }

      if (event.key === "Enter") {
        const prev = value[start - 1];
        const next = value[start];
        const indent = currentIndent(value, start);

        if (prev === "{" && next === "}") {
          event.preventDefault();
          const inner = indent + "    ";
          insertText(ta, "\n" + inner + "\n" + indent, inner.length + 1);
          return;
        }
        if (prev === "{" || prev === ";") {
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

      if (PAIRS[event.key]) {
        const open = event.key;
        const close = PAIRS[open];
        event.preventDefault();

        if (start !== end) {
          const sel = value.slice(start, end);
          insertText(ta, open + sel + close, close.length + sel.length);
          ta.selectionStart = start + 1;
          ta.selectionEnd = start + 1 + sel.length;
          return;
        }
        if (next === close && (open === '"' || open === "'")) {
          ta.selectionStart = ta.selectionEnd = start + 1;
          return;
        }
        insertText(ta, open + close, close.length);
        return;
      }

      if (CLOSERS[event.key] && value[start] === event.key) {
        event.preventDefault();
        ta.selectionStart = ta.selectionEnd = start + 1;
        return;
      }

      if (event.key === "Backspace" && start === end && start > 0) {
        const prev = value[start - 1];
        const next = value[start];
        if (PAIRS[prev] && PAIRS[prev] === next) {
          event.preventDefault();
          ta.selectionStart = start - 1;
          ta.selectionEnd = start + 1;
          insertText(ta, "");
        }
      }
    });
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
      ["bg", "背景"], ["fg", "文字"], ["keyword", "关键字"],
      ["string", "字符串"], ["comment", "注释"], ["number", "数字"], ["pre", "预处理"]
    ];

    fields.forEach(([key, label]) => {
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
        applyThemeToTextareas(theme);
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
      applyThemeToTextareas(theme);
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
      applyThemeToTextareas(theme);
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

  function applyThemeToTextareas(theme) {
    document.querySelectorAll("textarea.code-input").forEach(ta => {
      ta.style.background = theme.bg;
      ta.style.color = theme.fg;
      ta.style.caretColor = theme.fg;
      ta.style.fontSize = theme.size + "px";
      ta.style.height = "auto";
      ta.style.height = Math.max(ta.scrollHeight, 160) + "px";
    });
  }
})();
