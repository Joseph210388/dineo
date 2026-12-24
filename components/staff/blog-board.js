"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import {
  createPostAction,
  deletePostAction,
  updatePostAction,
} from "../../backend/actions/blog";
import { formatDate } from "../../backend/staff-format";
import { postKindLabel, postStatusLabel } from "../../lib/blog";
import { matchesSearch, TABLE_PAGE_SIZE } from "../../lib/search-text";
import { usePaginator } from "../../lib/use-paginator";
import SearchInput from "../search-input/search-input";
import DataTable from "../data-table/data-table";
import IconButton from "../icon-button/icon-button";
import Popup from "../popup/popup";
import ConfirmPopup from "../popup/confirm-popup";
import BlogPostForm from "./blog-post-form";

export default function BlogBoard({ posts }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(
    () => posts.filter((post) => matchesSearch(`${post.title} ${post.kind} ${post.status}`, query)),
    [posts, query]
  );
  const page = usePaginator(filtered, TABLE_PAGE_SIZE);

  function openPost(post) {
    setCreating(false);
    setEditing(post);
    setError("");
  }

  const postColumns = [
    {
      key: "title",
      header: "Título",
      cell: (post) => (
        <>
          <button
            type="button"
            onClick={() => openPost(post)}
            className="text-left font-medium text-stone-900 hover:text-red-900"
          >
            {post.title}
          </button>
          {post.excerpt ? <p className="mt-0.5 line-clamp-1 text-xs text-stone-600">{post.excerpt}</p> : null}
        </>
      ),
    },
    { key: "kind", header: "Tipo", hideBelow: "sm", cell: (post) => <span className="text-stone-600">{postKindLabel(post.kind)}</span> },
    {
      key: "status",
      header: "Estado",
      cell: (post) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            post.status === "published" ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"
          }`}
        >
          {postStatusLabel(post.status)}
        </span>
      ),
    },
    {
      key: "date",
      header: "Fecha",
      hideBelow: "md",
      cell: (post) => <span className="text-stone-600">{formatDate(post.publishedAt || post.updatedAt)}</span>,
    },
    {
      key: "actions",
      header: "Acciones",
      headerClassName: "text-center",
      cell: (post) => (
        <div className="flex items-center justify-center gap-1.5">
          <IconButton label={`Editar ${post.title}`} title="Editar artículo" onClick={() => openPost(post)}>
            <HiOutlinePencil aria-hidden />
          </IconButton>
          <IconButton label={`Eliminar ${post.title}`} title="Eliminar artículo" tone="danger" onClick={() => setToDelete(post)}>
            <HiOutlineTrash aria-hidden />
          </IconButton>
        </div>
      ),
    },
  ];

  function closeEditor() {
    setEditing(null);
    setCreating(false);
    setError("");
    setToDelete(null);
    setExpanded(false);
  }

  async function handleSave(formData) {
    setSaving(true);
    setError("");
    const result = editing
      ? await updatePostAction(formData)
      : await createPostAction(formData);
    setSaving(false);
    if (!result.ok) {
      setError(result.error || "No se pudo guardar");
      return;
    }
    closeEditor();
    router.refresh();
  }

  async function handleDelete(id) {
    const data = new FormData();
    data.set("id", id);
    const result = await deletePostAction(data);
    if (result.ok) {
      setToDelete(null);
      closeEditor();
      router.refresh();
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* Buscador y botones en una sola fila (en móvil se apilan) y con la misma altura */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {posts.length > 0 ? (
          <div className="w-full sm:max-w-xl sm:flex-1">
            <SearchInput
              value={query}
              onChange={setQuery}
              label="Buscar artículo"
              placeholder="Título, tipo o estado"
            />
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Link
            href="/blog"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center rounded-xl border border-stone-300 bg-cream-light px-4 py-3 text-sm font-medium text-stone-700 hover:bg-cream"
          >
            Ver blog público
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setCreating(true);
              setError("");
            }}
            className="inline-flex items-center rounded-xl bg-red-700 px-4 py-3 text-sm font-medium text-white hover:bg-red-800"
          >
            Nuevo artículo
          </button>
        </div>
      </div>
      {posts.length > 0 ? (
        <p className="mt-2 text-sm text-stone-500">
          {page.total} coinciden · página {page.page} de {page.totalPages}
        </p>
      ) : null}

      {posts.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-10 text-center text-sm text-stone-500">
          Aún no hay artículos. Publica la primera noticia o promoción.
        </p>
      ) : page.total === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-10 text-center text-sm text-stone-500">
          Nada coincide con la búsqueda.
        </p>
      ) : (
        <DataTable
          className="mt-6"
          caption="Artículos del blog"
          columns={postColumns}
          paginator={page}
        />
      )}

      <Popup
        isOpen={creating || Boolean(editing)}
        onClose={closeEditor}
        title={editing ? "Editar artículo" : "Nuevo artículo"}
        showClose
        closePosition="bar"
        headerTone="brand"
        maxWidthClass={expanded ? "h-[96svh] !max-h-[96svh] max-w-[98vw]" : "max-w-[min(64rem,96vw)]"}
        panelBgClass="bg-cream"
        overflowMode="none"
        panelClassName="px-4 pb-5 pt-4 sm:px-6 sm:pb-6"
        zClass="z-[75]"
      >
        <BlogPostForm
          key={editing?.id || "new"}
          post={editing}
          saving={saving}
          error={error}
          expanded={expanded}
          onToggleExpand={() => setExpanded((current) => !current)}
          onSubmit={handleSave}
        />
      </Popup>

      <ConfirmPopup
        isOpen={Boolean(toDelete)}
        onCancel={() => setToDelete(null)}
        title="¿Eliminar este artículo?"
        description="Esta acción no se puede deshacer."
        itemName={toDelete?.title}
        itemImage={toDelete?.coverImageUrl || undefined}
        confirmLabel="Eliminar"
        onConfirm={() => handleDelete(toDelete.id)}
      />
    </div>
  );
}
