(() => {
  const data = Array.isArray(window.ALGORITHMS_DATA) ? window.ALGORITHMS_DATA : [];

  const elements = {
    totalCount: document.getElementById("total-count"),
    searchInput: document.getElementById("search-input"),
    categoryChips: document.getElementById("category-chips"),
    algoList: document.getElementById("algo-list"),
    algoCategory: document.getElementById("algo-category"),
    algoPath: document.getElementById("algo-path"),
    algoLines: document.getElementById("algo-lines"),
    algoName: document.getElementById("algo-name"),
    codeBlock: document.getElementById("code-block"),
    codeContent: document.getElementById("code-content"),
    codeScroll: document.getElementById("code-scroll"),
    copyBtn: document.getElementById("copy-btn"),
    wrapToggle: document.getElementById("wrap-toggle"),
    themeToggle: document.getElementById("theme-toggle"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    openSidebar: document.getElementById("open-sidebar"),
    closeSidebar: document.getElementById("close-sidebar"),
  };

  const state = {
    category: "ALL",
    query: "",
    selectedId: null,
    wrapped: false,
    theme: localStorage.getItem("codes-theme") || "dark",
  };

  const CPP_KEYWORDS = new Set([
    "alignas", "alignof", "and", "asm", "auto", "bitand", "bitor", "break",
    "case", "catch", "class", "compl", "concept", "const", "consteval",
    "constexpr", "constinit", "continue", "decltype", "default", "delete",
    "do", "else", "enum", "explicit", "export", "extern", "false", "for",
    "friend", "goto", "if", "inline", "mutable", "namespace", "new",
    "noexcept", "not", "nullptr", "operator", "or", "private", "protected",
    "public", "register", "requires", "return", "sizeof", "static",
    "static_assert", "struct", "switch", "template", "this", "throw", "true",
    "try", "typedef", "typeid", "typename", "union", "using", "virtual",
    "volatile", "while", "xor"
  ]);

  const CPP_TYPES = new Set([
    "array", "bitset", "bool", "char", "deque", "double", "float", "int",
    "int32_t", "int64_t", "ll", "long", "map", "multimap", "multiset", "pair",
    "priority_queue", "queue", "set", "short", "signed", "size_t", "stack",
    "string", "tuple", "uint32_t", "uint64_t", "ull", "unordered_map",
    "unordered_set", "unsigned", "vector", "void"
  ]);

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function wrapMultiLineSpan(cls, rawText) {
    return rawText
      .split("\n")
      .map((part) => `<span class="${cls}">${escapeHtml(part)}</span>`)
      .join("\n");
  }

  function highlightCpp(code) {
    const tokenPattern =
      /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|^[ \t]*#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0[xX][0-9a-fA-F]+[uUlL]*\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[uUlLfF]*\b|\b[A-Za-z_]\w*\b(?=\s*\()|\b[A-Za-z_]\w*\b)/gm;

    let result = "";
    let lastIndex = 0;

    for (const match of code.matchAll(tokenPattern)) {
      const idx = match.index;
      if (idx > lastIndex) {
        result += escapeHtml(code.slice(lastIndex, idx));
      }

      const token = match[0];
      if (token.startsWith("/*")) {
        result += wrapMultiLineSpan("tok-comment", token);
      } else if (token.startsWith("//")) {
        result += `<span class="tok-comment">${escapeHtml(token)}</span>`;
      } else if (token.trimStart().startsWith("#")) {
        result += `<span class="tok-preproc">${escapeHtml(token)}</span>`;
      } else if (token.startsWith('"') || token.startsWith("'")) {
        result += wrapMultiLineSpan("tok-string", token);
      } else if (/^\d/.test(token)) {
        result += `<span class="tok-number">${escapeHtml(token)}</span>`;
      } else if (CPP_KEYWORDS.has(token)) {
        result += `<span class="tok-keyword">${escapeHtml(token)}</span>`;
      } else if (CPP_TYPES.has(token)) {
        result += `<span class="tok-type">${escapeHtml(token)}</span>`;
      } else if (/^[A-Za-z_]\w*$/.test(token) && /^\s*\(/.test(code.slice(idx + token.length))) {
        result += `<span class="tok-func">${escapeHtml(token)}</span>`;
      } else {
        result += escapeHtml(token);
      }

      lastIndex = idx + token.length;
    }

    if (lastIndex < code.length) {
      result += escapeHtml(code.slice(lastIndex));
    }
    return result;
  }

  function renderCodeLines(algo) {
    const normalized = (algo.code || "").replace(/\r\n/g, "\n").replace(/\n$/, "");
    const highlighted =
      algo.language === "cpp" ? highlightCpp(normalized) : escapeHtml(normalized);

    const lines = highlighted.split("\n");
    const html = lines
      .map(
        (lineHtml, index) =>
          `<span class="code-line"><span class="line-num">${index + 1}</span><span class="line-code">${lineHtml || " "}</span></span>`
      )
      .join("");

    elements.codeContent.innerHTML = html;
    elements.codeScroll.scrollTop = 0;
  }

  function getFilteredAlgorithms() {
    const q = state.query.trim().toLowerCase();
    return data.filter((item) => {
      if (state.category !== "ALL" && item.category !== state.category) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }

  function renderCategoryChips() {
    const counts = new Map();
    for (const item of data) {
      counts.set(item.category, (counts.get(item.category) || 0) + 1);
    }

    const categories = ["ALL", ...counts.keys()];
    elements.categoryChips.innerHTML = "";

    for (const cat of categories) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `chip${state.category === cat ? " active" : ""}`;
      const count = cat === "ALL" ? data.length : counts.get(cat);
      btn.textContent = `${cat === "ALL" ? "All" : cat} (${count})`;
      btn.addEventListener("click", () => {
        state.category = cat;
        renderCategoryChips();
        renderList();
      });
      elements.categoryChips.appendChild(btn);
    }
  }

  function renderList() {
    const filtered = getFilteredAlgorithms();
    elements.algoList.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No matching algorithms found.";
      elements.algoList.appendChild(empty);
      return;
    }

    const grouped = new Map();
    for (const item of filtered) {
      if (!grouped.has(item.categoryLabel)) {
        grouped.set(item.categoryLabel, []);
      }
      grouped.get(item.categoryLabel).push(item);
    }

    for (const [label, items] of grouped) {
      const heading = document.createElement("div");
      heading.className = "group-heading";
      heading.textContent = `${label} (${items.length})`;
      elements.algoList.appendChild(heading);

      for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `algo-item${item.id === state.selectedId ? " active" : ""}`;
        btn.dataset.id = item.id;

        const nameEl = document.createElement("span");
        nameEl.className = "algo-item-name";
        nameEl.textContent = item.name;

        const fileEl = document.createElement("span");
        fileEl.className = "algo-item-file";
        fileEl.textContent = item.filename;

        btn.append(nameEl, fileEl);
        btn.addEventListener("click", () => {
          selectAlgorithm(item.id);
          closeMobileSidebar();
        });
        elements.algoList.appendChild(btn);
      }
    }
  }

  function selectAlgorithm(id, updateHash = true) {
    const algo = data.find((item) => item.id === id) || data[0];
    if (!algo) {
      return;
    }

    state.selectedId = algo.id;
    if (updateHash) {
      history.replaceState(null, "", `#${encodeURIComponent(algo.id)}`);
    }

    elements.algoCategory.textContent = algo.categoryLabel;
    elements.algoPath.textContent = algo.path;
    elements.algoLines.textContent = `${algo.lines} lines`;
    elements.algoName.textContent = algo.name;
    document.title = `${algo.name} — Codes`;

    renderCodeLines(algo);
    renderList();

    const activeBtn = elements.algoList.querySelector(".algo-item.active");
    if (activeBtn) {
      activeBtn.scrollIntoView({ block: "nearest" });
    }
  }

  async function copyCurrentCode() {
    const algo = data.find((item) => item.id === state.selectedId);
    if (!algo) {
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(algo.code);
      } else {
        const ta = document.createElement("textarea");
        ta.value = algo.code;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      elements.copyBtn.textContent = "Copied!";
      elements.copyBtn.classList.add("copied");
      setTimeout(() => {
        elements.copyBtn.textContent = "Copy Code";
        elements.copyBtn.classList.remove("copied");
      }, 1500);
    } catch {
      elements.copyBtn.textContent = "Copy Failed";
      setTimeout(() => {
        elements.copyBtn.textContent = "Copy Code";
      }, 1500);
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("codes-theme", theme);
    elements.themeToggle.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  }

  function openMobileSidebar() {
    elements.sidebar.classList.add("open");
    elements.sidebarBackdrop.classList.add("open");
  }

  function closeMobileSidebar() {
    elements.sidebar.classList.remove("open");
    elements.sidebarBackdrop.classList.remove("open");
  }

  function init() {
    elements.totalCount.textContent = `${data.length} algorithms`;
    applyTheme(state.theme);
    renderCategoryChips();

    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const initial = data.find((item) => item.id === hashId) || data[0];
    if (initial) {
      selectAlgorithm(initial.id, false);
    } else {
      elements.algoName.textContent = "No algorithms indexed";
      elements.codeContent.textContent = "Run: python scripts/build_index.py";
    }

    elements.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderList();
    });

    elements.copyBtn.addEventListener("click", copyCurrentCode);

    elements.wrapToggle.addEventListener("click", () => {
      state.wrapped = !state.wrapped;
      elements.codeBlock.classList.toggle("wrapped", state.wrapped);
      elements.wrapToggle.textContent = `Wrap: ${state.wrapped ? "On" : "Off"}`;
      elements.wrapToggle.setAttribute("aria-pressed", String(state.wrapped));
    });

    elements.themeToggle.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    elements.openSidebar.addEventListener("click", openMobileSidebar);
    elements.closeSidebar.addEventListener("click", closeMobileSidebar);
    elements.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== elements.searchInput) {
        e.preventDefault();
        elements.searchInput.focus();
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement !== elements.searchInput) {
        const filtered = getFilteredAlgorithms();
        if (!filtered.length) return;
        const idx = filtered.findIndex((item) => item.id === state.selectedId);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % filtered.length
            : (idx - 1 + filtered.length) % filtered.length;
        e.preventDefault();
        selectAlgorithm(filtered[nextIdx].id);
      }
    });
  }

  init();
})();
