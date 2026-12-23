const chapters = [
  { id: 1, title: "Grundregler", file: "./kapitel/kap1.md" },
  { id: 2, title: "Skapa en karaktär", file: "./kapitel/kap2.md" },
  { id: 3, title: "Talanger", file: "./kapitel/kap3.md" },
  { id: 4, title: "Ordmagi", file: "./kapitel/kap4.md" },
  { id: 5, title: "Fortsättning på Ordmagi", file: "./kapitel/kap5.md" },
  { id: 6, title: "Pengar och utrustning", file: "./kapitel/kap6.md" },
  { id: 7, title: "Strid och återhämtning", file: "./kapitel/kap7.md" },
  { id: 8, title: "Motståndare", file: "./kapitel/kap8.md" },
];

const elements = {
  chapterCount: document.querySelector("#chapter-count"),
  chapterNav: document.querySelector("#chapter-nav"),
  chapterPosition: document.querySelector("#chapter-position"),
  content: document.querySelector("#chapter-content"),
  menuToggle: document.querySelector("#menu-toggle"),
  meta: document.querySelector("#chapter-meta"),
  mobileScrim: document.querySelector("#mobile-scrim"),
  search: document.querySelector("#chapter-search"),
  searchToggle: document.querySelector("#search-toggle"),
  searchWrap: document.querySelector("#search-wrap"),
};

const loadedChapters = new Map();
let activeChapter = null;

function getChapterFromHash() {
  const id = Number(window.location.hash.match(/^#kapitel-(\d+)$/)?.[1]);
  return chapters.find((chapter) => chapter.id === id) ?? chapters[0];
}

function chapterButton(chapter, currentId, query = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chapter-link";
  button.dataset.chapterId = String(chapter.id);
  button.setAttribute("aria-current", chapter.id === currentId ? "page" : "false");

  if (!query) {
    const number = document.createElement("span");
    number.className = "chapter-number";
    number.textContent = String(chapter.id).padStart(2, "0");
    const title = document.createElement("span");
    title.className = "chapter-title";
    title.textContent = chapter.title;
    button.append(number, title);
  } else {
    button.classList.add("search-result");
    const number = document.createElement("span");
    number.className = "chapter-number";
    number.textContent = `KAPITEL ${String(chapter.id).padStart(2, "0")} · ${chapter.title}`;
    const snippet = document.createElement("span");
    snippet.className = "search-snippet";
    addHighlightedSnippet(snippet, loadedChapters.get(chapter.id).plain, query);
    button.append(number, snippet);
  }

  button.addEventListener("click", () => selectChapter(chapter));
  return button;
}

function addHighlightedSnippet(container, text, query) {
  const normalizedText = text.toLocaleLowerCase("sv-SE");
  const matchAt = normalizedText.indexOf(query);
  const start = Math.max(0, matchAt - 40);
  const end = Math.min(text.length, matchAt + query.length + 75);
  if (start > 0) container.append(document.createTextNode("…"));
  const before = text.slice(start, matchAt);
  const match = text.slice(matchAt, matchAt + query.length);
  const after = text.slice(matchAt + query.length, end);
  container.append(document.createTextNode(before));
  const mark = document.createElement("mark");
  mark.textContent = match;
  container.append(mark, document.createTextNode(after));
  if (end < text.length) container.append(document.createTextNode("…"));
}

function renderChapterList() {
  const query = elements.search.value.trim().toLocaleLowerCase("sv-SE");
  elements.chapterNav.replaceChildren();

  if (!query) {
    chapters.forEach((chapter) => elements.chapterNav.append(chapterButton(chapter, activeChapter?.id)));
    elements.chapterCount.textContent = `${chapters.length} kapitel`;
    return;
  }

  const matches = chapters.filter((chapter) => loadedChapters.get(chapter.id)?.plain.toLocaleLowerCase("sv-SE").includes(query));
  elements.chapterCount.textContent = `${matches.length} träffar`;
  matches.forEach((chapter) => elements.chapterNav.append(chapterButton(chapter, activeChapter?.id, query)));
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = "Inga kapitel matchar sökningen. Prova ett annat ord.";
    elements.chapterNav.append(empty);
  }
}

function updateActiveChapter(chapter) {
  elements.chapterNav.querySelectorAll(".chapter-link").forEach((button) => {
    button.setAttribute("aria-current", String(button.dataset.chapterId === String(chapter.id) ? "page" : "false"));
  });
}

function selectChapter(chapter, { updateHistory = true } = {}) {
  if (!loadedChapters.has(chapter.id)) return;
  const isNewChapter = activeChapter?.id !== chapter.id;
  activeChapter = chapter;

  if (updateHistory && window.location.hash !== `#kapitel-${chapter.id}`) {
    window.history.pushState(null, "", `#kapitel-${chapter.id}`);
  }

  elements.meta.querySelector(".chapter-kicker").textContent = `TRIPTYK · KAPITEL ${String(chapter.id).padStart(2, "0")}`;
  elements.chapterPosition.textContent = `${String(chapter.id).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`;
  elements.content.replaceChildren(sanitizeMarkdown(renderMarkdown(loadedChapters.get(chapter.id).markdown)));
  elements.content.classList.remove("is-entering");
  if (isNewChapter) {
    requestAnimationFrame(() => elements.content.classList.add("is-entering"));
  }
  renderChapterList();
  updateActiveChapter(chapter);
  document.title = `${chapter.title} — Triptyk`;

  if (window.matchMedia("(max-width: 760px)").matches) setSidebarOpen(false);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setSidebarOpen(isOpen) {
  document.body.classList.toggle("sidebar-hidden", !isOpen);
  elements.menuToggle.setAttribute("aria-expanded", String(isOpen));
  elements.menuToggle.setAttribute("aria-label", isOpen ? "Dölj kapitelmenyn" : "Visa kapitelmenyn");
}

function setSearchOpen(isOpen) {
  elements.searchWrap.hidden = !isOpen;
  elements.searchToggle.setAttribute("aria-expanded", String(isOpen));
  elements.searchToggle.setAttribute("aria-label", isOpen ? "Dölj sökfältet" : "Visa sökfältet");
  if (isOpen) elements.search.focus();
}

function plainText(markdown) {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/^\s*[-+]\s/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function isSafeUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return ["http:", "https:", "mailto:"].includes(url.protocol);
  } catch {
    return false;
  }
}

function renderInline(markdown) {
  const preserved = [];
  const keep = (html) => {
    const token = `\u0000${preserved.length}\u0000`;
    preserved.push(html);
    return token;
  };

  let text = markdown.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => (
    isSafeUrl(url) ? keep(`<a href="${escapeHtml(url)}">${renderInline(label)}</a>`) : escapeHtml(match)
  ));
  text = text.replace(/<[^>]*>/g, (tag) => keep(tag));
  text = text.replace(/`([^`]+)`/g, (_match, code) => keep(`<code>${escapeHtml(code)}</code>`));
  text = escapeHtml(text)
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, "$1")
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_match, a, b) => `<strong>${a ?? b}</strong>`)
    .replace(/~~(.+?)~~/g, "<del>$1</del>")
    .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[^_])_([^_]+)_(?!_)/g, "$1<em>$2</em>");
  return text.replace(/\u0000(\d+)\u0000/g, (_match, index) => preserved[Number(index)]);
}

function tableCells(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return line.includes("|") && tableCells(line).every((cell) => /^:?-{1,}:?$/.test(cell));
}

function isBlockStart(lines, index) {
  const line = lines[index];
  return /^ {0,3}(#{1,6})\s+/.test(line)
    || /^ {0,3}(```|~~~)/.test(line)
    || /^ {0,3}>\s?/.test(line)
    || /^ {0,3}([-+*]|\d+[.)])\s+/.test(line)
    || /^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)
    || (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1]));
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^ {0,3}(```|~~~)/);
    if (fence) {
      const codeLines = [];
      index += 1;
      while (index < lines.length && !new RegExp(`^ {0,3}${fence[1]}`).test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      output.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+\s*)?$/);
    if (heading) {
      const level = heading[1].length;
      output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      output.push("<hr>");
      index += 1;
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const header = tableCells(line);
      const alignments = tableCells(lines[index + 1]).map((cell) => (
        cell.startsWith(":") && cell.endsWith(":") ? "center" : cell.endsWith(":") ? "right" : cell.startsWith(":") ? "left" : ""
      ));
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes("|") && lines[index].trim()) {
        rows.push(tableCells(lines[index]));
        index += 1;
      }
      const cellHtml = (cell, cellIndex, tag) => {
        const align = alignments[cellIndex] ? ` style="text-align:${alignments[cellIndex]}"` : "";
        return `<${tag}${align}>${renderInline(cell ?? "")}</${tag}>`;
      };
      output.push(`<table><thead><tr>${header.map((cell, cellIndex) => cellHtml(cell, cellIndex, "th")).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${header.map((_cell, cellIndex) => cellHtml(row[cellIndex], cellIndex, "td")).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }

    const quote = line.match(/^ {0,3}>\s?(.*)$/);
    if (quote) {
      const quoteLines = [];
      while (index < lines.length) {
        const match = lines[index].match(/^ {0,3}>\s?(.*)$/);
        if (!match) break;
        quoteLines.push(match[1]);
        index += 1;
      }
      output.push(`<blockquote>${renderMarkdown(quoteLines.join("\n"))}</blockquote>`);
      continue;
    }

    const listItem = line.match(/^ {0,3}([-+*]|\d+[.)])\s+(.*)$/);
    if (listItem) {
      const ordered = /^\d/.test(listItem[1]);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(/^ {0,3}([-+*]|\d+[.)])\s+(.*)$/);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        items.push(`<li>${renderInline(item[2])}</li>`);
        index += 1;
      }
      output.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines, index)) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  }

  return output.join("");
}

function sanitizeMarkdown(html) {
  const allowedTags = new Set(["A", "BLOCKQUOTE", "BR", "CODE", "DEL", "EM", "H1", "H2", "H3", "H4", "H5", "H6", "HR", "IMG", "LI", "OL", "P", "PRE", "STRONG", "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "UL"]);
  const template = document.createElement("template");
  template.innerHTML = html;

  function clean(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (!allowedTags.has(node.tagName)) {
      node.remove();
      return;
    }

    Array.from(node.attributes).forEach((attribute) => {
      const allowedAttribute = node.tagName === "A" && ["href", "title"].includes(attribute.name)
        || node.tagName === "IMG" && ["src", "alt", "title", "width"].includes(attribute.name)
        || ["TH", "TD"].includes(node.tagName) && attribute.name === "style" && /^text-align:\s*(left|center|right);?$/i.test(attribute.value);
      if (!allowedAttribute) node.removeAttribute(attribute.name);
    });

    if (node.tagName === "A" && !isSafeUrl(node.getAttribute("href") ?? "")) node.removeAttribute("href");
    if (node.tagName === "IMG") {
      if (!isSafeUrl(node.getAttribute("src") ?? "") || !/^https?:/i.test(node.getAttribute("src") ?? "")) node.remove();
      const width = node.getAttribute("width");
      if (width && !/^\d{1,4}$/.test(width)) node.removeAttribute("width");
    }
    Array.from(node.childNodes).forEach(clean);
  }

  Array.from(template.content.childNodes).forEach(clean);
  return template.content;
}

async function loadChapters() {
  const results = await Promise.all(chapters.map(async (chapter) => {
    const response = await fetch(chapter.file);
    if (!response.ok) throw new Error(`${chapter.file} kunde inte läsas (${response.status}).`);
    const markdown = await response.text();
    return [chapter.id, { markdown, plain: plainText(markdown) }];
  }));
  results.forEach(([id, content]) => loadedChapters.set(id, content));
  elements.chapterCount.textContent = `${chapters.length} kapitel`;
  selectChapter(getChapterFromHash(), { updateHistory: false });
}

elements.menuToggle.addEventListener("click", () => {
  setSidebarOpen(document.body.classList.contains("sidebar-hidden"));
});
elements.mobileScrim.addEventListener("click", () => setSidebarOpen(false));
elements.searchToggle.addEventListener("click", () => {
  const sidebarIsHidden = document.body.classList.contains("sidebar-hidden");
  if (sidebarIsHidden) {
    setSidebarOpen(true);
    if (elements.searchWrap.hidden) setSearchOpen(true);
    else elements.search.focus();
    return;
  }
  const isOpen = elements.searchWrap.hidden;
  setSearchOpen(isOpen);
});
elements.search.addEventListener("input", renderChapterList);
window.addEventListener("popstate", () => selectChapter(getChapterFromHash(), { updateHistory: false }));
window.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    if (elements.searchWrap.hidden) setSearchOpen(true);
    else elements.search.focus();
    setSidebarOpen(true);
  }
  if (event.key === "Escape" && window.matchMedia("(max-width: 760px)").matches) setSidebarOpen(false);
});

loadChapters().catch((error) => {
  const message = document.createElement("div");
  message.className = "error-state";
  const heading = document.createElement("strong");
  heading.textContent = "Det gick inte att öppna spelboken.";
  const details = document.createElement("span");
  details.textContent = error.message;
  const help = document.createElement("span");
  help.textContent = "Kontrollera anslutningen och ladda om sidan.";
  message.append(heading, details, help);
  elements.content.replaceChildren(message);
  elements.chapterCount.textContent = "Kunde inte läsa kapitel";
  console.error(error);
});
