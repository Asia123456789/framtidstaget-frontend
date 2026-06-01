"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import * as userApi from "@/api/userApi";
import type { User } from "@/api/userApi";
import { getUserId } from "@/api/userApi";
import { getAuth } from "@/lib/auth";

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
interface FormData {
  first_name: string; last_name: string; email: string; phone: string;
  role: string; password: string; confirm_password: string; picture: string;
}

const EMPTY_FORM: FormData = {
  first_name: "", last_name: "", email: "", phone: "",
  role: "user", password: "", confirm_password: "", picture: "",
};

/* ─────────────────────────────────────────
   Helpers (module-level)
───────────────────────────────────────── */
function getInitials(f: string, l: string) {
  return `${f?.[0] ?? ""}${l?.[0] ?? ""}`.toUpperCase() || "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE  = /^(\+46|0)[\d\s\-]{7,12}$/;

function pwStrength(pw: string): { level: number; label: string; color: string } {
  if (!pw)           return { level: 0, label: "",       color: "#e2e8f0" };
  if (pw.length < 6) return { level: 1, label: "Weak",   color: "#ef4444" };
  if (pw.length < 10) return { level: 2, label: "Medium", color: "#f97316" };
  return               { level: 3, label: "Strong",  color: "#22c55e" };
}

const LABEL: React.CSSProperties = {
  display: "block", fontSize: "0.68rem", fontWeight: 700,
  color: "var(--slate-500)", textTransform: "uppercase",
  letterSpacing: "0.08em", marginBottom: "0.45rem",
};

function SectionHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1.25rem" }}>
      <div style={{
        width: 30, height: 30, borderRadius: "var(--radius-sm)",
        background: "var(--green-50)", border: "1.5px solid var(--green-100)",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>
        <i className={`pi ${icon}`} style={{ fontSize: "0.72rem", color: "var(--green-700)" }} />
      </div>
      <span style={{ fontSize: "0.68rem", fontWeight: 800, color: "var(--slate-600)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
        {title}
      </span>
      <div style={{ flex: 1, height: 1, background: "var(--slate-100)" }} />
    </div>
  );
}

function Field({ label, icon, required = false, hint, children }: {
  label: string; icon: string; required?: boolean; hint?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label style={LABEL}>
        {label}{required && <span style={{ color: "#ef4444" }}> *</span>}
      </label>
      <div style={{ position: "relative" }}>
        <i className={`pi ${icon}`} style={{
          position: "absolute", left: "0.875rem", top: "50%",
          transform: "translateY(-50%)",
          color: "var(--slate-400)", fontSize: "0.82rem", zIndex: 1, pointerEvents: "none",
        }} />
        {children}
      </div>
      {hint && <p style={{ fontSize: "0.68rem", color: "var(--slate-400)", margin: "0.3rem 0 0" }}>{hint}</p>}
    </div>
  );
}

function EyeBtn({ show, toggle }: { show: boolean; toggle: () => void }) {
  return (
    <button
      type="button" onClick={toggle}
      style={{
        position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
        background: "none", border: "none", cursor: "pointer",
        color: "var(--slate-400)", padding: 0, display: "flex", alignItems: "center",
        transition: "color 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget.style.color = "var(--slate-600)")}
      onMouseLeave={e => (e.currentTarget.style.color = "var(--slate-400)")}
    >
      <i className={`pi ${show ? "pi-eye-slash" : "pi-eye"}`} style={{ fontSize: "0.875rem" }} />
    </button>
  );
}

/* ─────────────────────────────────────────
   Page Component
───────────────────────────────────────── */
export default function UsersPage() {
  const router       = useRouter();
  const toast        = useRef<Toast>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [users,        setUsers]        = useState<User[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [dialogOpen,   setDialogOpen]   = useState(false);
  const [isEditing,    setIsEditing]    = useState(false);
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [form,         setForm]         = useState<FormData>(EMPTY_FORM);
  const [submitting,   setSubmitting]   = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting,     setDeleting]     = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [roleFilter,   setRoleFilter]   = useState("all");
  const [showPass,     setShowPass]     = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [picHover,     setPicHover]     = useState(false);

  useEffect(() => {
    const auth = getAuth();
    if (!auth || auth.role !== "Superadmin") router.replace("/dashboard");
  }, [router]);

  const auth = getAuth();
  if (!auth || auth.role !== "Superadmin") return null;

  /* eslint-disable react-hooks/rules-of-hooks */
  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setUsers(await userApi.getUsers());
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: err instanceof Error ? err.message : "Failed to fetch users", life: 4000 });
    } finally { setLoading(false); }
  };

  const openNew = () => {
    setIsEditing(false); setEditingId(null);
    setForm(EMPTY_FORM); setShowPass(false); setShowConfirm(false);
    setDialogOpen(true);
  };

  const openEdit = (u: User) => {
    setIsEditing(true); setEditingId(getUserId(u) || null);
    setForm({ first_name: u.first_name || "", last_name: u.last_name || "", email: u.email || "", phone: u.phone || "", role: u.role || "user", password: "", confirm_password: "", picture: u.picture || "" });
    setShowPass(false); setShowConfirm(false);
    setDialogOpen(true);
  };

  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.current?.show({ severity: "warn", summary: "Too large", detail: "Max 5 MB.", life: 3000 }); return;
    }
    const r = new FileReader();
    r.onload = () => setForm(p => ({ ...p, picture: r.result as string }));
    r.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSave = async () => {
    if (!form.first_name || !form.last_name || !form.email) {
      toast.current?.show({ severity: "warn", summary: "Required", detail: "First name, last name and email are required.", life: 3000 }); return;
    }
    if (!EMAIL_RE.test(form.email)) {
      toast.current?.show({ severity: "warn", summary: "Invalid email", detail: "Please enter a valid email address.", life: 3000 }); return;
    }
    if (form.phone && !PHONE_RE.test(form.phone)) {
      toast.current?.show({ severity: "warn", summary: "Invalid phone", detail: "Enter a valid Swedish number, e.g. +46 70 123 456 or 070-123456.", life: 3000 }); return;
    }
    if (!isEditing && !form.password) {
      toast.current?.show({ severity: "warn", summary: "Required", detail: "Password is required for new users.", life: 3000 }); return;
    }
    if (form.password && form.password.length < 6) {
      toast.current?.show({ severity: "warn", summary: "Too short", detail: "Password must be at least 6 characters.", life: 3000 }); return;
    }
    if (form.password && form.password !== form.confirm_password) {
      toast.current?.show({ severity: "warn", summary: "Mismatch", detail: "Passwords do not match.", life: 3000 }); return;
    }
    const payload: Partial<User> = { first_name: form.first_name, last_name: form.last_name, email: form.email, phone: form.phone, role: form.role };
    if (form.picture)  payload.picture  = form.picture;
    if (form.password) payload.password = form.password;
    try {
      setSubmitting(true);
      if (isEditing && editingId) {
        await userApi.updateUser(editingId, payload);
        toast.current?.show({ severity: "success", summary: "Updated", detail: "User updated successfully.", life: 3000 });
      } else {
        await userApi.createUser(payload);
        toast.current?.show({ severity: "success", summary: "Created", detail: "User created successfully.", life: 3000 });
      }
      setDialogOpen(false);
      await fetchUsers();
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: err instanceof Error ? err.message : "Failed to save.", life: 4000 });
    } finally { setSubmitting(false); }
  };

  const removeUser = (u: User) => setDeleteTarget(u);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await userApi.deleteUser(getUserId(deleteTarget));
      toast.current?.show({ severity: "success", summary: "Deleted", detail: "User deleted.", life: 3000 });
      setDeleteTarget(null);
      await fetchUsers();
    } catch {
      toast.current?.show({ severity: "error", summary: "Error", detail: "Failed to delete.", life: 4000 });
    } finally {
      setDeleting(false);
    }
  };

  /* ── Stats ── */
  const totalCount  = users.length;
  const adminCount  = users.filter(u => u.role === "Superadmin").length;
  const userCount   = totalCount - adminCount;

  /* ── Role filter ── */
  const filteredUsers = roleFilter === "all" ? users
    : roleFilter === "Superadmin" ? users.filter(u => u.role === "Superadmin")
    : users.filter(u => u.role !== "Superadmin");

  /* ── Column templates ── */
  const nameTemplate = (u: User) => (
    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
      <img
        src={u.picture || "/default-avatar.svg"}
        alt=""
        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: "2.5px solid var(--green-200)", boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}
      />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--slate-800)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {`${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || "—"}
        </div>
        <div style={{ fontSize: "0.72rem", color: "var(--slate-400)", lineHeight: 1.3 }}>{u.email || "—"}</div>
      </div>
    </div>
  );

  const roleTemplate = (u: User) => {
    const sa = u.role === "Superadmin";
    return (
      <div style={{
        display: "inline-flex", alignItems: "center", gap: "0.375rem",
        padding: "0.3rem 0.75rem", borderRadius: "999px",
        background: sa ? "rgba(108,186,20,0.1)" : "var(--slate-100)",
        border: `1px solid ${sa ? "rgba(108,186,20,0.25)" : "var(--slate-200)"}`,
        fontSize: "0.72rem", fontWeight: 700,
        color: sa ? "var(--green-700)" : "var(--slate-500)",
      }}>
        <i className={`pi ${sa ? "pi-star-fill" : "pi-user"}`} style={{ fontSize: "0.58rem" }} />
        {sa ? "Superadmin" : "User"}
      </div>
    );
  };

  const actBtn = (hoverBg: string, hoverBorder: string, hoverColor: string) => ({
    base: {
      width: 32, height: 32, borderRadius: "var(--radius-sm)",
      background: "transparent", border: "1px solid transparent",
      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
      color: "var(--slate-400)", transition: "all 0.15s",
    } as React.CSSProperties,
    enter: (e: React.MouseEvent) => {
      const el = e.currentTarget as HTMLElement;
      el.style.background = hoverBg; el.style.borderColor = hoverBorder; el.style.color = hoverColor;
    },
    leave: (e: React.MouseEvent) => {
      const el = e.currentTarget as HTMLElement;
      el.style.background = "transparent"; el.style.borderColor = "transparent"; el.style.color = "var(--slate-400)";
    },
  });

  const actionsTemplate = (u: User) => {
    const edit = actBtn("var(--green-50)", "var(--green-200)", "var(--green-700)");
    const del  = actBtn("rgba(239,68,68,0.08)", "rgba(239,68,68,0.2)", "#ef4444");
    return (
      <div style={{ display: "flex", gap: "0.25rem", justifyContent: "flex-end" }}>
        <button style={edit.base} onMouseEnter={edit.enter} onMouseLeave={edit.leave} onClick={() => openEdit(u)} title="Edit">
          <i className="pi pi-pencil" style={{ fontSize: "0.78rem" }} />
        </button>
        <button style={del.base} onMouseEnter={del.enter} onMouseLeave={del.leave} onClick={() => removeUser(u)} title="Delete">
          <i className="pi pi-trash" style={{ fontSize: "0.78rem" }} />
        </button>
      </div>
    );
  };

  const dateTemplate = (u: User) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
      <span style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>
        {u.created_at ? new Date(u.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—"}
      </span>
      {u.created_user && (
        <span style={{ fontSize: "0.68rem", color: "var(--slate-400)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
          <i className="pi pi-user" style={{ fontSize: "0.58rem" }} />
          {u.created_user}
        </span>
      )}
    </div>
  );

  const emailInvalid = !!(form.email && !EMAIL_RE.test(form.email));
  const phoneInvalid = !!(form.phone && !PHONE_RE.test(form.phone));

  const pwMatch   = !!(form.password && form.confirm_password && form.password === form.confirm_password);
  const pwNoMatch = !!(form.confirm_password && form.password !== form.confirm_password);
  const { level: pwLevel, label: pwLabel, color: pwColor } = pwStrength(form.password);

  const iStyle: React.CSSProperties = { width: "100%", paddingLeft: "2.4rem", background: "var(--slate-50)" };
  const iStylePR: React.CSSProperties = { ...iStyle, paddingRight: "2.75rem" };

  const dialogFooter = (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.25rem 0" }}>
      <span style={{ fontSize: "0.72rem", color: "var(--slate-400)" }}>
        {isEditing ? "Editing existing user" : "All fields marked * are required"}
      </span>
      <div style={{ display: "flex", gap: "0.625rem" }}>
        <Button label="Cancel" icon="pi pi-times" outlined severity="secondary" onClick={() => setDialogOpen(false)} style={{ borderRadius: "var(--radius-md)" }} />
        <Button
          label={submitting ? "Saving…" : isEditing ? "Update User" : "Create User"}
          icon={submitting ? "pi pi-spin pi-spinner" : isEditing ? "pi pi-check" : "pi pi-user-plus"}
          disabled={submitting} onClick={handleSave}
          style={{ borderRadius: "var(--radius-md)", fontWeight: 700 }}
        />
      </div>
    </div>
  );

  /* ───────────────────────
     Render
  ─────────────────────── */
  return (
    <div>
      <Toast ref={toast} />
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePictureChange} style={{ display: "none" }} />

      {/* ── Page header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.375rem", fontWeight: 800, color: "var(--slate-900)", margin: "0 0 0.25rem", letterSpacing: "-0.02em" }}>
            User Management
          </h1>
          <p style={{ fontSize: "0.8rem", color: "var(--slate-400)", margin: 0, fontWeight: 500 }}>
            {loading ? "Loading…" : `${totalCount} registered user${totalCount !== 1 ? "s" : ""} in the system`}
          </p>
        </div>
        <Button label="Add User" icon="pi pi-plus" onClick={openNew} style={{ borderRadius: "var(--radius-md)", fontWeight: 700, gap: "0.5rem" }} />
      </div>

      {/* ── Stats cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { icon: "pi-users",    label: "Total Users",   value: totalCount, iconColor: "#6366f1", iconBg: "rgba(99,102,241,0.1)",    border: "rgba(99,102,241,0.18)" },
          { icon: "pi-star",     label: "Superadmins",   value: adminCount, iconColor: "var(--green-600)", iconBg: "var(--green-50)", border: "var(--green-200)" },
          { icon: "pi-user",     label: "Regular Users", value: userCount,  iconColor: "var(--slate-500)", iconBg: "var(--slate-100)",border: "var(--slate-200)" },
        ].map(({ icon, label, value, iconColor, iconBg, border }) => (
          <div
            key={label}
            style={{
              background: "white", borderRadius: "var(--radius-lg)",
              border: "1px solid var(--slate-200)", padding: "1.125rem 1.375rem",
              display: "flex", alignItems: "center", gap: "1rem",
              boxShadow: "var(--shadow-sm)", transition: "box-shadow 0.2s, transform 0.2s",
            }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "var(--shadow-md)"; el.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "var(--shadow-sm)"; el.style.transform = "translateY(0)"; }}
          >
            <div style={{
              width: 46, height: 46, borderRadius: "var(--radius-md)", flexShrink: 0,
              background: iconBg, border: `1px solid ${border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <i className={`pi ${icon}`} style={{ fontSize: "1.15rem", color: iconColor }} />
            </div>
            <div>
              <div style={{ fontSize: "1.625rem", fontWeight: 900, color: "var(--slate-900)", lineHeight: 1, letterSpacing: "-0.04em" }}>
                {loading ? "—" : value}
              </div>
              <div style={{ fontSize: "0.7rem", color: "var(--slate-400)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: "0.25rem" }}>
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Table card ── */}
      <div style={{ background: "white", borderRadius: "var(--radius-lg)", border: "1px solid var(--slate-200)", boxShadow: "var(--shadow-sm)", overflow: "hidden" }}>

        {/* Toolbar */}
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--slate-100)", display: "flex", alignItems: "center", gap: "0.875rem", flexWrap: "wrap" }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 340 }}>
            <i className="pi pi-search" style={{ position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)", color: "var(--slate-400)", fontSize: "0.82rem", zIndex: 1 }} />
            <InputText
              value={globalFilter}
              onChange={e => setGlobalFilter(e.target.value)}
              placeholder="Search name, email, phone…"
              style={{ paddingLeft: "2.5rem", width: "100%", background: "var(--slate-50)", fontSize: "0.85rem" }}
            />
          </div>

          {/* Role filter pills */}
          <div style={{ display: "flex", gap: "0.25rem", background: "var(--slate-100)", borderRadius: "var(--radius-md)", padding: "3px" }}>
            {[
              { key: "all",        label: "All",       count: totalCount },
              { key: "Superadmin", label: "Superadmin",count: adminCount },
              { key: "user",       label: "Users",     count: userCount  },
            ].map(({ key, label, count }) => {
              const active = roleFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setRoleFilter(key)}
                  style={{
                    padding: "0.35rem 0.875rem", borderRadius: "var(--radius-sm)",
                    border: "none", cursor: "pointer",
                    fontSize: "0.78rem", fontWeight: 600,
                    background: active ? "white" : "transparent",
                    color: active ? "var(--slate-800)" : "var(--slate-500)",
                    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    transition: "all 0.15s",
                    display: "flex", alignItems: "center", gap: "0.375rem",
                  }}
                >
                  {label}
                  <span style={{
                    fontSize: "0.62rem", fontWeight: 700, minWidth: "1.3rem",
                    textAlign: "center", padding: "0.1rem 0.35rem", borderRadius: "999px",
                    background: active ? "var(--green-100)" : "var(--slate-200)",
                    color: active ? "var(--green-700)" : "var(--slate-400)",
                    transition: "all 0.15s",
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            onClick={fetchUsers}
            title="Refresh"
            style={{
              width: 36, height: 36, borderRadius: "var(--radius-sm)",
              background: "transparent", border: "1px solid var(--slate-200)",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--slate-500)", transition: "all 0.15s", flexShrink: 0,
            }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "var(--slate-50)"; el.style.color = "var(--slate-800)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "transparent"; el.style.color = "var(--slate-500)"; }}
          >
            <i className="pi pi-refresh" style={{ fontSize: "0.82rem" }} />
          </button>
        </div>

        {/* DataTable */}
        <DataTable
          value={filteredUsers}
          loading={loading}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25, 50]}
          globalFilter={globalFilter}
          stripedRows
          tableStyle={{ minWidth: "560px" }}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          pt={{
            wrapper:   { style: { borderRadius: "0" } },
            paginator: { root: { style: { borderTop: "1px solid var(--slate-100)", background: "var(--slate-50)", padding: "0.625rem 1.5rem" } } },
          }}
          emptyMessage={
            <div style={{ textAlign: "center", padding: "3.5rem 0" }}>
              <div style={{
                width: 60, height: 60, borderRadius: "50%", margin: "0 auto 1rem",
                background: "var(--green-50)", border: "2px dashed var(--green-200)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <i className="pi pi-users" style={{ fontSize: "1.4rem", color: "var(--green-400)" }} />
              </div>
              <p style={{ fontWeight: 700, margin: "0 0 0.3rem", color: "var(--slate-600)", fontSize: "0.9rem" }}>No users found</p>
              <p style={{ fontSize: "0.78rem", color: "var(--slate-400)", margin: 0 }}>
                {globalFilter ? "Try adjusting your search terms" : "Click «Add User» to get started"}
              </p>
            </div>
          }
        >
          <Column header="User"    body={nameTemplate}    sortField="first_name" sortable style={{ minWidth: "220px" }} />
          <Column field="phone"    header="Phone"         style={{ fontSize: "0.85rem", color: "var(--slate-400)" }} className="hidden md:table-cell" />
          <Column header="Role"    body={roleTemplate}    sortField="role"       sortable style={{ width: "145px" }} />
          <Column header="Joined"  body={dateTemplate}    sortField="created_at" sortable style={{ width: "140px" }} className="hidden md:table-cell" />
          <Column header="Actions" body={actionsTemplate} align="right"          style={{ width: "88px" }} />
        </DataTable>
      </div>

      {/* ═══════════════════════════════════
          DELETE CONFIRMATION DIALOG
      ═══════════════════════════════════ */}
      <Dialog
        visible={!!deleteTarget}
        onHide={() => { if (!deleting) setDeleteTarget(null); }}
        style={{ width: "420px", maxWidth: "95vw" }}
        pt={{
          root:    { style: { borderRadius: "16px", overflow: "hidden" } },
          content: { style: { padding: 0 } },
          header:  { style: { display: "none" } },
          footer:  { style: { display: "none" } },
        }}
        modal draggable={false}
      >
        <div style={{ padding: "2.5rem 2rem 2rem", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ position: "relative", width: 72, height: 72, marginBottom: "1.5rem" }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "rgba(239,68,68,0.1)", border: "1.5px solid rgba(239,68,68,0.2)" }} />
            <div style={{ position: "absolute", inset: 8, borderRadius: "50%", background: "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <i className="pi pi-trash" style={{ fontSize: "1.5rem", color: "#ef4444" }} />
            </div>
          </div>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 800, color: "var(--slate-900)", margin: "0 0 0.5rem", letterSpacing: "-0.025em", lineHeight: 1.3 }}>
            Delete this user?
          </h3>
          <p style={{ fontSize: "0.83rem", color: "var(--slate-500)", margin: "0 0 1.125rem", lineHeight: 1.6, maxWidth: 300 }}>
            This will permanently delete
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", background: "var(--slate-50)", border: "1px solid var(--slate-200)", borderRadius: "var(--radius-md)", padding: "0.625rem 1rem", marginBottom: "1rem", width: "100%", maxWidth: 320 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "0.78rem", fontWeight: 800, color: "#ef4444" }}>
              {getInitials(deleteTarget?.first_name || "", deleteTarget?.last_name || "") || "?"}
            </div>
            <div style={{ textAlign: "left", minWidth: 0 }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--slate-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {`${deleteTarget?.first_name ?? ""} ${deleteTarget?.last_name ?? ""}`.trim() || "Unknown"}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--slate-400)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {deleteTarget?.email || ""}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: "var(--radius-md)", padding: "0.75rem 0.875rem", marginBottom: "2rem", width: "100%", maxWidth: 320, textAlign: "left" }}>
            <i className="pi pi-exclamation-triangle" style={{ fontSize: "0.78rem", color: "#ef4444", marginTop: "0.1rem", flexShrink: 0 }} />
            <p style={{ fontSize: "0.78rem", color: "var(--slate-500)", margin: 0, lineHeight: 1.55 }}>
              This account and all its data will be removed. <strong style={{ color: "var(--slate-700)" }}>This cannot be undone.</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", width: "100%", maxWidth: 320 }}>
            <button
              onClick={() => setDeleteTarget(null)} disabled={deleting}
              style={{ flex: 1, padding: "0.75rem", borderRadius: "var(--radius-md)", border: "1.5px solid var(--slate-200)", background: "white", cursor: deleting ? "not-allowed" : "pointer", fontSize: "0.875rem", fontWeight: 600, color: "var(--slate-700)", transition: "all 0.15s", opacity: deleting ? 0.5 : 1 }}
              onMouseEnter={e => { if (!deleting) { const el = e.currentTarget as HTMLElement; el.style.background = "var(--slate-50)"; el.style.borderColor = "var(--slate-300)"; }}}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "white"; el.style.borderColor = "var(--slate-200)"; }}
            >Cancel</button>
            <button
              onClick={confirmDelete} disabled={deleting}
              style={{ flex: 1, padding: "0.75rem", borderRadius: "var(--radius-md)", border: "none", background: deleting ? "#fca5a5" : "#dc2626", cursor: deleting ? "not-allowed" : "pointer", fontSize: "0.875rem", fontWeight: 700, color: "white", transition: "background 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
              onMouseEnter={e => { if (!deleting) (e.currentTarget as HTMLElement).style.background = "#b91c1c"; }}
              onMouseLeave={e => { if (!deleting) (e.currentTarget as HTMLElement).style.background = "#dc2626"; }}
            >
              {deleting
                ? <><i className="pi pi-spin pi-spinner" style={{ fontSize: "0.85rem" }} /> Deleting…</>
                : <><i className="pi pi-trash" style={{ fontSize: "0.85rem" }} /> Delete permanently</>}
            </button>
          </div>
        </div>
      </Dialog>

      {/* ═══════════════════════════════════
          DIALOG
      ═══════════════════════════════════ */}
      <Dialog
        header={
          <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", padding: "0.25rem 0" }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: isEditing ? "rgba(251,191,36,0.1)" : "var(--green-50)", border: `1.5px solid ${isEditing ? "rgba(251,191,36,0.28)" : "var(--green-200)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <i className={`pi ${isEditing ? "pi-pencil" : "pi-user-plus"}`} style={{ fontSize: "1rem", color: isEditing ? "#f59e0b" : "var(--green-600)" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "1rem", fontWeight: 800, color: "var(--slate-800)", lineHeight: 1.2 }}>
                {isEditing ? "Edit User" : "Add New User"}
              </p>
              <p style={{ margin: 0, fontSize: "0.72rem", color: "var(--slate-400)", fontWeight: 500 }}>
                {isEditing ? "Update user profile and settings" : "Fill in the details to create a new account"}
              </p>
            </div>
          </div>
        }
        visible={dialogOpen}
        onHide={() => setDialogOpen(false)}
        footer={dialogFooter}
        style={{ width: "720px", maxWidth: "97vw" }}
        pt={{ content: { style: { padding: 0 } } }}
        modal draggable={false}
      >
        <div style={{ padding: "1.5rem 1.75rem 1.75rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", alignItems: "start" }}>

          {/* Left column: personal info + audit trail */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <Field label="First Name" icon="pi-user" required>
                <InputText value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} placeholder="John" style={iStyle} />
              </Field>
              <Field label="Last Name" icon="pi-user" required>
                <InputText value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} placeholder="Doe" style={iStyle} />
              </Field>
            </div>
            <Field label="Email Address" icon="pi-envelope" required>
              <InputText
                type="email"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                placeholder="john@example.com"
                style={{ ...iStyle, borderColor: emailInvalid ? "#ef4444" : undefined }}
              />
              {emailInvalid && (
                <p style={{ fontSize: "0.72rem", margin: "0.4rem 0 0", display: "flex", alignItems: "center", gap: "0.35rem", color: "#ef4444" }}>
                  <i className="pi pi-times-circle" style={{ fontSize: "0.72rem" }} />
                  Please enter a valid email address
                </p>
              )}
            </Field>
            <Field label="Phone Number" icon="pi-phone" hint={phoneInvalid ? undefined : "Optional — e.g. +46 70 123 456"}>
              <InputText
                value={form.phone}
                onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="+46 70 123 456"
                style={{ ...iStyle, borderColor: phoneInvalid ? "#ef4444" : undefined }}
              />
              {phoneInvalid && (
                <p style={{ fontSize: "0.72rem", margin: "0.4rem 0 0", display: "flex", alignItems: "center", gap: "0.35rem", color: "#ef4444" }}>
                  <i className="pi pi-times-circle" style={{ fontSize: "0.72rem" }} />
                  Enter a valid Swedish number
                </p>
              )}
            </Field>

            {/* Audit Trail */}
            {isEditing && (() => {
              const editingUser = users.find(u => getUserId(u) === editingId);
              if (!editingUser?.created_user && !editingUser?.updated_user) return null;
              return (
                <div>
                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.67rem", fontWeight: 800, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.08em", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <i className="pi pi-history" style={{ fontSize: "0.62rem" }} /> Audit Trail
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    {editingUser.created_user && (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", background: "var(--slate-50)", border: "1px solid var(--slate-100)", borderRadius: "var(--radius-md)", padding: "0.5rem 0.75rem" }}>
                        <i className="pi pi-user-plus" style={{ fontSize: "0.6rem", color: "var(--green-600)", flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <p style={{ margin: "0 0 0.1rem", fontSize: "0.62rem", fontWeight: 700, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Created by</p>
                          <p style={{ margin: 0, fontSize: "0.75rem", fontWeight: 600, color: "var(--slate-700)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {editingUser.created_user}
                            {editingUser.created_at && <span style={{ fontWeight: 400, color: "var(--slate-400)", marginLeft: "0.4rem" }}>· {new Date(editingUser.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>}
                          </p>
                        </div>
                      </div>
                    )}
                    {editingUser.updated_user && (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", background: "var(--slate-50)", border: "1px solid var(--slate-100)", borderRadius: "var(--radius-md)", padding: "0.5rem 0.75rem" }}>
                        <i className="pi pi-pencil" style={{ fontSize: "0.6rem", color: "#6366f1", flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <p style={{ margin: "0 0 0.1rem", fontSize: "0.62rem", fontWeight: 700, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Last updated by</p>
                          <p style={{ margin: 0, fontSize: "0.75rem", fontWeight: 600, color: "var(--slate-700)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {editingUser.updated_user}
                            {editingUser.updated_at && <span style={{ fontWeight: 400, color: "var(--slate-400)", marginLeft: "0.4rem" }}>· {new Date(editingUser.updated_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right column: avatar + role + security */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

            {/* Avatar upload */}
            <div>
              <label style={LABEL}>Profile Photo</label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onMouseEnter={() => setPicHover(true)}
                  onMouseLeave={() => setPicHover(false)}
                  style={{
                    position: "relative", flexShrink: 0, width: 56, height: 56, borderRadius: "50%",
                    background: form.picture ? "transparent" : "var(--green-50)",
                    border: "2px solid var(--green-200)",
                    cursor: "pointer", overflow: "hidden",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "transform 0.2s",
                    transform: picHover ? "scale(1.06)" : "scale(1)",
                  }}
                >
                  {form.picture ? (
                    <img src={form.picture} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : getInitials(form.first_name, form.last_name) ? (
                    <span style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--green-600)", lineHeight: 1 }}>
                      {getInitials(form.first_name, form.last_name)}
                    </span>
                  ) : (
                    <i className="pi pi-user" style={{ fontSize: "1.25rem", color: "var(--slate-300)" }} />
                  )}
                  {picHover && (
                    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}>
                      <i className="pi pi-camera" style={{ fontSize: "1rem", color: "white" }} />
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "var(--green-50)", color: "var(--green-700)", border: "1.5px solid var(--green-200)", borderRadius: "var(--radius-md)", padding: "0.4rem 0.875rem", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>
                    <i className="pi pi-camera" style={{ fontSize: "0.7rem" }} /> {form.picture ? "Change" : "Upload"}
                  </button>
                  {form.picture && (
                    <button type="button" onClick={() => setForm(p => ({ ...p, picture: "" }))} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "rgba(239,68,68,0.06)", color: "#dc2626", border: "1.5px solid rgba(239,68,68,0.2)", borderRadius: "var(--radius-md)", padding: "0.4rem 0.875rem", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>
                      <i className="pi pi-times" style={{ fontSize: "0.65rem" }} /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Role */}
            <div>
              <label style={LABEL}>Role</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem" }}>
                {[
                  { value: "user",       label: "User",       icon: "pi-user", desc: "Standard access" },
                  { value: "Superadmin", label: "Superadmin", icon: "pi-star", desc: "Full admin access" },
                ].map(({ value, label, icon, desc }) => {
                  const active = form.role === value;
                  return (
                    <div
                      key={value}
                      onClick={() => setForm(p => ({ ...p, role: value }))}
                      style={{
                        padding: "0.875rem 0.75rem", borderRadius: "var(--radius-lg)", cursor: "pointer",
                        border: `2px solid ${active ? "var(--green-400)" : "var(--slate-200)"}`,
                        background: active ? "var(--green-50)" : "white",
                        transition: "all 0.18s",
                        boxShadow: active ? "0 0 0 3px rgba(108,186,20,0.1)" : "none",
                      }}
                      onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--green-200)"; (e.currentTarget as HTMLElement).style.background = "var(--slate-50)"; }}}
                      onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--slate-200)"; (e.currentTarget as HTMLElement).style.background = "white"; }}}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: active ? "var(--green-100)" : "var(--slate-100)", border: `2px solid ${active ? "var(--green-300)" : "var(--slate-200)"}`, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s" }}>
                          <i className={`pi ${icon}`} style={{ fontSize: "0.82rem", color: active ? "var(--green-700)" : "var(--slate-400)" }} />
                        </div>
                        <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${active ? "var(--green-500)" : "var(--slate-300)"}`, background: active ? "var(--green-500)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s" }}>
                          {active && <i className="pi pi-check" style={{ fontSize: "0.5rem", color: "white" }} />}
                        </div>
                      </div>
                      <div style={{ fontSize: "0.78rem", fontWeight: 700, color: active ? "var(--green-800)" : "var(--slate-700)", marginBottom: "0.15rem" }}>{label}</div>
                      <div style={{ fontSize: "0.65rem", color: active ? "var(--green-500)" : "var(--slate-400)", lineHeight: 1.4 }}>{desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Security */}
            <div>
              <label style={LABEL}>{isEditing ? "Change Password" : "Security"}</label>
              {isEditing && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.625rem", background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.18)", borderRadius: "var(--radius-md)", padding: "0.625rem 0.75rem", marginBottom: "0.875rem" }}>
                  <i className="pi pi-lock" style={{ fontSize: "0.75rem", color: "#6366f1", flexShrink: 0, marginTop: "0.1rem" }} />
                  <p style={{ margin: 0, fontSize: "0.7rem", color: "var(--slate-500)", lineHeight: 1.5 }}>
                    Leave both fields blank to keep current password.
                  </p>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                <div>
                  <label style={LABEL}>Password {!isEditing && <span style={{ color: "#ef4444" }}>*</span>}</label>
                  <div style={{ position: "relative" }}>
                    <i className="pi pi-key" style={{ position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)", color: "var(--slate-400)", fontSize: "0.82rem", zIndex: 1, pointerEvents: "none" }} />
                    <InputText
                      type={showPass ? "text" : "password"}
                      value={form.password}
                      onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                      placeholder={isEditing ? "Leave blank to keep" : "Minimum 6 characters"}
                      style={iStylePR}
                    />
                    <EyeBtn show={showPass} toggle={() => setShowPass(v => !v)} />
                  </div>
                  {form.password && (
                    <div style={{ marginTop: "0.5rem" }}>
                      <div style={{ display: "flex", gap: "3px", marginBottom: "0.2rem" }}>
                        {[1, 2, 3].map(n => (
                          <div key={n} style={{ flex: 1, height: 3, borderRadius: 4, background: n <= pwLevel ? pwColor : "var(--slate-100)", transition: "background 0.3s" }} />
                        ))}
                      </div>
                      <span style={{ fontSize: "0.65rem", fontWeight: 700, color: pwColor }}>{pwLabel} password</span>
                    </div>
                  )}
                </div>
                <div>
                  <label style={LABEL}>Confirm Password {!isEditing && <span style={{ color: "#ef4444" }}>*</span>}</label>
                  <div style={{ position: "relative" }}>
                    <i className="pi pi-lock" style={{ position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)", color: "var(--slate-400)", fontSize: "0.82rem", zIndex: 1, pointerEvents: "none" }} />
                    <InputText
                      type={showConfirm ? "text" : "password"}
                      value={form.confirm_password}
                      onChange={e => setForm(p => ({ ...p, confirm_password: e.target.value }))}
                      placeholder="Repeat password"
                      style={{ ...iStylePR, borderColor: pwNoMatch ? "#ef4444" : pwMatch ? "var(--green-500)" : undefined }}
                    />
                    <EyeBtn show={showConfirm} toggle={() => setShowConfirm(v => !v)} />
                  </div>
                  {(pwNoMatch || pwMatch) && (
                    <p style={{ fontSize: "0.72rem", margin: "0.4rem 0 0", display: "flex", alignItems: "center", gap: "0.35rem", color: pwNoMatch ? "#ef4444" : "var(--green-600)" }}>
                      <i className={`pi ${pwNoMatch ? "pi-times-circle" : "pi-check-circle"}`} style={{ fontSize: "0.72rem" }} />
                      {pwNoMatch ? "Passwords do not match" : "Passwords match"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
