// Puente entre el editor visual (DOM del navegador) y el texto guardado.
// Solo se usa en el navegador: recorre elementos reales del editor.
import { IMAGE_WIDTHS, parseBlogMarkdown, safeHref, safeImageSrc } from "./blog-markdown";

const BLOCK_TAGS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "BLOCKQUOTE", "FIGURE", "PRE"]);

// ---------- texto guardado → DOM del editor ----------

function inlineToDom(nodes, doc) {
  const fragment = doc.createDocumentFragment();
  for (const node of nodes) {
    if (node.t === "text") {
      fragment.append(doc.createTextNode(node.v));
    } else if (node.t === "br") {
      fragment.append(doc.createElement("br"));
    } else if (node.t === "strong" || node.t === "em") {
      const element = doc.createElement(node.t);
      element.append(inlineToDom(node.c, doc));
      fragment.append(element);
    } else {
      const href = safeHref(node.href);
      if (href) {
        const link = doc.createElement("a");
        link.setAttribute("href", href);
        link.append(inlineToDom(node.c, doc));
        fragment.append(link);
      } else {
        fragment.append(inlineToDom(node.c, doc));
      }
    }
  }
  return fragment;
}

export function markdownToDom(source, doc = document) {
  const fragment = doc.createDocumentFragment();

  for (const block of parseBlogMarkdown(source)) {
    if (block.type === "image") {
      const src = safeImageSrc(block.src);
      if (src) {
        const paragraph = doc.createElement("p");
        const image = doc.createElement("img");
        image.setAttribute("src", src);
        image.setAttribute("alt", block.alt);
        if (block.width < 100) image.setAttribute("data-width", block.width);
        paragraph.append(image);
        fragment.append(paragraph);
      }
    } else if (block.type === "ul" || block.type === "ol") {
      const list = doc.createElement(block.type);
      for (const item of block.items) {
        const li = doc.createElement("li");
        li.append(inlineToDom(item, doc));
        list.append(li);
      }
      fragment.append(list);
    } else {
      const element = doc.createElement(block.type === "quote" ? "blockquote" : block.type);
      element.append(inlineToDom(block.inline, doc));
      fragment.append(element);
    }
  }

  return fragment;
}

// ---------- DOM del editor → texto guardado ----------

const escapeText = (text) => text.replace(/\u00A0/g, " ").replace(/([\\*[\]])/g, "\\$1");
const encodeUrl = (url) => url.replace(/\s/g, "%20").replace(/\)/g, "%29");

// Una línea que empiece como un título, lista o cita se confundiría con ellos al leerla: se escapa
const escapeLineStarts = (text) => text.replace(/^(#{1,3}\s|>|[-*+]\s|\d+\.\s|!\[)/gm, "\\$1");

// Los espacios que quedan pegados a una marca se sacan fuera (** negrita ** no es válido)
function wrapMark(mark, inner) {
  const core = inner.trim();
  if (!core) {
    return inner;
  }
  const lead = /^\s*/.exec(inner)[0];
  const trail = /\s*$/.exec(inner)[0];
  return `${lead}${mark}${core}${mark}${trail}`;
}

function inlineMarkdown(node) {
  if (node.nodeType === 3) {
    return escapeText(node.nodeValue || "");
  }
  if (node.nodeType !== 1) {
    return "";
  }

  const tag = node.tagName;
  if (tag === "BR") {
    return "\n";
  }

  const inner = Array.from(node.childNodes).map(inlineMarkdown).join("");
  const style = node.style || {};
  const isBold = tag === "B" || tag === "STRONG" || Number(style.fontWeight) >= 600 || style.fontWeight === "bold";
  const isItalic = tag === "I" || tag === "EM" || style.fontStyle === "italic";

  let result = inner;
  if (tag === "A") {
    const href = safeHref(node.getAttribute("href"));
    result = href && inner.trim() ? `[${inner}](${encodeUrl(href)})` : inner;
  }
  if (isItalic) {
    result = wrapMark("*", result);
  }
  if (isBold) {
    result = wrapMark("**", result);
  }
  return result;
}

const tidy = (text) =>
  text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .trim();

function pushImage(node, out) {
  const src = safeImageSrc(node.getAttribute("src"));
  if (src) {
    const alt = (node.getAttribute("alt") || "").replace(/[[\]\n]/g, " ").trim();
    const width = Number(node.getAttribute("data-width"));
    const size = IMAGE_WIDTHS.includes(width) && width < 100 ? `{${width}}` : "";
    out.push(`![${alt}](${encodeUrl(src)})${size}`);
  }
}

function pushList(list, out) {
  const lines = [];
  const ordered = list.tagName === "OL";

  const collect = (current) => {
    for (const item of Array.from(current.children)) {
      if (item.tagName !== "LI") {
        continue;
      }
      let text = "";
      const nested = [];
      for (const child of Array.from(item.childNodes)) {
        if (child.nodeType === 1 && (child.tagName === "UL" || child.tagName === "OL")) {
          nested.push(child);
        } else {
          text += inlineMarkdown(child);
        }
      }
      const clean = tidy(text).replace(/\n/g, " ");
      if (clean) {
        lines.push(`${ordered ? `${lines.length + 1}.` : "-"} ${clean}`);
      }
      // Las sublistas se aplanan: el formato guardado solo tiene un nivel
      nested.forEach(collect);
    }
  };

  collect(list);
  if (lines.length) {
    out.push(lines.join("\n"));
  }
}

function emitContainer(element, kind, out) {
  let buffer = "";

  const flush = () => {
    const text = tidy(buffer);
    buffer = "";
    if (!text) {
      return;
    }
    if (kind === "h2") out.push(`## ${text.replace(/\n/g, " ")}`);
    else if (kind === "h3") out.push(`### ${text.replace(/\n/g, " ")}`);
    else if (kind === "quote") out.push(text.split("\n").map((line) => `> ${line}`).join("\n"));
    else out.push(escapeLineStarts(text));
  };

  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 1 && child.tagName === "IMG") {
      flush();
      pushImage(child, out);
    } else if (child.nodeType === 1 && BLOCK_TAGS.has(child.tagName)) {
      flush();
      emitElement(child, out);
    } else {
      buffer += inlineMarkdown(child);
    }
  }
  flush();
}

function emitElement(element, out) {
  const tag = element.tagName;
  if (tag === "UL" || tag === "OL") pushList(element, out);
  else if (tag === "H1" || tag === "H2") emitContainer(element, "h2", out);
  else if (/^H[3-6]$/.test(tag)) emitContainer(element, "h3", out);
  else if (tag === "BLOCKQUOTE") emitContainer(element, "quote", out);
  else emitContainer(element, "p", out);
}

/** Contenido del editor → texto guardado. */
export function domToMarkdown(root) {
  const out = [];
  emitContainer(root, "p", out);
  return out.join("\n\n");
}
