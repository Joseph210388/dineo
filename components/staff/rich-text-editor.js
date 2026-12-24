"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MdFormatBold,
  MdFormatItalic,
  MdFormatListBulleted,
  MdFormatListNumbered,
  MdFormatQuote,
  MdFormatSize,
  MdImage,
  MdLink,
  MdLinkOff,
  MdRedo,
  MdTitle,
  MdUndo,
  MdArrowDownward,
  MdArrowUpward,
  MdFullscreen,
  MdFullscreenExit,
} from "react-icons/md";
import { uploadImage } from "../../backend/actions/storage";
import { fileToCompressedJpegFile } from "../../lib/image-file";
import { domToMarkdown, markdownToDom } from "../../lib/blog-editor-dom";
import { IMAGE_WIDTHS, parseBlogMarkdown } from "../../lib/blog-markdown";

// Nombres que entiende quien escribe; por dentro se sigue guardando el ancho en %
const IMAGE_SIZE_LABELS = { 25: "Pequeña", 50: "Mediana", 75: "Grande", 100: "Original" };

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Solo enlaces web, correo o teléfono; si falta el protocolo se añade https://
function normalizeLinkUrl(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "";
  }
  if (/^(https?:|mailto:|tel:)/i.test(text)) {
    return text;
  }
  return /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(text) ? `https://${text}` : "";
}

function ToolbarButton({ label, onClick, pressed, disabled, wide, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      // Con mousedown + preventDefault el texto seleccionado no pierde el foco al pulsar
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/25 disabled:opacity-50 sm:h-10 ${wide ? "!w-auto min-w-11" : "sm:w-10"} ${
        pressed ? "bg-red-800 text-white" : "hover:bg-stone-200/70"
      }`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-1 hidden h-6 w-px bg-stone-300 sm:block" aria-hidden />;
}

/**
 * Editor visual del blog (como Word o Blogger): se escribe y se da formato con botones.
 * Las imágenes se suben al Storage de Supabase (bucket blog) y se insertan donde está el cursor.
 * value / onChange trabajan con el texto guardado (Markdown mínimo, ver lib/blog-markdown.js).
 */
export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Empieza a escribir…",
  heightClass = "min-h-[16rem] max-h-[min(50vh,30rem)]",
  expanded = false,
  onToggleExpand,
}) {
  const editorRef = useRef(null);
  const fileRef = useRef(null);
  const savedRange = useRef(null);
  const draggedImage = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [, setImageRevision] = useState(0);
  const [isEmpty, setIsEmpty] = useState(() => parseBlogMarkdown(value).length === 0);
  const [active, setActive] = useState({ bold: false, italic: false, ul: false, ol: false, block: "p", link: false });
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // El contenido inicial se carga una sola vez: después manda lo que escribe la persona
  useEffect(() => {
    const editor = editorRef.current;
    editor.replaceChildren(markdownToDom(value, document));
    document.execCommand("defaultParagraphSeparator", false, "p");
    document.execCommand("styleWithCSS", false, "false");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La marca visual va en un atributo que no se guarda con el texto
  useEffect(() => {
    selectedImage?.setAttribute("data-selected", "");
    return () => selectedImage?.removeAttribute("data-selected");
  }, [selectedImage]);

  const emitChange = useCallback(() => {
    // Si la imagen elegida se borró con el teclado, se cierra su barra
    setSelectedImage((image) => (image && editorRef.current.contains(image) ? image : null));
    const markdown = domToMarkdown(editorRef.current);
    setIsEmpty(markdown.length === 0);
    onChange?.(markdown);
  }, [onChange]);

  const refreshActive = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) {
      return;
    }
    const block = String(document.queryCommandValue("formatBlock") || "p").toLowerCase().replace(/[<>]/g, "");
    const anchorElement = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
    setActive({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      ul: document.queryCommandState("insertUnorderedList"),
      ol: document.queryCommandState("insertOrderedList"),
      block,
      link: Boolean(anchorElement?.closest("a")),
    });
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActive);
    return () => document.removeEventListener("selectionchange", refreshActive);
  }, [refreshActive]);

  function saveRange() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current.contains(selection.anchorNode)) {
      savedRange.current = selection.getRangeAt(0).cloneRange();
    }
  }

  // Vuelve a poner el cursor donde estaba (o al final si nunca se había pulsado dentro)
  function restoreRange() {
    const editor = editorRef.current;
    editor.focus();
    const selection = window.getSelection();
    selection.removeAllRanges();
    if (savedRange.current) {
      selection.addRange(savedRange.current);
    } else {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.addRange(range);
    }
  }

  function run(command, argument) {
    editorRef.current.focus();
    document.execCommand(command, false, argument);
    emitChange();
    refreshActive();
  }

  // Pulsar de nuevo el mismo formato de bloque lo quita (vuelve a párrafo)
  function toggleBlock(tag) {
    run("formatBlock", active.block === tag ? "<p>" : `<${tag}>`);
  }

  function openLinkBar() {
    saveRange();
    if (active.link) {
      run("unlink");
      return;
    }
    setLinkError("");
    setLinkUrl("");
    setLinkOpen(true);
  }

  function applyLink(event) {
    event.preventDefault();
    const url = normalizeLinkUrl(linkUrl);
    if (!url) {
      setLinkError("Escribe una dirección válida, por ejemplo https://taipei.example");
      return;
    }
    restoreRange();
    const selection = window.getSelection();
    if (selection.isCollapsed) {
      document.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    } else {
      document.execCommand("createLink", false, url);
    }
    setLinkOpen(false);
    emitChange();
  }

  async function uploadAndInsert(file) {
    if (!file?.type?.startsWith("image/")) {
      setError("Solo se pueden insertar imágenes.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const compressed = await fileToCompressedJpegFile(file, { maxSide: 1600, quality: 0.8 });
      const body = new FormData();
      body.set("file", compressed);
      body.set("folder", "blog");
      const result = await uploadImage(body);
      if (!result.ok || !result.url) {
        throw new Error(result.error || "No se pudo subir la imagen");
      }
      restoreRange();
      document.execCommand("insertImage", false, result.url);
      emitChange();
    } catch (uploadError) {
      setError(uploadError.message || "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file && !uploading) {
      uploadAndInsert(file);
    }
  }

  // Pegar: las imágenes se suben a Storage; el texto entra limpio, sin los estilos de Word o de otra web
  function handlePaste(event) {
    const image = Array.from(event.clipboardData?.files || []).find((file) => file.type.startsWith("image/"));
    event.preventDefault();
    if (image) {
      saveRange();
      uploadAndInsert(image);
      return;
    }
    const text = event.clipboardData?.getData("text/plain") || "";
    if (!/\n/.test(text.trim())) {
      document.execCommand("insertText", false, text);
    } else {
      const html = text
        .trim()
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
        .join("");
      document.execCommand("insertHTML", false, html);
    }
    emitChange();
  }

  function resizeImage(width) {
    selectedImage.setAttribute("data-width", width);
    setImageRevision((revision) => revision + 1);
    emitChange();
  }

  // Bloque de primer nivel que contiene la imagen, y si no tiene nada más que ella
  function findImageBlock(image) {
    let block = image;
    while (block.parentNode !== editorRef.current) block = block.parentNode;
    const alone = block === image || (!block.textContent.trim() && block.querySelectorAll("img").length === 1);
    return { block, alone };
  }

  // La imagen pasa a un párrafo propio colocado antes de `reference` (null = al final)
  function moveImage(image, reference) {
    const { block, alone } = findImageBlock(image);
    if (alone && (reference === block || reference === block.nextSibling)) {
      return;
    }
    const paragraph = document.createElement("p");
    paragraph.append(image);
    editorRef.current.insertBefore(paragraph, reference);
    if (alone && block !== image) block.remove();
    paragraph.scrollIntoView({ block: "nearest" });
    emitChange();
  }

  function shiftImage(direction) {
    const { block, alone } = findImageBlock(selectedImage);
    if (direction < 0) {
      const previous = alone ? block.previousSibling : block;
      if (previous) moveImage(selectedImage, previous);
    } else if (!alone) {
      moveImage(selectedImage, block.nextSibling);
    } else if (block.nextSibling) {
      moveImage(selectedImage, block.nextSibling.nextSibling);
    }
  }

  function handleDragStart(event) {
    draggedImage.current = event.target.tagName === "IMG" ? event.target : null;
  }

  function handleDragOver(event) {
    if (draggedImage.current) event.preventDefault();
  }

  function handleDrop(event) {
    if (draggedImage.current) {
      // Se coloca antes del primer bloque cuya mitad queda por debajo del puntero
      event.preventDefault();
      const reference = Array.from(editorRef.current.children).find((child) => {
        const box = child.getBoundingClientRect();
        return event.clientY < box.top + box.height / 2;
      });
      moveImage(draggedImage.current, reference ?? null);
      draggedImage.current = null;
      return;
    }
    const image = Array.from(event.dataTransfer?.files || []).find((file) => file.type.startsWith("image/"));
    if (image) {
      event.preventDefault();
      saveRange();
      uploadAndInsert(image);
    }
  }

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openLinkBar();
    }
  }

  return (
    <div>
      <div
        role="toolbar"
        aria-label="Formato del texto"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-t-xl border border-b-0 border-stone-300 bg-cream-light px-1.5 py-1"
      >
        <ToolbarButton label="Deshacer" onClick={() => run("undo")}>
          <MdUndo className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarButton label="Rehacer" onClick={() => run("redo")}>
          <MdRedo className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton label="Título" pressed={active.block === "h2"} onClick={() => toggleBlock("h2")}>
          <MdTitle className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarButton label="Subtítulo" pressed={active.block === "h3"} onClick={() => toggleBlock("h3")}>
          <MdFormatSize className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton label="Negrita (Ctrl+B)" pressed={active.bold} onClick={() => run("bold")}>
          <MdFormatBold className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarButton label="Cursiva (Ctrl+I)" pressed={active.italic} onClick={() => run("italic")}>
          <MdFormatItalic className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton label="Lista con viñetas" pressed={active.ul} onClick={() => run("insertUnorderedList")}>
          <MdFormatListBulleted className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarButton label="Lista numerada" pressed={active.ol} onClick={() => run("insertOrderedList")}>
          <MdFormatListNumbered className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarButton label="Cita" pressed={active.block === "blockquote"} onClick={() => toggleBlock("blockquote")}>
          <MdFormatQuote className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton label={active.link ? "Quitar enlace" : "Enlace (Ctrl+K)"} pressed={active.link} onClick={openLinkBar}>
          {active.link ? <MdLinkOff className="h-5 w-5" aria-hidden /> : <MdLink className="h-5 w-5" aria-hidden />}
        </ToolbarButton>
        <ToolbarButton
          label={uploading ? "Subiendo imagen…" : "Insertar imagen"}
          disabled={uploading}
          onClick={() => {
            saveRange();
            fileRef.current?.click();
          }}
        >
          <MdImage className="h-5 w-5" aria-hidden />
        </ToolbarButton>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        {uploading ? <span className="ml-2 text-xs text-stone-600">Subiendo imagen…</span> : null}
        {onToggleExpand ? (
          <span className="ml-auto">
            <ToolbarButton label={expanded ? "Reducir ventana" : "Expandir ventana"} pressed={expanded} onClick={onToggleExpand}>
              {expanded ? <MdFullscreenExit className="h-5 w-5" aria-hidden /> : <MdFullscreen className="h-5 w-5" aria-hidden />}
            </ToolbarButton>
          </span>
        ) : null}
      </div>

      {selectedImage ? (
        <div role="group" aria-label="Imagen seleccionada" className="flex flex-wrap items-center gap-1 border border-b-0 border-stone-300 bg-cream-light px-3 py-1.5">
          <span className="mr-1 text-xs font-medium text-stone-700">Tamaño</span>
          {IMAGE_WIDTHS.map((width) => (
            <ToolbarButton
              key={width}
              wide
              label={`Imagen ${IMAGE_SIZE_LABELS[width].toLowerCase()}`}
              pressed={Number(selectedImage.getAttribute("data-width") || 100) === width}
              onClick={() => resizeImage(width)}
            >
              <span className="px-1.5 text-xs font-semibold">{IMAGE_SIZE_LABELS[width]}</span>
            </ToolbarButton>
          ))}
          <ToolbarDivider />
          <ToolbarButton label="Subir imagen" onClick={() => shiftImage(-1)}>
            <MdArrowUpward className="h-5 w-5" aria-hidden />
          </ToolbarButton>
          <ToolbarButton label="Bajar imagen" onClick={() => shiftImage(1)}>
            <MdArrowDownward className="h-5 w-5" aria-hidden />
          </ToolbarButton>
        </div>
      ) : null}

      {linkOpen ? (
        <form onSubmit={applyLink} className="flex flex-col gap-2 border border-b-0 border-stone-300 bg-cream-light px-3 py-2 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="blog-link-url">
            Dirección del enlace
          </label>
          <input
            id="blog-link-url"
            autoFocus
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="https://…"
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-red-700 focus:ring-4 focus:ring-red-700/15"
          />
          <div className="flex gap-2">
            <button type="submit" className="min-h-11 rounded-lg bg-red-800 px-4 text-sm font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30">
              Poner enlace
            </button>
            <button
              type="button"
              onClick={() => setLinkOpen(false)}
              className="min-h-11 rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 transition hover:bg-cream focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
            >
              Cancelar
            </button>
          </div>
          {linkError ? (
            <p role="alert" className="text-xs text-red-700 sm:basis-full">
              {linkError}
            </p>
          ) : null}
        </form>
      ) : null}

      <div className="relative">
        {isEmpty ? (
          <p className="pointer-events-none absolute left-4 top-3 text-base text-stone-500" aria-hidden>
            {placeholder}
          </p>
        ) : null}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Contenido del artículo"
          onInput={emitChange}
          onPaste={handlePaste}
          onDrop={handleDrop}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={() => (draggedImage.current = null)}
          onClick={(event) => setSelectedImage(event.target.tagName === "IMG" ? event.target : null)}
          onKeyDown={handleKeyDown}
          onBlur={saveRange}
          className={`thin-scrollbar ${heightClass} overflow-y-auto rounded-b-xl border border-stone-300 bg-white px-4 py-3 text-base leading-relaxed text-stone-800 outline-none focus:border-red-700 focus:ring-4 focus:ring-red-700/15 [&_a]:font-medium [&_a]:text-red-800 [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-red-800/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_img]:mx-auto [&_img]:my-3 [&_img]:max-w-full [&_img]:cursor-move [&_img[data-width='25']]:w-1/4 [&_img[data-width='50']]:w-1/2 [&_img[data-width='75']]:w-3/4 [&_img[data-selected]]:ring-4 [&_img[data-selected]]:ring-red-700/50 [&_img]:rounded-xl [&_img]:border [&_img]:border-stone-200 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6`}
        />
      </div>

      <p className="mt-1.5 text-xs text-stone-600">
        Pega o arrastra una imagen para insertarla. Pulsa sobre ella para cambiar su tamaño o moverla.
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
