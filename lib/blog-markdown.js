// Formato del contenido del blog: un Markdown mínimo (negrita, cursiva, enlaces, títulos, listas, cita e imagen).
// Se guarda como texto y la web lo dibuja con componentes de React, nunca como HTML crudo:
// así nadie puede colar scripts en una entrada, aunque edite el texto a mano.

// El sufijo {50} es el ancho en % de la imagen; sin sufijo ocupa todo el ancho (entradas antiguas)
const IMAGE_LINE = /^!\[((?:\\.|[^\]\\])*)\]\((\S+?)\)(?:\{(\d+)\})?$/;
export const IMAGE_WIDTHS = [25, 50, 75, 100];
const LINK_AT_START = /^\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)/;

/** Enlaces permitidos: web, correo, teléfono o ruta interna. Todo lo demás (javascript:, data:…) se descarta. */
export function safeHref(value) {
  const href = String(value || "").trim();
  if (/^(https?:|mailto:|tel:)/i.test(href)) {
    return href;
  }
  return href.startsWith("/") && !href.startsWith("//") ? href : "";
}

/** Imágenes permitidas: https o ruta del propio sitio. */
export function safeImageSrc(value) {
  const src = String(value || "").trim();
  if (/^https:\/\//i.test(src)) {
    return src;
  }
  return src.startsWith("/") && !src.startsWith("//") ? src : "";
}

// Busca el cierre de una marca (** o *) saltando caracteres escapados
function findClosing(text, token, from) {
  for (let index = from; index < text.length; index += 1) {
    if (text[index] === "\\") {
      index += 1;
    } else if (text.startsWith(token, index)) {
      return index;
    } else if (token === "*" && text.startsWith("**", index)) {
      // Una negrita dentro de una cursiva: se salta entera
      index += 1;
    }
  }
  return -1;
}

/** Texto en línea → nodos { t: "text" | "br" | "strong" | "em" | "link" }. */
export function parseInline(text) {
  const nodes = [];
  let buffer = "";
  let index = 0;

  const flush = () => {
    if (buffer) {
      nodes.push({ t: "text", v: buffer });
      buffer = "";
    }
  };

  while (index < text.length) {
    const char = text[index];

    if (char === "\\" && index + 1 < text.length) {
      buffer += text[index + 1];
      index += 2;
    } else if (char === "\n") {
      flush();
      nodes.push({ t: "br" });
      index += 1;
    } else if (text.startsWith("**", index) && findClosing(text, "**", index + 2) > index + 2) {
      const end = findClosing(text, "**", index + 2);
      flush();
      nodes.push({ t: "strong", c: parseInline(text.slice(index + 2, end)) });
      index = end + 2;
    } else if (char === "*" && findClosing(text, "*", index + 1) > index + 1) {
      const end = findClosing(text, "*", index + 1);
      flush();
      nodes.push({ t: "em", c: parseInline(text.slice(index + 1, end)) });
      index = end + 1;
    } else if (char === "[" && LINK_AT_START.test(text.slice(index))) {
      const match = LINK_AT_START.exec(text.slice(index));
      flush();
      nodes.push({ t: "link", href: match[2], c: parseInline(match[1]) });
      index += match[0].length;
    } else {
      buffer += char;
      index += 1;
    }
  }

  flush();
  return nodes;
}

function parseChunk(chunk) {
  const lines = chunk.split("\n");

  const heading = lines.length === 1 ? /^(#{1,3})\s+(.+)$/.exec(chunk) : null;
  if (heading) {
    return { type: heading[1].length === 3 ? "h3" : "h2", inline: parseInline(heading[2]) };
  }

  const image = lines.length === 1 ? IMAGE_LINE.exec(chunk) : null;
  if (image) {
    const width = IMAGE_WIDTHS.includes(Number(image[3])) ? Number(image[3]) : 100;
    return { type: "image", alt: image[1].replace(/\\(.)/g, "$1"), src: image[2], width };
  }

  if (lines.every((line) => /^[-*+]\s+/.test(line))) {
    return { type: "ul", items: lines.map((line) => parseInline(line.replace(/^[-*+]\s+/, ""))) };
  }
  if (lines.every((line) => /^\d+\.\s+/.test(line))) {
    return { type: "ol", items: lines.map((line) => parseInline(line.replace(/^\d+\.\s+/, ""))) };
  }
  if (lines.every((line) => /^>\s?/.test(line))) {
    return { type: "quote", inline: parseInline(lines.map((line) => line.replace(/^>\s?/, "")).join("\n")) };
  }

  return { type: "p", inline: parseInline(chunk) };
}

/** Texto guardado → lista de bloques. Un texto plano antiguo (párrafos separados por línea en blanco) también vale. */
export function parseBlogMarkdown(source) {
  const text = String(source || "").replace(/\r\n?/g, "\n").trim();
  if (!text) {
    return [];
  }
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map(parseChunk);
}

function inlineToPlain(nodes) {
  return nodes
    .map((node) => {
      if (node.t === "text") return node.v;
      if (node.t === "br") return " ";
      return inlineToPlain(node.c);
    })
    .join("");
}

/** Resumen sin formato (para tarjetas y metadatos cuando la entrada no tiene resumen propio). */
export function blogPlainExcerpt(source, maxLength = 160) {
  const firstText = parseBlogMarkdown(source).find((block) => block.type === "p" || block.type === "quote");
  const plain = firstText ? inlineToPlain(firstText.inline).replace(/\s+/g, " ").trim() : "";
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 1).trimEnd()}…` : plain;
}
