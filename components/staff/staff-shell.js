"use client";

import { useEffect, useRef, useState } from "react";
import StaffLink from "./staff-link";
import Image from "next/image";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  HiOutlineHome,
  HiOutlineBookOpen,
  HiOutlineCalendar,
  HiOutlineUsers,
  HiOutlineLogout,
  HiOutlineUser,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineCog,
  HiOutlineChevronUp,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineNewspaper,
  HiOutlineMail,
} from "react-icons/hi";
import Logo from "../../public/icons/logo.png";
import { signOutStaffAction } from "../../backend/actions/user";
import { userRoleLabel } from "../../backend/staff-format";
import StaffProfilePopup from "./staff-profile-popup";
import { getStaffPageMeta } from "../../lib/staff-page-meta";

function mainNavItems(isAdmin) {
  const items = [
    { href: "/staff", label: "Resumen", icon: HiOutlineHome, exact: true },
    { href: "/staff/dishes", label: "Carta", icon: HiOutlineBookOpen },
    { href: "/staff/blog", label: "Blog", icon: HiOutlineNewspaper },
    { href: "/staff/reservations", label: "Reservas", icon: HiOutlineCalendar },
    { href: "/staff/messages", label: "Mensajes", icon: HiOutlineMail },
  ];

  if (isAdmin) {
    items.push({ href: "/staff/users", label: "Usuarios", icon: HiOutlineUsers });
  }

  return items;
}

const COLLAPSED_KEY = "taipei_staff_sidebar_collapsed";

// Etiqueta flotante que aparece al pasar el ratón (o enfocar con teclado) cuando el menú está comprimido
function CollapsedTooltip({ label }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-stone-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 lg:block"
    >
      {label}
    </span>
  );
}

function isActivePath(pathname, href, exact) {
  if (exact) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Icono del enlace: mientras la página nueva carga se cambia por un spinner, así el clic se nota al instante
function NavIcon({ icon: Icon }) {
  const { pending } = useLinkStatus();

  return pending ? (
    <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-white/80 border-t-transparent" aria-hidden />
  ) : (
    <Icon className="h-5 w-5 shrink-0" aria-hidden />
  );
}

function NavItem({ item, pathname, onClick, collapsed, badge = 0 }) {
  const active = isActivePath(pathname, item.href, item.exact);

  return (
    <StaffLink
      href={item.href}
      onClick={onClick}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
        collapsed ? "lg:justify-center lg:px-0" : ""
      } ${active ? "bg-red-700 text-white" : "text-stone-300 hover:bg-stone-800 hover:text-white"}`}
    >
      <NavIcon icon={item.icon} />
      <span className={collapsed ? "lg:hidden" : ""}>{item.label}</span>
      {badge > 0 ? (
        <span
          className={`ml-auto rounded-full bg-red-600 px-1.5 text-xs font-semibold leading-5 text-white ${
            collapsed ? "lg:absolute lg:right-1 lg:top-0.5 lg:ml-0 lg:px-1 lg:text-[0.65rem] lg:leading-4" : ""
          }`}
        >
          <span aria-hidden>{badge > 99 ? "99+" : badge}</span>
          <span className="sr-only">{badge} sin leer</span>
        </span>
      ) : null}
      {collapsed ? <CollapsedTooltip label={item.label} /> : null}
    </StaffLink>
  );
}

export default function StaffShell({ user, unreadMessages = 0, children }) {
  const pathname = usePathname();
  const pageMeta = getStaffPageMeta(pathname);
  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profilePopupOpen, setProfilePopupOpen] = useState(false);
  const profileRef = useRef(null);
  const isAdmin = user.role === "admin";
  const items = mainNavItems(isAdmin);
  const settingsItem = {
    href: "/staff/settings",
    label: "Configuración",
    icon: HiOutlineCog,
  };

  // Recordamos la preferencia entre visitas (se lee tras montar para no desajustar el HTML del servidor)
  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSED_KEY) === "1");
  }, []);

  function toggleCollapsed() {
    setCollapsed((current) => {
      window.localStorage.setItem(COLLAPSED_KEY, current ? "0" : "1");
      return !current;
    });
    setProfileOpen(false);
  }

  function closeMenu() {
    setIsOpen(false);
    setProfileOpen(false);
  }

  useEffect(() => {
    function onPointerDown(event) {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function onKey(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="min-h-svh bg-cream text-stone-800">
      {isOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-stone-900/50 lg:hidden"
          aria-label="Cerrar menú"
          onClick={closeMenu}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(18rem,88vw)] flex-col bg-stone-900 text-stone-100 transition-[transform,width] duration-200 motion-reduce:transition-none lg:translate-x-0 ${
          collapsed ? "lg:w-[4.5rem]" : "lg:w-72"
        } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className={`flex items-center gap-3 border-b border-stone-800 px-5 py-5 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
          <Image src={Logo} alt="Taipei" className="h-10 w-10 rounded-lg object-contain" />
          <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="truncate text-sm font-semibold tracking-wide">Taipei</p>
            <p className="truncate text-xs text-stone-400">Panel DINEO</p>
          </div>
        </div>

        {/* Solo escritorio: en móvil el menú es un cajón y no se comprime */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expandir menú" : "Comprimir menú"}
          title={collapsed ? "Expandir menú" : "Comprimir menú"}
          className="absolute -right-3.5 top-[1.6rem] z-50 hidden h-7 w-7 items-center justify-center rounded-full border border-stone-600 bg-stone-800 text-stone-200 shadow-md transition hover:border-red-600 hover:bg-red-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 lg:flex"
        >
          {collapsed ? (
            <HiOutlineChevronRight className="h-4 w-4" aria-hidden />
          ) : (
            <HiOutlineChevronLeft className="h-4 w-4" aria-hidden />
          )}
        </button>

        <nav className={`flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4 ${collapsed ? "lg:overflow-visible" : ""}`}>
          {items.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              pathname={pathname}
              onClick={closeMenu}
              collapsed={collapsed}
              badge={item.href === "/staff/messages" ? unreadMessages : 0}
            />
          ))}
        </nav>

        <div className="mt-auto border-t border-stone-800 px-3 py-3">
          <NavItem item={settingsItem} pathname={pathname} onClick={closeMenu} collapsed={collapsed} />

          <div className="relative mt-2" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-800 text-xs font-semibold text-white">
                {`${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"}
              </span>
              <span className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
                <span className="block truncate text-sm font-medium text-stone-100">
                  {user.firstName} {user.lastName}
                </span>
                <span className="block truncate text-xs text-stone-400">{userRoleLabel(user.role)}</span>
              </span>
              <HiOutlineChevronUp
                className={`h-4 w-4 shrink-0 text-stone-400 transition ${profileOpen ? "" : "rotate-180"} ${collapsed ? "lg:hidden" : ""}`}
              />
              {collapsed && !profileOpen ? <CollapsedTooltip label={`${user.firstName} ${user.lastName}`} /> : null}
            </button>

            {profileOpen ? (
              <div
                role="menu"
                className={`absolute bottom-full left-0 right-0 z-10 mb-2 overflow-hidden rounded-xl border border-stone-700 bg-stone-800 shadow-lg ${
                  collapsed ? "lg:bottom-0 lg:left-full lg:right-auto lg:mb-0 lg:ml-3 lg:w-40" : ""
                }`}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfilePopupOpen(true);
                    closeMenu();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-stone-200 transition hover:bg-stone-700 focus:outline-none focus-visible:bg-stone-700"
                >
                  <HiOutlineUser className="h-4 w-4" aria-hidden />
                  Perfil
                </button>
                <form action={signOutStaffAction}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-stone-200 transition hover:bg-stone-700"
                  >
                    <HiOutlineLogout className="h-4 w-4" />
                    Salir
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      </aside>

      <div className={`transition-[padding] duration-200 motion-reduce:transition-none ${collapsed ? "lg:pl-[4.5rem]" : "lg:pl-72"}`}>
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-stone-200 bg-cream/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-stone-700 hover:bg-cream lg:hidden"
            onClick={() => setIsOpen(true)}
            aria-label="Abrir menú"
          >
            {isOpen ? <HiOutlineX className="h-6 w-6" /> : <HiOutlineMenu className="h-6 w-6" />}
          </button>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-stone-900 sm:text-lg">{pageMeta.title}</p>
            <p className="truncate text-sm text-stone-500">{pageMeta.subtitle}</p>
          </div>
        </header>
        <div className="px-4 py-5 sm:px-6 lg:px-8">{children}</div>
      </div>

      <StaffProfilePopup isOpen={profilePopupOpen} onClose={() => setProfilePopupOpen(false)} />
    </div>
  );
}
