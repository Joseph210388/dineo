"use client";

import { useEffect, useState } from "react";
import Popup from "../popup/popup";
import { getMyStaffProfileAction } from "../../backend/actions/staff";
import { userRoleLabel } from "../../backend/staff-format";

function formatMemberSince(isoDate) {
  if (!isoDate) return "—";
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(new Date(isoDate));
}

function ProfileRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-sm text-stone-600">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-stone-900">{children}</dd>
    </div>
  );
}

/** Popup de solo lectura con los datos de la cuenta de quien está en el panel. */
export default function StaffProfilePopup({ isOpen, onClose }) {
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState("idle");

  // Se pide al abrir para que los datos (rol, estado) estén siempre al día
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setStatus("loading");
    getMyStaffProfileAction()
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setStatus(data ? "ready" : "error");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const initials = `${profile?.firstName?.[0] || ""}${profile?.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title="Mi perfil"
      showClose
      closePosition="bar"
      headerTone="brand"
      maxWidthClass="max-w-md"
      panelBgClass="bg-cream"
      panelClassName="px-5 pb-6 pt-5 sm:px-7"
    >
      {status === "loading" ? (
        <p className="py-10 text-center text-sm text-stone-600" role="status">
          Cargando perfil…
        </p>
      ) : status === "error" ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
          No se pudo cargar tu perfil. Cierra y vuelve a abrirlo.
        </p>
      ) : profile ? (
        <>
          <div className="flex items-center gap-4">
            {profile.photo ? (
              <img src={profile.photo} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-red-800 text-xl font-semibold text-white"
              >
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-stone-900">
                {profile.firstName} {profile.lastName}
              </p>
              <span className="mt-1 inline-flex rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                {userRoleLabel(profile.role)}
              </span>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-cream-light px-4">
            <ProfileRow label="Nombre">{profile.firstName}</ProfileRow>
            <ProfileRow label="Apellidos">{profile.lastName}</ProfileRow>
            <ProfileRow label="Correo">{profile.email}</ProfileRow>
            <ProfileRow label="Rol">{userRoleLabel(profile.role)}</ProfileRow>
            <ProfileRow label="Estado">
              <span className={profile.isActive ? "text-emerald-700" : "text-stone-600"}>
                {profile.isActive ? "Activa" : "Inactiva"}
              </span>
            </ProfileRow>
            <ProfileRow label="Miembro desde">{formatMemberSince(profile.createdAt)}</ProfileRow>
          </dl>
        </>
      ) : null}
    </Popup>
  );
}
