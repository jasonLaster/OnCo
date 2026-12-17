// A deliberately small, non-validating JATS reader. Keep text and element order,
// never resolve external entities, and never pass upstream markup to the DOM.
const entities = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  minus: "−",
  le: "≤",
  ge: "≥",
  times: "×",
  thinsp: " ",
  alpha: "α",
  beta: "β",
};
function decode(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (raw, name) => {
    if (!name.startsWith("#")) return Object.hasOwn(entities, name) ? entities[name] : raw;
    const n = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : raw;
  });
}

function tree(xml) {
  if (typeof xml !== "string") return rootEmpty();
  const root = rootEmpty();
  const stack = [root];
  const tokens =
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[a-zA-Z!](?:[^"'<>]|"[^"]*"|'[^']*')*>|[^<]+|</g;
  for (const [token] of xml.matchAll(tokens)) {
    const parent = stack.at(-1);
    if (token.startsWith("<![CDATA[")) parent.children.push(token.slice(9, -3));
    else if (/^<[!?]/.test(token)) continue;
    else if (token.startsWith("</")) {
      if (stack.length === 1 || parent.name !== token.slice(2, -1).trim().toLowerCase()) return rootEmpty();
      stack.pop();
    } else if (token.startsWith("<") && token.length > 1) {
      const name = token
        .slice(1)
        .split(/[\s/>]/, 1)[0]
        .toLowerCase();
      const node = { name, tag: token, children: [] };
      parent.children.push(node);
      if (!token.endsWith("/>") && name !== "br") stack.push(node);
      if (stack.length > 128) return rootEmpty();
    } else parent.children.push(decode(token));
  }
  return stack.length === 1 ? root : rootEmpty();
}
function rootEmpty() {
  return { name: "", children: [] };
}
const children = (node, name) => (node?.children ?? []).filter(c => c.name && (!name || c.name === name));
const child = (node, name) => children(node, name)[0];
function find(node, name) {
  if (node?.name === name) return node;
  for (const c of children(node)) {
    const found = find(c, name);
    if (found) return found;
  }
}
function attr(node, key) {
  return node?.tag.match(new RegExp("\\s" + key + "=[\"']([^\"']*)[\"']", "i"))?.[1];
}
function inline(node) {
  if (typeof node === "string") return node;
  if (!node || ["table-wrap", "fig", "graphic", "supplementary-material"].includes(node.name)) return "";
  if (node.name === "xref" && attr(node, "ref-type") === "bibr") return "";
  if (node.name === "sup" && attr(find(node, "xref"), "ref-type") === "bibr") return "";
  const value = node.children.map(inline).join("");
  if (node.name === "sup") return /^[²³\d+−-]+$/.test(value) ? "^" + value : " " + value + " ";
  if (["p", "title", "break", "br", "label", "fn"].includes(node.name)) return " " + value + " ";
  return value;
}
const clean = s => s.replace(/\s+/g, " ").trim();
const content = node => clean(inline(node));

export function parseAbstract(html = "") {
  const result = [];
  if (typeof html !== "string") return result;
  let heading;
  for (const part of html.split(/(<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>)|<\/?p\b[^>]*>|<br\s*\/?>/i)) {
    if (!part) continue;
    const text = content(tree(part));
    if (/^<h[1-6]\b/i.test(part)) heading = text;
    else if (text) result.push({ id: "a" + result.length, ...(heading && { heading }), text });
  }
  return result;
}

function tableBlock(wrap, id) {
  const table = find(wrap, "table");
  const headers = [],
    rows = [],
    spans = {};
  function addRow(tr, isHeader) {
    const cells = children(tr).filter(c => c.name === "td" || c.name === "th");
    const target = isHeader ? headers : rows;
    if (!cells.length) return;
    // Preserve merged column groups, without duplicating their text in the quote index.
    cells.forEach((cell, i) => {
      const colSpan = Number(attr(cell, "colspan")) || 1;
      const rowSpan = Number(attr(cell, "rowspan")) || 1;
      if (colSpan > 1 || rowSpan > 1)
        spans[(isHeader ? "h" : "r") + target.length + "-" + i] = { colSpan, rowSpan };
    });
    target.push(cells.map(content));
  }
  for (const part of children(table)) {
    if (part.name === "tr") addRow(part, children(part, "td").length === 0);
    else if (part.name !== "tfoot") for (const tr of children(part, "tr")) addRow(tr, part.name === "thead");
  }
  const label = content(child(wrap, "label"));
  const caption = content(child(wrap, "caption"));
  const foot =
    content(child(wrap, "table-wrap-foot")) ||
    children(child(table, "tfoot"), "tr")
      .map(tr => children(tr).map(content).join(" "))
      .join(" ");
  return {
    type: "table",
    id,
    ...(label && { label }),
    ...(caption && { caption }),
    headers,
    rows,
    ...(foot && { foot }),
    ...(Object.keys(spans).length && { spans }),
  };
}

export function parseJats(xml = "") {
  const article = find(tree(xml), "article");
  const meta = find(article, "article-meta");
  const abstract = [],
    sections = [];
  for (const abs of children(meta ?? article, "abstract")) {
    function visit(node, heading) {
      for (const c of children(node)) {
        if (c.name === "sec") visit(c, content(child(c, "title")));
        if (c.name === "p" && content(c))
          abstract.push({ id: "a" + abstract.length, ...(heading && { heading }), text: content(c) });
      }
    }
    visit(abs, content(child(abs, "title")).replace(/^abstract$/i, ""));
  }
  let block = 0;
  function visitSection(node, level, heading) {
    let section;
    function start() {
      section = { id: "s" + sections.length, heading, level, blocks: [] };
      sections.push(section);
    }
    if (level) start();
    function walk(parent) {
      for (const c of children(parent)) {
        if (c.name === "sec" || c.name === "app") {
          visitSection(c, level + 1, content(child(c, "title")) || content(child(c, "label")) || heading);
          section = undefined; // A trailing paragraph belongs to the parent, after the subsection.
        } else if (c.name === "table-wrap" || c.name === "p") {
          if (!section) start();
          if (c.name === "table-wrap") section.blocks.push(tableBlock(c, "t" + block++));
          else {
            const text = content(c);
            if (text) section.blocks.push({ type: "paragraph", id: "p" + block++, text });
            if (find(c, "table-wrap")) walk(c);
          }
        } else if (!["title", "fig", "ref-list", "supplementary-material"].includes(c.name)) walk(c);
      }
    }
    walk(node);
  }
  visitSection(child(article, "body"), 0, "Full text");
  visitSection(child(article, "floats-group"), 0, "Tables");
  visitSection(find(child(article, "back"), "app-group"), 0, "Appendix");
  const identifier = type => content(children(meta, "article-id").find(c => attr(c, "pub-id-type") === type));
  return {
    pmid: identifier("pmid"),
    pmcid: identifier("pmcid") || identifier("pmc").replace(/^(\d+)$/, "PMC$1"),
    doi: identifier("doi"),
    title: content(find(meta, "article-title")),
    journal: content(find(article, "journal-title")),
    year: content(find(child(meta, "pub-date"), "year")),
    authors: children(child(meta, "contrib-group"), "contrib")
      .filter(c => attr(c, "contrib-type") === "author")
      .map(
        c =>
          [content(find(c, "given-names")), content(find(c, "surname"))].filter(Boolean).join(" ") ||
          content(child(c, "collab")),
      )
      .filter(Boolean)
      .join(", "),
    pubType: attr(article, "article-type") || "",
    abstract,
    sections: sections.filter(s => s.blocks.length || s.level === 1),
  };
}

const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
export function capArticle(article, limit = 750_000) {
  const safeTable = b =>
    b.type !== "table" ||
    (b.rows.length <= 8192 &&
      b.headers.length <= 8192 &&
      [...b.headers, ...b.rows].every(row => row.length <= 8192));
  if (
    bytes(article) <= limit &&
    article.abstract.length <= 8192 &&
    article.sections.length <= 8192 &&
    article.sections.every(s => s.blocks.length <= 8192 && s.blocks.every(safeTable))
  )
    return article;
  const result = { ...article, truncated: true, sections: [], abstract: [] };
  // Keep complete blocks. Even a single giant table must not crowd out subsequent prose.
  for (const key of ["authors", "title", "journal", "pubType"]) {
    if (bytes(result) > limit) result[key] = "";
  }
  let left = limit - bytes(result);
  function append(array, value) {
    const size = bytes(value) + (array.length ? 1 : 0);
    if (size > left || array.length >= 8192) return false;
    array.push(value);
    left -= size;
    return true;
  }
  for (const p of article.abstract) append(result.abstract, p);
  for (const s of article.sections) {
    const next = { ...s, blocks: [] };
    if (!append(result.sections, next)) break;
    for (const b of s.blocks) if (safeTable(b)) append(next.blocks, b);
  }
  return result;
}

// Both the on-demand reader and the backfill persist this exact representation.
export function buildArticle(record, full, pmcid) {
  const pmid = record?.pmid || full?.pmid || "";
  const confirmedPmc = record?.pmcid || (full ? pmcid : "");
  const doi = record?.doi || full?.doi || "";
  const sections = full?.sections ?? [];
  const hasBody = sections.some(s => s.blocks.length);
  const abstract = full?.abstract.length ? full.abstract : parseAbstract(record?.abstractText);
  return capArticle({
    pmid,
    pmcid: confirmedPmc,
    doi,
    title: full?.title || parseAbstract(record?.title)[0]?.text || "",
    authors: record?.authorString || full?.authors || "",
    journal: record?.journalInfo?.journal?.title || full?.journal || "",
    year: record?.pubYear || full?.year || "",
    pubType: record?.pubTypeList?.pubType?.join(", ") || full?.pubType || "",
    isOpenAccess: record ? record.isOpenAccess === "Y" : hasBody,
    sourceKind: hasBody ? "pmc-fulltext" : abstract.length ? "abstract-only" : "metadata-only",
    externalUrls: {
      ...(pmid && { pubmed: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }),
      ...(confirmedPmc && { pmc: "https://pmc.ncbi.nlm.nih.gov/articles/" + confirmedPmc + "/" }),
      ...(doi && { doi: "https://doi.org/" + doi }),
    },
    abstract,
    sections,
  });
}

// EFetch PubMed XML uses different tags from JATS. Only read the citation's
// identifiers, never an ArticleId from a reference or a related publication.
export function parsePubmed(xml, pmid) {
  const paper = find(tree(xml), "pubmedarticle");
  const citation = child(paper, "medlinecitation");
  if (content(child(citation, "pmid")) !== pmid) return;
  const article = child(citation, "article");
  const ids = children(child(child(paper, "pubmeddata"), "articleidlist"), "articleid");
  const id = type => content(ids.find(node => attr(node, "IdType") === type));
  const journal = child(article, "journal");
  return {
    pmid,
    pmcid: id("pmc"),
    doi: id("doi"),
    title: content(child(article, "articletitle")),
    abstractText: children(child(article, "abstract"), "abstracttext")
      .map(
        node =>
          (attr(node, "Label") ? `<h4>${attr(node, "Label")}</h4>` : "") +
          `<p>${content(node).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`,
      )
      .join(""),
    authorString: children(child(article, "authorlist"), "author")
      .map(
        node =>
          content(child(node, "collectivename")) ||
          [content(child(node, "lastname")), content(child(node, "initials"))].filter(Boolean).join(" "),
      )
      .join(", "),
    journalInfo: { journal: { title: content(child(journal, "title")) } },
    pubYear: content(find(child(journal, "journalissue"), "year")),
    pubTypeList: { pubType: children(child(article, "publicationtypelist"), "publicationtype").map(content) },
  };
}
