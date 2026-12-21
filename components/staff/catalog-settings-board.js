"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  HiOutlineBeaker,
  HiOutlineBookOpen,
  HiOutlineChevronRight,
  HiOutlineExclamationCircle,
  HiOutlineKey,
  HiOutlineMap,
  HiOutlineMail,
  HiOutlineShieldCheck,
  HiOutlineTag,
  HiOutlineUser,
  HiOutlineUserCircle,
} from "react-icons/hi";
import Popup from "../popup/popup";
import CatalogManager from "./catalog-manager";
import StaffProfilePopup from "./staff-profile-popup";
import StaffPasswordPopup from "./staff-password-popup";
import StaffEmailPopup from "./staff-email-popup";
import FloorPlanEditorPopup from "./floor-plan-editor";

const CATALOG_QUERY = {
  categories: "category",
  ingredients: "ingredient",
  allergens: "allergen",
  category: "category",
  ingredient: "ingredient",
  allergen: "allergen",
};

const CATALOGS = [
  {
    kind: "category",
    query: "categories",
    title: "Categorías",
    description: "Entradas, principales, postres… Agrupan la carta y las sugerencias.",
    shortDescription: "Entradas, principales, postres…",
    icon: HiOutlineTag,
  },
  {
    kind: "ingredient",
    query: "ingredients",
    title: "Ingredientes",
    description: "Catálogo para marcar en cada plato lo que lleva.",
    shortDescription: "Lo que lleva cada plato.",
    icon: HiOutlineBeaker,
  },
  {
    kind: "allergen",
    query: "allergens",
    title: "Alérgenos",
    description: "Catálogo para marcar en cada plato lo que aplica.",
    shortDescription: "Alertas de cada plato.",
    icon: HiOutlineExclamationCircle,
  },
];

// Cada grupo es una tarjeta con sus opciones en filas: así todo cabe en pantalla sin una columna larga
function SettingsGroup({ id, icon: Icon, title, description, children }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-stone-200 bg-cream-light shadow-sm shadow-stone-900/5">
      <div className="flex items-start gap-3 px-4 pb-3 pt-4 sm:px-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-800">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="text-base font-semibold text-stone-900">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-stone-600">{description}</p>
        </div>
      </div>
      <ul className="divide-y divide-stone-200 border-t border-stone-200">{children}</ul>
    </section>
  );
}

// Una opción dentro de un grupo: al pulsarla se abre su popup
function SettingsItem({ icon: Icon, title, description, meta, onClick }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="group flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition first:rounded-none last:rounded-b-2xl hover:bg-cream focus:outline-none focus-visible:bg-cream focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-red-700/20 sm:px-5"
      >
        <Icon className="h-5 w-5 shrink-0 text-stone-500 group-hover:text-red-800" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-stone-900">{title}</span>
          <span className="block text-sm text-stone-600">{description}</span>
        </span>
        {meta ? <span className="shrink-0 text-xs font-medium tabular-nums text-stone-600">{meta}</span> : null}
        <HiOutlineChevronRight className="h-4 w-4 shrink-0 text-stone-500 group-hover:text-red-800" aria-hidden />
      </button>
    </li>
  );
}

function kindFromQuery(value) {
  if (!value) {
    return null;
  }
  return CATALOG_QUERY[String(value).toLowerCase()] || null;
}

export default function CatalogSettingsBoard({ categories, ingredients, allergens }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [openKind, setOpenKind] = useState(() => kindFromQuery(searchParams.get("catalog")));
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);

  const itemsByKind = useMemo(
    () => ({
      category: categories,
      ingredient: ingredients,
      allergen: allergens,
    }),
    [categories, ingredients, allergens]
  );

  useEffect(() => {
    setOpenKind(kindFromQuery(searchParams.get("catalog")));
  }, [searchParams]);

  function setCatalogQuery(kind) {
    const entry = CATALOGS.find((item) => item.kind === kind);
    const params = new URLSearchParams(searchParams.toString());
    if (entry) {
      params.set("catalog", entry.query);
    } else {
      params.delete("catalog");
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function openCatalog(kind) {
    setOpenKind(kind);
    setCatalogQuery(kind);
  }

  function closeCatalog() {
    setOpenKind(null);
    setCatalogQuery(null);
  }

  const openMeta = CATALOGS.find((item) => item.kind === openKind);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <SettingsGroup id="settings-general" icon={HiOutlineUserCircle} title="General" description="Tu cuenta en el panel.">
          <SettingsItem
            icon={HiOutlineUser}
            title="Perfil"
            description="Tus datos de cuenta, rol y estado."
            onClick={() => setProfileOpen(true)}
          />
        </SettingsGroup>

        <SettingsGroup id="settings-security" icon={HiOutlineShieldCheck} title="Seguridad" description="Protege el acceso a tu cuenta.">
          <SettingsItem
            icon={HiOutlineKey}
            title="Cambiar contraseña"
            description="Se cierran tus demás sesiones."
            onClick={() => setPasswordOpen(true)}
          />
          <SettingsItem
            icon={HiOutlineMail}
            title="Cambiar correo"
            description="Con código en el correo actual y el nuevo."
            onClick={() => setEmailOpen(true)}
          />
        </SettingsGroup>

        <SettingsGroup id="settings-venue" icon={HiOutlineMap} title="Local" description="Cómo es tu salón.">
          <SettingsItem
            icon={HiOutlineMap}
            title="Plano del local"
            description="Coloca cada mesa donde está de verdad."
            onClick={() => setFloorPlanOpen(true)}
          />
        </SettingsGroup>

        <SettingsGroup id="settings-catalog" icon={HiOutlineBookOpen} title="Catálogo de la carta" description="Listas que se usan en cada plato.">
          {CATALOGS.map((catalog) => {
            const count = itemsByKind[catalog.kind]?.length || 0;
            return (
              <SettingsItem
                key={catalog.kind}
                icon={catalog.icon}
                title={catalog.title}
                description={catalog.shortDescription}
                meta={`${count} ${count === 1 ? "ítem" : "ítems"}`}
                onClick={() => openCatalog(catalog.kind)}
              />
            );
          })}
        </SettingsGroup>
      </div>

      <Popup
        isOpen={Boolean(openMeta)}
        onClose={closeCatalog}
        title={openMeta?.title || ""}
        headerTone="brand"
        maxWidthClass="max-w-lg"
        panelBgClass="bg-cream"
        overflowMode="none"
        panelClassName="min-h-0 max-h-[min(88svh,36rem)]"
      >
        {openMeta ? (
          <CatalogManager
            key={openMeta.kind}
            kind={openMeta.kind}
            title={openMeta.title}
            description={openMeta.description}
            items={itemsByKind[openMeta.kind] || []}
            variant="panel"
          />
        ) : null}
      </Popup>

      <StaffProfilePopup isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <StaffPasswordPopup isOpen={passwordOpen} onClose={() => setPasswordOpen(false)} />
      <StaffEmailPopup isOpen={emailOpen} onClose={() => setEmailOpen(false)} />
      <FloorPlanEditorPopup isOpen={floorPlanOpen} onClose={() => setFloorPlanOpen(false)} />
    </div>
  );
}
