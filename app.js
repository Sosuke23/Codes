(() => {
  const data = Array.isArray(window.ALGORITHMS_DATA) ? window.ALGORITHMS_DATA : [];

  const elements = {
    totalCount: document.getElementById("total-count"),
    searchInput: document.getElementById("search-input"),
    categoryTabs: document.getElementById("category-tabs"),
    algoList: document.getElementById("algo-list"),
    crumbCategory: document.getElementById("crumb-category"),
    crumbFile: document.getElementById("crumb-file"),
    algoPath: document.getElementById("algo-path"),
    algoLines: document.getElementById("algo-lines"),
    algoLang: document.getElementById("algo-lang"),
    algoName: document.getElementById("algo-name"),
    codeTable: document.getElementById("code-table"),
    codeBody: document.getElementById("code-body"),
    codeScroll: document.getElementById("code-scroll"),
    copyBtn: document.getElementById("copy-btn"),
    copyLabel: document.getElementById("copy-label"),
    wrapToggle: document.getElementById("wrap-toggle"),
    themeToggle: document.getElementById("theme-toggle"),
    repoHome: document.getElementById("repo-home"),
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
    collapsedFolders: new Set(),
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
    const rows = lines
      .map(
        (lineHtml, index) =>
          `<tr><td class="line-num">${index + 1}</td><td class="line-code">${lineHtml || " "}</td></tr>`
      )
      .join("");

    elements.codeBody.innerHTML = rows;
    elements.codeScroll.scrollTop = 0;
    elements.codeScroll.scrollLeft = 0;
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

  function renderCategoryTabs() {
    const categories = ["ALL", ...new Set(data.map((item) => item.category))];
    elements.categoryTabs.innerHTML = "";

    for (const cat of categories) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-tab${state.category === cat ? " active" : ""}`;
      btn.textContent = cat === "ALL" ? "All" : cat;
      btn.addEventListener("click", () => {
        state.category = cat;
        renderCategoryTabs();
        renderList();
      });
      elements.categoryTabs.appendChild(btn);
    }
  }

  function getExtensionLabel(filename) {
    const dot = filename.lastIndexOf(".");
    return dot > 0 ? filename.slice(dot + 1) : "cpp";
  }

  function renderList() {
    const filtered = getFilteredAlgorithms();
    elements.algoList.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No matching files.";
      elements.algoList.appendChild(empty);
      return;
    }

    const grouped = new Map();
    for (const item of filtered) {
      if (!grouped.has(item.category)) {
        grouped.set(item.category, { label: item.categoryLabel, items: [] });
      }
      grouped.get(item.category).items.push(item);
    }

    const isSearching = state.query.trim().length > 0;

    for (const [catKey, group] of grouped) {
      const folderEl = document.createElement("div");
      const isCollapsed = !isSearching && state.collapsedFolders.has(catKey);
      folderEl.className = `folder-group${isCollapsed ? " collapsed" : ""}`;

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "folder-toggle";
      toggleBtn.innerHTML = `
        <span class="folder-left">
          <svg class="chevron" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path fill="currentColor" d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z"/>
          </svg>
          <span>${escapeHtml(catKey)}/</span>
        </span>
        <span class="folder-count">${group.items.length}</span>
      `;
      toggleBtn.title = group.label;
      toggleBtn.addEventListener("click", () => {
        if (state.collapsedFolders.has(catKey)) {
          state.collapsedFolders.delete(catKey);
        } else {
          state.collapsedFolders.add(catKey);
        }
        folderEl.classList.toggle("collapsed");
      });

      const itemsWrap = document.createElement("div");
      itemsWrap.className = "folder-items";

      for (const item of group.items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tree-item${item.id === state.selectedId ? " active" : ""}`;
        btn.dataset.id = item.id;
        btn.title = item.path;

        const nameEl = document.createElement("span");
        nameEl.className = "tree-item-name";
        nameEl.textContent = item.name;

        const extEl = document.createElement("span");
        extEl.className = "tree-item-ext";
        extEl.textContent = getExtensionLabel(item.filename);

        btn.append(nameEl, extEl);
        btn.addEventListener("click", () => {
          selectAlgorithm(item.id);
          closeMobileSidebar();
        });
        itemsWrap.appendChild(btn);
      }

      folderEl.append(toggleBtn, itemsWrap);
      elements.algoList.appendChild(folderEl);
    }
  }

  function selectAlgorithm(id, updateHash = true) {
    const algo = data.find((item) => item.id === id) || data[0];
    if (!algo) {
      return;
    }

    state.selectedId = algo.id;
    state.collapsedFolders.delete(algo.category);

    if (updateHash) {
      history.replaceState(null, "", `#${encodeURIComponent(algo.id)}`);
    }

    elements.crumbCategory.textContent = algo.category;
    elements.crumbCategory.dataset.category = algo.category;
    elements.crumbFile.textContent = algo.filename;
    elements.algoPath.textContent = algo.path;
    elements.algoLines.textContent = `${algo.lines} lines`;
    elements.algoLang.textContent = algo.language === "markdown" ? "Markdown" : "C++";
    elements.algoName.textContent = algo.name;
    document.title = `${algo.name} — Codes`;

    renderCodeLines(algo);
    renderList();

    const activeBtn = elements.algoList.querySelector(".tree-item.active");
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
      elements.copyLabel.textContent = "Copied";
      elements.copyBtn.classList.add("copied");
      setTimeout(() => {
        elements.copyLabel.textContent = "Copy";
        elements.copyBtn.classList.remove("copied");
      }, 1400);
    } catch {
      elements.copyLabel.textContent = "Failed";
      setTimeout(() => {
        elements.copyLabel.textContent = "Copy";
      }, 1400);
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("codes-theme", theme);
    elements.themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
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
    elements.totalCount.textContent = `${data.length} files`;
    applyTheme(state.theme);
    renderCategoryTabs();

    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const initial = data.find((item) => item.id === hashId) || data[0];
    if (initial) {
      selectAlgorithm(initial.id, false);
    } else {
      elements.algoName.textContent = "No algorithms indexed";
      elements.codeBody.innerHTML =
        '<tr><td class="line-num">1</td><td class="line-code">Run: python scripts/build_index.py</td></tr>';
    }

    elements.searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderList();
    });

    elements.crumbCategory.addEventListener("click", () => {
      const cat = elements.crumbCategory.dataset.category;
      if (!cat) return;
      state.category = cat;
      renderCategoryTabs();
      renderList();
    });

    elements.repoHome.addEventListener("click", (e) => {
      e.preventDefault();
      state.category = "ALL";
      state.query = "";
      elements.searchInput.value = "";
      renderCategoryTabs();
      renderList();
    });

    elements.copyBtn.addEventListener("click", copyCurrentCode);

    elements.wrapToggle.addEventListener("click", () => {
      state.wrapped = !state.wrapped;
      elements.codeTable.classList.toggle("wrapped", state.wrapped);
      elements.wrapToggle.setAttribute("aria-pressed", String(state.wrapped));
    });

    elements.themeToggle.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    elements.openSidebar.addEventListener("click", openMobileSidebar);
    elements.closeSidebar.addEventListener("click", closeMobileSidebar);
    elements.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    document.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const inSearch = document.activeElement === elements.searchInput;
      if (e.key === "/" && !inSearch) {
        e.preventDefault();
        elements.searchInput.focus();
      } else if (e.key === "Escape" && inSearch) {
        elements.searchInput.blur();
      } else if (e.key.toLowerCase() === "c" && !inSearch && !window.getSelection()?.toString()) {
        copyCurrentCode();
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !inSearch) {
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
