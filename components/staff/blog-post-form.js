"use client";

import { useState } from "react";
import { POST_KINDS, POST_STATUSES } from "../../lib/blog";
import BlogCoverField from "./blog-cover-field";
import RichTextEditor from "./rich-text-editor";
import BlogContent from "../blog/blog-content";
import { BLOG_BODY_MAX_LENGTH } from "../../lib/blog";
import { useDirty } from "../../lib/use-dirty";

const TABS = [
  { id: "details", label: "Datos" },
  { id: "content", label: "Contenido" },
  { id: "preview", label: "Vista previa" },
];

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-stone-300/80 bg-cream px-3.5 py-2.5 text-sm text-stone-800 outline-none focus:border-red-700 focus:bg-white";

export default function BlogPostForm({ post = null, onSubmit, saving = false, error = "", expanded = false, onToggleExpand }) {
  const [title, setTitle] = useState(post?.title || "");
  const [slug, setSlug] = useState(post?.slug || "");
  const [excerpt, setExcerpt] = useState(post?.excerpt || "");
  const [body, setBody] = useState(post?.body || "");
  const [kind, setKind] = useState(post?.kind || "news");
  const [status, setStatus] = useState(post?.status || "draft");
  const [coverImageUrl, setCoverImageUrl] = useState(post?.coverImageUrl || "");
  const [tab, setTab] = useState("details");
  const [localError, setLocalError] = useState("");
  const { isDirty } = useDirty([title, slug, excerpt, body, kind, status, coverImageUrl]);

  function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim()) {
      setLocalError("Escribe el título del artículo.");
      setTab("details");
      return;
    }
    if (!body.trim()) {
      setLocalError("Escribe el contenido del artículo.");
      setTab("content");
      return;
    }
    if (body.length > BLOG_BODY_MAX_LENGTH) {
      setLocalError("El artículo es demasiado largo. Acórtalo o divídelo en dos.");
      return;
    }
    setLocalError("");
    const data = new FormData();
    if (post?.id) data.set("id", post.id);
    data.set("title", title);
    data.set("slug", slug);
    data.set("excerpt", excerpt);
    data.set("body", body);
    data.set("kind", kind);
    data.set("status", status);
    data.set("coverImageUrl", coverImageUrl);
    onSubmit?.(data);
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" aria-label="Secciones del artículo" className="flex gap-1 border-b border-stone-200 pb-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`blog-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`blog-panel-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`min-h-11 rounded-lg px-4 text-sm font-medium transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/25 ${
              tab === item.id ? "bg-red-800 text-white" : "text-stone-700 hover:bg-stone-200/70"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-1 pb-2 pt-4">
        {/* Los paneles Datos y Contenido se ocultan sin desmontarse: así no se pierde lo escrito ni el historial de deshacer */}
        <div
          role="tabpanel"
          id="blog-panel-details"
          aria-labelledby="blog-tab-details"
          className={`grid gap-4 lg:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)] ${tab === "details" ? "" : "hidden"}`}
        >
          <div>
            <p className="text-sm font-medium text-stone-700">Portada</p>
            <div className="mt-1.5">
              <BlogCoverField value={coverImageUrl} onChange={setCoverImageUrl} />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-stone-700">
              Título
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={fieldClass}
                placeholder="Menú del día, evento, promo…"
              />
            </label>

            <label className="block text-sm font-medium text-stone-700">
              Slug (URL)
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                className={fieldClass}
                placeholder="se-genera-solo-si-lo-dejas-vacío"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-stone-700">
                Tipo
                <select value={kind} onChange={(event) => setKind(event.target.value)} className={fieldClass}>
                  {POST_KINDS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Estado
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={fieldClass}
                >
                  {POST_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm font-medium text-stone-700">
              Resumen corto
              <textarea
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                rows={2}
                maxLength={280}
                className={fieldClass}
                placeholder="Una o dos frases para la tarjeta del listado"
              />
            </label>
          </div>
        </div>

        <div
          role="tabpanel"
          id="blog-panel-content"
          aria-labelledby="blog-tab-content"
          className={tab === "content" ? "" : "hidden"}
        >
          <RichTextEditor
            value={body}
            onChange={setBody}
            /* Ampliado, el editor ocupa el alto de la ventana menos cabecera, pestañas y pie */
            heightClass={expanded ? "h-[calc(96svh-20rem)] min-h-[16rem]" : "min-h-[16rem] max-h-[min(42vh,32rem)]"}
            expanded={expanded}
            onToggleExpand={onToggleExpand}
            placeholder="Escribe aquí la noticia. Usa la barra de arriba para dar formato."
          />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" id="blog-panel-preview" aria-labelledby="blog-tab-preview" className="rounded-xl border border-stone-300 bg-white px-5 py-4">
            <h2 className="text-2xl font-semibold text-stone-900">{title || "Sin título"}</h2>
            {coverImageUrl ? <img src={coverImageUrl} alt="" className="mt-4 aspect-[16/9] w-full max-w-full rounded-2xl object-cover" /> : null}
            <BlogContent source={body} className="mt-4" />
          </div>
        ) : null}
      </div>

      {localError || error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {localError || error}
        </p>
      ) : null}

      {isDirty || saving ? (
        <div className="mt-4 flex justify-end border-t border-stone-200 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-red-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-900 disabled:opacity-60"
          >
            {saving ? "Guardando…" : post?.id ? "Guardar cambios" : "Crear artículo"}
          </button>
        </div>
      ) : null}
    </form>
  );
}
