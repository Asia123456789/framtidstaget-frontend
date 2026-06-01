"use client";

import { useEffect, useRef, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Toast } from "primereact/toast";
import * as postApi from "@/api/postApi";
import type { Post } from "@/api/postApi";
import { getPostId } from "@/api/postApi";

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
interface PostForm {
  title: string;
  description: string;
  status: "enabled" | "disabled";
  imageFiles: File[];
  videoFiles: File[];
  existingImages: string[];
  existingVideos: string[];
}

const blank = (): PostForm => ({
  title: "",
  description: "",
  status: "enabled",
  imageFiles: [],
  videoFiles: [],
  existingImages: [],
  existingVideos: [],
});

/* ─────────────────────────────────────────
   Helpers
───────────────────────────────────────── */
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

function actBtn(hoverBg: string, hoverBorder: string, hoverColor: string) {
  return {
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
  };
}

/* ─────────────────────────────────────────
   Page Component
───────────────────────────────────────── */
export default function PostsPage() {
  const toast = useRef<Toast>(null);

  // ── file input refs (avoids the label→input re-trigger bug) ──
  const imgInputRef = useRef<HTMLInputElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);

  const [posts,        setPosts]       = useState<Post[]>([]);
  const [loading,      setLoading]     = useState(true);
  const [open,         setOpen]        = useState(false);
  const [isEditing,    setIsEditing]   = useState(false);
  const [editId,       setEditId]      = useState<number | null>(null);
  const [form,         setForm]        = useState<PostForm>(blank());
  const [saving,       setSaving]      = useState(false);
  const [togglingId,   setTogglingId]  = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting,     setDeleting]    = useState(false);
  const [dragImg,      setDragImg]     = useState(false);
  const [dragVid,      setDragVid]     = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [mediaFilter,  setMediaFilter]  = useState("all");

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      setLoading(true);
      setPosts(await postApi.getPosts());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.current?.show({ severity: "error", summary: "Failed to load posts", detail: msg, life: 6000 });
    } finally { setLoading(false); }
  };

  const openNew = () => {
    setIsEditing(false);
    setEditId(null);
    setForm(blank());
    setOpen(true);
  };

  const openEdit = (p: Post) => {
    setIsEditing(true);
    setEditId(getPostId(p));
    setForm({
      title: p.title || "",
      description: p.description || "",
      status: p.status ?? "enabled",
      imageFiles: [],
      videoFiles: [],
      existingImages: Array.isArray(p.images) ? p.images.filter(Boolean) : [],
      existingVideos: Array.isArray(p.videos) ? p.videos.filter(Boolean) : [],
    });
    setOpen(true);
  };

  const addImages = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (!valid.length) return;
    setForm(p => ({ ...p, imageFiles: [...p.imageFiles, ...valid] }));
  };

  const addVideos = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files).filter(f => f.type.startsWith("video/"));
    if (!valid.length) return;
    setForm(p => ({ ...p, videoFiles: [...p.videoFiles, ...valid] }));
  };

  const save = async () => {
    if (!form.title.trim()) {
      toast.current?.show({ severity: "warn", summary: "Required", detail: "Title is required.", life: 3000 });
      return;
    }
    try {
      setSaving(true);

      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("description", form.description);
      fd.append("status", form.status);
      // ✅ FIX: created_user / updated_user are now set by the backend
      //    from req.user.sub (UUID from JWT). Sending auth.email caused
      //    "invalid input syntax for type uuid" because the DB column
      //    expects a UUID, not an email string.
      form.existingImages.forEach(url => fd.append("existingImages", url));
      form.existingVideos.forEach(url => fd.append("existingVideos", url));
      form.imageFiles.forEach(f => fd.append("images", f));
      form.videoFiles.forEach(f => fd.append("videos", f));

      if (isEditing && editId) {
        await postApi.updatePostWithMedia(editId, fd);
        toast.current?.show({ severity: "success", summary: "Updated", detail: "Post updated.", life: 3000 });
      } else {
        await postApi.createPost(fd);
        toast.current?.show({ severity: "success", summary: "Created", detail: "Post published.", life: 3000 });
      }

      setOpen(false);
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.current?.show({ severity: "error", summary: "Failed to save post", detail: msg, life: 6000 });
      console.error("save post error:", err);
    } finally { setSaving(false); }
  };

  const toggleStatus = async (post: Post) => {
    const id = getPostId(post);
    const next: "enabled" | "disabled" = post.status === "enabled" ? "disabled" : "enabled";
    try {
      setTogglingId(id);
      const fd = new FormData();
      fd.append("status", next);
      if (post.title)       fd.append("title", post.title);
      if (post.description) fd.append("description", post.description);
      (post.images ?? []).forEach(url => fd.append("existingImages", url));
      (post.videos ?? []).forEach(url => fd.append("existingVideos", url));
      await postApi.updatePostWithMedia(id, fd);
      setPosts(prev => prev.map(p => getPostId(p) === id ? { ...p, status: next } : p));
      toast.current?.show({ severity: "success", summary: "Status updated", detail: `Post is now ${next}.`, life: 3000 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.current?.show({ severity: "error", summary: "Failed to update status", detail: msg, life: 6000 });
    } finally {
      setTogglingId(null);
    }
  };

  const remove = (post: Post) => setDeleteTarget(post);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await postApi.deletePost(getPostId(deleteTarget));
      setPosts(prev => prev.filter(p => getPostId(p) !== getPostId(deleteTarget)));
      toast.current?.show({ severity: "success", summary: "Deleted", detail: "Post removed.", life: 3000 });
      setDeleteTarget(null);
    } catch {
      toast.current?.show({ severity: "error", summary: "Error", detail: "Could not delete.", life: 4000 });
    } finally {
      setDeleting(false);
    }
  };

  /* ── Stats ── */
  const totalCount  = posts.length;
  const withPhotos  = posts.filter(p => (p.images?.length ?? 0) > 0).length;
  const withVideos  = posts.filter(p => (p.videos?.length ?? 0) > 0).length;

  /* ── Media filter ── */
  const filteredPosts =
    mediaFilter === "photos" ? posts.filter(p => (p.images?.length ?? 0) > 0) :
    mediaFilter === "videos" ? posts.filter(p => (p.videos?.length ?? 0) > 0) :
    posts;

  /* ── Column templates ── */
  const postTemplate = (p: Post) => (
    <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
      {p.images?.[0] ? (
        <img src={p.images[0]} alt="" style={{ width: 48, height: 48, borderRadius: "var(--radius-md)", objectFit: "cover", flexShrink: 0, border: "1.5px solid var(--slate-200)" }} />
      ) : (
        <div style={{ width: 48, height: 48, borderRadius: "var(--radius-md)", flexShrink: 0, background: "linear-gradient(135deg, var(--green-50), var(--green-100))", border: "1.5px solid var(--green-100)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <i className="pi pi-file-edit" style={{ fontSize: "1rem", color: "var(--green-400)" }} />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--slate-800)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 240 }}>
          {p.title || "Untitled"}
        </div>
        {p.description && (
          <div style={{ fontSize: "0.72rem", color: "var(--slate-400)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 240 }}>
            {p.description}
          </div>
        )}
      </div>
    </div>
  );

  const mediaTemplate = (p: Post) => (
    <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
      {(p.images?.length ?? 0) > 0 && (
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.25rem 0.625rem", borderRadius: "999px", background: "rgba(108,186,20,0.1)", border: "1px solid rgba(108,186,20,0.2)", fontSize: "0.7rem", fontWeight: 700, color: "var(--green-700)" }}>
          <i className="pi pi-image" style={{ fontSize: "0.6rem" }} /> {p.images!.length}
        </div>
      )}
      {(p.videos?.length ?? 0) > 0 && (
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.25rem 0.625rem", borderRadius: "999px", background: "rgba(14,165,233,0.1)", border: "1px solid rgba(14,165,233,0.2)", fontSize: "0.7rem", fontWeight: 700, color: "#0369a1" }}>
          <i className="pi pi-video" style={{ fontSize: "0.6rem" }} /> {p.videos!.length}
        </div>
      )}
      {(p.images?.length ?? 0) === 0 && (p.videos?.length ?? 0) === 0 && (
        <span style={{ fontSize: "0.72rem", color: "var(--slate-300)" }}>—</span>
      )}
    </div>
  );

  const statusTemplate = (p: Post) => {
    const enabled = (p.status ?? "enabled") === "enabled";
    return (
      <div style={{
        display: "inline-flex", alignItems: "center", gap: "0.3rem",
        padding: "0.25rem 0.625rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700,
        background: enabled ? "rgba(108,186,20,0.1)" : "rgba(239,68,68,0.08)",
        border: `1px solid ${enabled ? "rgba(108,186,20,0.25)" : "rgba(239,68,68,0.2)"}`,
        color: enabled ? "var(--green-700)" : "#ef4444",
      }}>
        <span style={{ width: 5, height: 5, borderRadius: "50%", background: "currentColor", display: "inline-block" }} />
        {enabled ? "Enabled" : "Disabled"}
      </div>
    );
  };

  const dateTemplate = (p: Post) => (
    <span style={{ fontSize: "0.78rem", color: "var(--slate-400)" }}>
      {p.created_at ? new Date(p.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—"}
    </span>
  );

  const actionsTemplate = (p: Post) => {
    const edit   = actBtn("var(--green-50)", "var(--green-200)", "var(--green-700)");
    const del    = actBtn("rgba(239,68,68,0.08)", "rgba(239,68,68,0.2)", "#ef4444");
    const toggle = actBtn(
      p.status === "enabled" ? "rgba(251,191,36,0.1)" : "rgba(108,186,20,0.1)",
      p.status === "enabled" ? "rgba(251,191,36,0.4)" : "rgba(108,186,20,0.3)",
      p.status === "enabled" ? "#d97706" : "var(--green-700)",
    );
    const id = getPostId(p);
    const isToggling = togglingId === id;
    return (
      <div style={{ display: "flex", gap: "0.25rem", justifyContent: "flex-end" }}>
        <button
          style={{ ...toggle.base, opacity: isToggling ? 0.5 : 1 }}
          onMouseEnter={toggle.enter} onMouseLeave={toggle.leave}
          onClick={() => toggleStatus(p)}
          disabled={isToggling}
          title={p.status === "enabled" ? "Disable post" : "Enable post"}
        >
          <i className={`pi ${isToggling ? "pi-spin pi-spinner" : p.status === "enabled" ? "pi-eye-slash" : "pi-eye"}`} style={{ fontSize: "0.78rem" }} />
        </button>
        <button style={edit.base} onMouseEnter={edit.enter} onMouseLeave={edit.leave} onClick={() => openEdit(p)} title="Edit">
          <i className="pi pi-pencil" style={{ fontSize: "0.78rem" }} />
        </button>
        <button style={del.base} onMouseEnter={del.enter} onMouseLeave={del.leave} onClick={() => remove(p)} title="Delete">
          <i className="pi pi-trash" style={{ fontSize: "0.78rem" }} />
        </button>
      </div>
    );
  };

  /* ── Dialog styles ── */
  const zone = (active: boolean): React.CSSProperties => ({
    border: `2px dashed ${active ? "var(--green-500)" : "var(--slate-200)"}`,
    borderRadius: "var(--radius-lg)", padding: "1.25rem 1rem",
    textAlign: "center", cursor: "pointer",
    background: active ? "var(--green-50)" : "var(--slate-50)",
    transition: "border-color 0.2s, background 0.2s",
  });

  const rmBtn: React.CSSProperties = {
    position: "absolute", top: 4, right: 4, width: 22, height: 22,
    borderRadius: "50%", background: "rgba(239,68,68,0.88)", border: "none",
    cursor: "pointer", color: "white", display: "flex", alignItems: "center", justifyContent: "center",
  };

  const totalImgs = form.existingImages.length + form.imageFiles.length;
  const totalVids = form.existingVideos.length + form.videoFiles.length;

  const dialogFooter = (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.25rem 0" }}>
      <span style={{ fontSize: "0.72rem", color: "var(--slate-400)" }}>
        {isEditing ? "Editing existing post" : "Title is required"}
      </span>
      <div style={{ display: "flex", gap: "0.625rem" }}>
        <Button label="Cancel" icon="pi pi-times" outlined severity="secondary" onClick={() => setOpen(false)} style={{ borderRadius: "var(--radius-md)" }} />
        <Button
          label={saving ? "Saving…" : isEditing ? "Update Post" : "Publish Post"}
          icon={saving ? "pi pi-spin pi-spinner" : isEditing ? "pi pi-check" : "pi pi-send"}
          disabled={saving} onClick={save}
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

      {/* ── Page header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.375rem", fontWeight: 800, color: "var(--slate-900)", margin: "0 0 0.25rem", letterSpacing: "-0.02em" }}>
            Post Management
          </h1>
          <p style={{ fontSize: "0.8rem", color: "var(--slate-400)", margin: 0, fontWeight: 500 }}>
            {loading ? "Loading…" : `${totalCount} post${totalCount !== 1 ? "s" : ""} published`}
          </p>
        </div>
        <Button label="New Post" icon="pi pi-plus" onClick={openNew} style={{ borderRadius: "var(--radius-md)", fontWeight: 700, gap: "0.5rem" }} />
      </div>

      {/* ── Stats cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { icon: "pi-bookmark", label: "Total Posts", value: totalCount, iconColor: "#6366f1",          iconBg: "rgba(99,102,241,0.1)",  border: "rgba(99,102,241,0.18)" },
          { icon: "pi-image",    label: "With Photos", value: withPhotos, iconColor: "var(--green-600)", iconBg: "var(--green-50)",        border: "var(--green-200)" },
          { icon: "pi-video",    label: "With Videos", value: withVideos, iconColor: "#0ea5e9",          iconBg: "rgba(14,165,233,0.08)", border: "rgba(14,165,233,0.2)" },
        ].map(({ icon, label, value, iconColor, iconBg, border }) => (
          <div key={label}
            style={{ background: "white", borderRadius: "var(--radius-lg)", border: "1px solid var(--slate-200)", padding: "1.125rem 1.375rem", display: "flex", alignItems: "center", gap: "1rem", boxShadow: "var(--shadow-sm)", transition: "box-shadow 0.2s, transform 0.2s" }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "var(--shadow-md)"; el.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "var(--shadow-sm)"; el.style.transform = "translateY(0)"; }}
          >
            <div style={{ width: 46, height: 46, borderRadius: "var(--radius-md)", flexShrink: 0, background: iconBg, border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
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
          <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 340 }}>
            <i className="pi pi-search" style={{ position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)", color: "var(--slate-400)", fontSize: "0.82rem", zIndex: 1 }} />
            <InputText value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} placeholder="Search title, description…"
              style={{ paddingLeft: "2.5rem", width: "100%", background: "var(--slate-50)", fontSize: "0.85rem" }} />
          </div>
          <div style={{ display: "flex", gap: "0.25rem", background: "var(--slate-100)", borderRadius: "var(--radius-md)", padding: "3px" }}>
            {[
              { key: "all",    label: "All",    count: totalCount },
              { key: "photos", label: "Photos", count: withPhotos },
              { key: "videos", label: "Videos", count: withVideos },
            ].map(({ key, label, count }) => {
              const active = mediaFilter === key;
              return (
                <button key={key} onClick={() => setMediaFilter(key)} style={{ padding: "0.35rem 0.875rem", borderRadius: "var(--radius-sm)", border: "none", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600, background: active ? "white" : "transparent", color: active ? "var(--slate-800)" : "var(--slate-500)", boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none", transition: "all 0.15s", display: "flex", alignItems: "center", gap: "0.375rem" }}>
                  {label}
                  <span style={{ fontSize: "0.62rem", fontWeight: 700, minWidth: "1.3rem", textAlign: "center", padding: "0.1rem 0.35rem", borderRadius: "999px", background: active ? "var(--green-100)" : "var(--slate-200)", color: active ? "var(--green-700)" : "var(--slate-400)", transition: "all 0.15s" }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <button onClick={load} title="Refresh"
            style={{ width: 36, height: 36, borderRadius: "var(--radius-sm)", background: "transparent", border: "1px solid var(--slate-200)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--slate-500)", transition: "all 0.15s", flexShrink: 0 }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "var(--slate-50)"; el.style.color = "var(--slate-800)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "transparent"; el.style.color = "var(--slate-500)"; }}
          >
            <i className="pi pi-refresh" style={{ fontSize: "0.82rem" }} />
          </button>
        </div>

        {/* DataTable */}
        <DataTable value={filteredPosts} loading={loading} paginator rows={10} rowsPerPageOptions={[5, 10, 25, 50]}
          globalFilter={globalFilter} stripedRows tableStyle={{ minWidth: "560px" }}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          pt={{ wrapper: { style: { borderRadius: "0" } }, paginator: { root: { style: { borderTop: "1px solid var(--slate-100)", background: "var(--slate-50)", padding: "0.625rem 1.5rem" } } } }}
          emptyMessage={
            <div style={{ textAlign: "center", padding: "3.5rem 0" }}>
              <div style={{ width: 60, height: 60, borderRadius: "50%", margin: "0 auto 1rem", background: "var(--green-50)", border: "2px dashed var(--green-200)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="pi pi-file-edit" style={{ fontSize: "1.4rem", color: "var(--green-400)" }} />
              </div>
              <p style={{ fontWeight: 700, margin: "0 0 0.3rem", color: "var(--slate-600)", fontSize: "0.9rem" }}>No posts yet</p>
              {globalFilter && <p style={{ fontSize: "0.78rem", color: "var(--slate-400)", margin: 0 }}>Try adjusting your search terms</p>}
            </div>
          }
        >
          <Column header="Post"    body={postTemplate}    sortField="title"      sortable style={{ minWidth: "240px" }} />
          <Column header="Media"   body={mediaTemplate}   style={{ width: "130px" }} />
          <Column header="Status"  body={statusTemplate}  sortField="status"     sortable style={{ width: "120px" }} />
          <Column header="Date"    body={dateTemplate}    sortField="created_at" sortable style={{ width: "140px" }} />
          <Column header="Actions" body={actionsTemplate} align="right"          style={{ width: "116px" }} />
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
          root: { style: { borderRadius: "16px", overflow: "hidden" } },
          content: { style: { padding: 0 } },
          header: { style: { display: "none" } },
          footer: { style: { display: "none" } },
        }}
        modal draggable={false}
      >
        <div style={{ padding: "2.5rem 2rem 2rem", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>

          {/* Icon circle */}
          <div style={{ position: "relative", width: 72, height: 72, marginBottom: "1.5rem" }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "rgba(239,68,68,0.1)", border: "1.5px solid rgba(239,68,68,0.2)" }} />
            <div style={{ position: "absolute", inset: 8, borderRadius: "50%", background: "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <i className="pi pi-trash" style={{ fontSize: "1.5rem", color: "#ef4444" }} />
            </div>
          </div>

          <h3 style={{ fontSize: "1.125rem", fontWeight: 800, color: "var(--slate-900)", margin: "0 0 0.5rem", letterSpacing: "-0.025em", lineHeight: 1.3 }}>
            Delete this post?
          </h3>
          <p style={{ fontSize: "0.83rem", color: "var(--slate-500)", margin: "0 0 1.125rem", lineHeight: 1.6, maxWidth: 300 }}>
            This will permanently delete
          </p>

          {/* Post title chip */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", background: "var(--slate-50)", border: "1px solid var(--slate-200)", borderRadius: "var(--radius-md)", padding: "0.625rem 1rem", marginBottom: "1rem", width: "100%", maxWidth: 320 }}>
            <div style={{ width: 32, height: 32, borderRadius: "var(--radius-sm)", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <i className="pi pi-file-edit" style={{ fontSize: "0.78rem", color: "#ef4444" }} />
            </div>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--slate-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {deleteTarget?.title || "Untitled"}
            </span>
          </div>

          {/* Warning note */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: "var(--radius-md)", padding: "0.75rem 0.875rem", marginBottom: "2rem", width: "100%", maxWidth: 320, textAlign: "left" }}>
            <i className="pi pi-exclamation-triangle" style={{ fontSize: "0.78rem", color: "#ef4444", marginTop: "0.1rem", flexShrink: 0 }} />
            <p style={{ fontSize: "0.78rem", color: "var(--slate-500)", margin: 0, lineHeight: 1.55 }}>
              All associated media will be removed. <strong style={{ color: "var(--slate-700)" }}>This cannot be undone.</strong>
            </p>
          </div>

          {/* Buttons */}
          <div style={{ display: "flex", gap: "0.75rem", width: "100%", maxWidth: 320 }}>
            <button
              onClick={() => setDeleteTarget(null)} disabled={deleting}
              style={{ flex: 1, padding: "0.75rem", borderRadius: "var(--radius-md)", border: "1.5px solid var(--slate-200)", background: "white", cursor: deleting ? "not-allowed" : "pointer", fontSize: "0.875rem", fontWeight: 600, color: "var(--slate-700)", transition: "all 0.15s", opacity: deleting ? 0.5 : 1 }}
              onMouseEnter={e => { if (!deleting) { const el = e.currentTarget as HTMLElement; el.style.background = "var(--slate-50)"; el.style.borderColor = "var(--slate-300)"; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "white"; el.style.borderColor = "var(--slate-200)"; }}
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete} disabled={deleting}
              style={{ flex: 1, padding: "0.75rem", borderRadius: "var(--radius-md)", border: "none", background: deleting ? "#fca5a5" : "#dc2626", cursor: deleting ? "not-allowed" : "pointer", fontSize: "0.875rem", fontWeight: 700, color: "white", transition: "background 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
              onMouseEnter={e => { if (!deleting) (e.currentTarget as HTMLElement).style.background = "#b91c1c"; }}
              onMouseLeave={e => { if (!deleting) (e.currentTarget as HTMLElement).style.background = "#dc2626"; }}
            >
              {deleting
                ? <><i className="pi pi-spin pi-spinner" style={{ fontSize: "0.85rem" }} /> Deleting…</>
                : <><i className="pi pi-trash" style={{ fontSize: "0.85rem" }} /> Delete permanently</>
              }
            </button>
          </div>
        </div>
      </Dialog>

      {/* ═══════════════════════════════════
          CREATE / EDIT DIALOG
      ═══════════════════════════════════ */}
      <Dialog
        header={
          <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", padding: "0.25rem 0" }}>
            <div style={{ width: 40, height: 40, borderRadius: "var(--radius-lg)", background: isEditing ? "rgba(251,191,36,0.1)" : "var(--green-50)", border: `1.5px solid ${isEditing ? "rgba(251,191,36,0.28)" : "var(--green-200)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <i className={`pi ${isEditing ? "pi-pencil" : "pi-file-edit"}`} style={{ fontSize: "1rem", color: isEditing ? "#f59e0b" : "var(--green-600)" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "1rem", fontWeight: 800, color: "var(--slate-800)", lineHeight: 1.2 }}>
                {isEditing ? "Edit Post" : "New Post"}
              </p>
              <p style={{ margin: 0, fontSize: "0.72rem", color: "var(--slate-400)", fontWeight: 500 }}>
                {isEditing ? "Update post details and media" : "Fill in the details to create a new post"}
              </p>
            </div>
          </div>
        }
        visible={open} onHide={() => setOpen(false)}
        footer={dialogFooter}
        style={{ width: "720px", maxWidth: "97vw" }}
        pt={{ content: { style: { padding: 0 } } }}
        modal draggable={false}
      >
        <div style={{ padding: "1.5rem 1.75rem 1.75rem", display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: "1.5rem", alignItems: "start" }}>

          {/* Left column: title + description + status */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
            <div>
              <label style={LABEL}>Title <span style={{ color: "#ef4444" }}>*</span></label>
              <InputText value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                placeholder="Enter post title…" style={{ width: "100%", background: "var(--slate-50)" }} />
            </div>
            <div>
              <label style={LABEL}>Description</label>
              <InputTextarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Write something about this post…" rows={5} autoResize={false}
                style={{ resize: "none", width: "100%", background: "var(--slate-50)" }} />
            </div>
            <div>
              <label style={LABEL}>Status</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {(["enabled", "disabled"] as const).map(opt => {
                  const active = form.status === opt;
                  const isEnabled = opt === "enabled";
                  return (
                    <button
                      key={opt}
                      onClick={() => setForm(p => ({ ...p, status: opt }))}
                      style={{
                        flex: 1, padding: "0.625rem 1rem",
                        borderRadius: "var(--radius-md)",
                        border: `1.5px solid ${active ? (isEnabled ? "var(--green-400)" : "#f87171") : "var(--slate-200)"}`,
                        background: active ? (isEnabled ? "var(--green-50)" : "rgba(239,68,68,0.06)") : "white",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                        fontSize: "0.8rem", fontWeight: 700,
                        color: active ? (isEnabled ? "var(--green-700)" : "#dc2626") : "var(--slate-400)",
                        transition: "all 0.15s",
                      }}
                    >
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: active ? (isEnabled ? "var(--green-500)" : "#ef4444") : "var(--slate-300)", display: "inline-block", transition: "background 0.15s" }} />
                      {opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: photos + videos */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

            {/* Photos */}
            <div>
              <label style={LABEL}>
                Photos
                {totalImgs > 0 && <span style={{ marginLeft: "0.5rem", background: "var(--green-100)", color: "var(--green-700)", borderRadius: 999, padding: "0.1rem 0.55rem", fontSize: "0.68rem" }}>{totalImgs}</span>}
              </label>
              <input
                ref={imgInputRef} type="file" accept="image/*" multiple style={{ display: "none" }}
                onChange={e => { addImages(e.target.files); e.target.value = ""; }}
              />
              <div
                style={{ ...zone(dragImg), padding: "0.75rem 1rem", userSelect: "none" }}
                onClick={() => imgInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragImg(true); }}
                onDragLeave={() => setDragImg(false)}
                onDrop={e => { e.preventDefault(); setDragImg(false); addImages(e.dataTransfer.files); }}
              >
                <i className="pi pi-images" style={{ fontSize: "1.25rem", color: dragImg ? "var(--green-600)" : "var(--slate-300)", display: "block", marginBottom: "0.2rem" }} />
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--slate-500)", fontWeight: 500 }}>
                  Drop or <span style={{ color: "var(--green-600)", fontWeight: 700 }}>browse</span>
                </p>
                <p style={{ margin: "0.1rem 0 0", fontSize: "0.65rem", color: "var(--slate-400)" }}>JPG, PNG, WEBP</p>
              </div>
              {totalImgs > 0 && (
                <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.625rem", overflowX: "auto", paddingBottom: "0.25rem" }}>
                  {form.existingImages.map((url, i) => (
                    <div key={`ex-${i}`} style={{ position: "relative", flexShrink: 0, width: 56, height: 56, borderRadius: "var(--radius-md)", overflow: "hidden", border: "2px solid var(--green-200)" }}>
                      <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button style={rmBtn} onClick={e => { e.stopPropagation(); setForm(p => ({ ...p, existingImages: p.existingImages.filter((_, j) => j !== i) })); }}>
                        <i className="pi pi-times" style={{ fontSize: "0.5rem" }} />
                      </button>
                    </div>
                  ))}
                  {form.imageFiles.map((file, i) => (
                    <div key={`new-${i}`} style={{ position: "relative", flexShrink: 0, width: 56, height: 56, borderRadius: "var(--radius-md)", overflow: "hidden", border: "2px solid var(--slate-200)" }}>
                      <img src={URL.createObjectURL(file)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button style={rmBtn} onClick={e => { e.stopPropagation(); setForm(p => ({ ...p, imageFiles: p.imageFiles.filter((_, j) => j !== i) })); }}>
                        <i className="pi pi-times" style={{ fontSize: "0.5rem" }} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Videos */}
            <div>
              <label style={LABEL}>
                Videos
                {totalVids > 0 && <span style={{ marginLeft: "0.5rem", background: "#dbeafe", color: "#1d4ed8", borderRadius: 999, padding: "0.1rem 0.55rem", fontSize: "0.68rem" }}>{totalVids}</span>}
              </label>
              <input
                ref={vidInputRef} type="file" accept="video/*" multiple style={{ display: "none" }}
                onChange={e => { addVideos(e.target.files); e.target.value = ""; }}
              />
              <div
                style={{ ...zone(dragVid), padding: "0.75rem 1rem", userSelect: "none" }}
                onClick={() => vidInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragVid(true); }}
                onDragLeave={() => setDragVid(false)}
                onDrop={e => { e.preventDefault(); setDragVid(false); addVideos(e.dataTransfer.files); }}
              >
                <i className="pi pi-video" style={{ fontSize: "1.25rem", color: dragVid ? "var(--green-600)" : "var(--slate-300)", display: "block", marginBottom: "0.2rem" }} />
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--slate-500)", fontWeight: 500 }}>
                  Drop or <span style={{ color: "var(--green-600)", fontWeight: 700 }}>browse</span>
                </p>
                <p style={{ margin: "0.1rem 0 0", fontSize: "0.65rem", color: "var(--slate-400)" }}>MP4, MOV, WEBM · max 50 MB</p>
              </div>
              {totalVids > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.625rem" }}>
                  {form.existingVideos.map((url, i) => (
                    <div key={`exv-${i}`} style={{ position: "relative", borderRadius: "var(--radius-md)", overflow: "hidden", border: "2px solid var(--green-200)", background: "#000" }}>
                      <video src={url} style={{ width: "100%", maxHeight: 110, display: "block" }} controls />
                      <div style={{ position: "absolute", top: 4, left: 4, background: "var(--green-600)", color: "white", borderRadius: 3, fontSize: "0.48rem", fontWeight: 700, padding: "1px 4px" }}>saved</div>
                      <button onClick={e => { e.stopPropagation(); setForm(p => ({ ...p, existingVideos: p.existingVideos.filter((_, j) => j !== i) })); }}
                        style={{ position: "absolute", top: 4, right: 4, background: "rgba(239,68,68,0.9)", border: "none", borderRadius: "var(--radius-sm)", color: "white", cursor: "pointer", padding: "2px 6px", fontSize: "0.62rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 3 }}>
                        <i className="pi pi-times" style={{ fontSize: "0.58rem" }} /> Remove
                      </button>
                    </div>
                  ))}
                  {form.videoFiles.map((file, i) => (
                    <div key={`newv-${i}`} style={{ position: "relative", borderRadius: "var(--radius-md)", overflow: "hidden", border: "2px solid var(--slate-200)", background: "#000" }}>
                      <video src={URL.createObjectURL(file)} style={{ width: "100%", maxHeight: 110, display: "block" }} controls />
                      <div style={{ position: "absolute", top: 4, left: 4, background: "var(--slate-600)", color: "white", borderRadius: 3, fontSize: "0.48rem", fontWeight: 700, padding: "1px 4px" }}>
                        {(file.size / 1024 / 1024).toFixed(1)} MB
                      </div>
                      <button onClick={e => { e.stopPropagation(); setForm(p => ({ ...p, videoFiles: p.videoFiles.filter((_, j) => j !== i) })); }}
                        style={{ position: "absolute", top: 4, right: 4, background: "rgba(239,68,68,0.9)", border: "none", borderRadius: "var(--radius-sm)", color: "white", cursor: "pointer", padding: "2px 6px", fontSize: "0.62rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 3 }}>
                        <i className="pi pi-times" style={{ fontSize: "0.58rem" }} /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}