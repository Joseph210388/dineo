import { parseBlogMarkdown, safeHref, safeImageSrc } from "../../lib/blog-markdown";

function Inline({ nodes }) {
  return nodes.map((node, index) => {
    if (node.t === "text") {
      return node.v;
    }
    if (node.t === "br") {
      return <br key={index} />;
    }
    if (node.t === "strong") {
      return (
        <strong key={index} className="font-semibold">
          <Inline nodes={node.c} />
        </strong>
      );
    }
    if (node.t === "em") {
      return (
        <em key={index}>
          <Inline nodes={node.c} />
        </em>
      );
    }
    const href = safeHref(node.href);
    return href ? (
      <a key={index} href={href} className="font-medium text-red-800 underline underline-offset-2 hover:text-red-900" rel="noopener noreferrer">
        <Inline nodes={node.c} />
      </a>
    ) : (
      <Inline key={index} nodes={node.c} />
    );
  });
}

/** Dibuja el contenido de una entrada del blog (sin HTML crudo: cada bloque es un componente). */
export default function BlogContent({ source, className = "" }) {
  const blocks = parseBlogMarkdown(source);

  return (
    <div className={`space-y-4 text-base leading-relaxed text-stone-800 sm:text-[1.05rem] ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === "h2") {
          return (
            <h2 key={index} className="pt-4 text-2xl font-semibold leading-snug text-stone-900">
              <Inline nodes={block.inline} />
            </h2>
          );
        }
        if (block.type === "h3") {
          return (
            <h3 key={index} className="pt-2 text-xl font-semibold leading-snug text-stone-900">
              <Inline nodes={block.inline} />
            </h3>
          );
        }
        if (block.type === "ul" || block.type === "ol") {
          const List = block.type;
          return (
            <List key={index} className={`space-y-1 pl-6 ${block.type === "ul" ? "list-disc" : "list-decimal"}`}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <Inline nodes={item} />
                </li>
              ))}
            </List>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote key={index} className="border-l-4 border-red-800/40 pl-4 italic text-stone-700">
              <Inline nodes={block.inline} />
            </blockquote>
          );
        }
        if (block.type === "image") {
          const src = safeImageSrc(block.src);
          return src ? (
            <figure key={index}>
              <img src={src} alt={block.alt} loading="lazy" className="w-full max-w-full rounded-2xl border border-stone-200 bg-stone-100" />
              {block.alt ? <figcaption className="mt-2 text-center text-sm text-stone-600">{block.alt}</figcaption> : null}
            </figure>
          ) : null;
        }
        return (
          <p key={index}>
            <Inline nodes={block.inline} />
          </p>
        );
      })}
    </div>
  );
}
