"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "primereact/button";
import { Chart } from "primereact/chart";
import { getUsers, User } from "@/api/userApi";
import { getPosts, Post } from "@/api/postApi";
import { getAuth } from "@/lib/auth";

// ── helpers ────────────────────────────────────────────────────────────────
function timeAgo(dateStr?: string): string {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function startOfMonth(): Date {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d;
}
function startOfWeek(): Date {
  const d = new Date(); d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0); return d;
}

// ── types ──────────────────────────────────────────────────────────────────
type ActivityType = "success" | "info" | "warning";
interface Activity { action: string; user: string; time: string; rawDate: string; type: ActivityType; }

const iconMap = { success: "pi-check", info: "pi-info-circle", warning: "pi-exclamation-triangle" } as const;
const bgMap   = { success: "#e2f5c0",  info: "#dbeafe",         warning: "#fef3c7"                } as const;
const clrMap  = { success: "#5a9e10",  info: "#2563eb",         warning: "#d97706"                } as const;


// ── component ──────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [users,   setUsers]   = useState<User[]>([]);
  const [posts,   setPosts]   = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);

  const auth  = getAuth();
  const email = auth?.email ?? "";

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [u, p] = await Promise.all([getUsers(), getPosts()]);
      setUsers(u);
      setPosts(p);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── derived values ─────────────────────────────────────────────────────
  const currentUser    = users.find(u => u.email === email);
  const greeting       = currentUser?.first_name
    ? `Welcome back, ${currentUser.first_name}!`
    : "Welcome back, Administrator!";

  const totalUsers     = users.length;
  const totalPosts     = posts.length;
  const usersThisMonth = users.filter(u => u.created_at && new Date(u.created_at) >= startOfMonth()).length;
  const postsThisWeek  = posts.filter(p => p.created_at && new Date(p.created_at) >= startOfWeek()).length;
  const enabledPosts   = posts.filter(p => p.status === "enabled").length;
  const disabledPosts  = posts.filter(p => p.status === "disabled").length;
  const enabledPct     = totalPosts > 0 ? Math.round((enabledPosts / totalPosts) * 100) : 0;
  const disabledPct    = totalPosts > 0 ? Math.round((disabledPosts / totalPosts) * 100) : 0;

  const donutData = {
    labels: ["Enabled", "Disabled"],
    datasets: [{
      data: [enabledPosts, disabledPosts],
      backgroundColor: ["#5a9e10", "#ef4444"],
      hoverBackgroundColor: ["#4a8a0a", "#dc2626"],
      borderWidth: 0,
    }],
  };
  const donutOptions = {
    cutout: "72%",
    plugins: { legend: { position: "bottom" as const, labels: { font: { size: 12 }, padding: 16 } } },
  };

  const activity: Activity[] = [
    // ── users ──
    ...users.flatMap(u => {
      const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email || "Unknown";
      const events: Activity[] = [];
      if (u.created_at)
        events.push({ action: "New user registered", user: name, time: timeAgo(u.created_at), rawDate: u.created_at, type: "success" });
      if (u.updated_at && u.updated_at !== u.created_at)
        events.push({ action: "User profile updated", user: name, time: timeAgo(u.updated_at), rawDate: u.updated_at, type: "warning" });
      if (!u.created_at && !u.updated_at)
        events.push({ action: "New user registered", user: name, time: "—", rawDate: "", type: "success" });
      return events;
    }),
    // ── posts ──
    ...posts.flatMap(p => {
      const label = p.title ? `"${p.title}"` : (p.created_user || "Unknown");
      const events: Activity[] = [];
      if (p.created_at)
        events.push({ action: p.status === "enabled" ? "Post published" : "Post created (disabled)", user: label, time: timeAgo(p.created_at), rawDate: p.created_at, type: p.status === "enabled" ? "info" : "warning" });
      if (p.updated_at && p.updated_at !== p.created_at)
        events.push({ action: "Post updated", user: p.updated_user ? `by ${p.updated_user}` : label, time: timeAgo(p.updated_at), rawDate: p.updated_at, type: "warning" });
      if (!p.created_at)
        events.push({ action: p.status === "enabled" ? "Post published" : "Post created (disabled)", user: label, time: "—", rawDate: "", type: p.status === "enabled" ? "info" : "warning" });
      return events;
    }),
  ]
    .sort((a, b) => {
      if (!a.rawDate && !b.rawDate) return 0;
      if (!a.rawDate) return 1;
      if (!b.rawDate) return -1;
      return new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime();
    })
    .slice(0, 10);

  const statCards = [
    {
      label: "Total Users",
      value: loading ? null : totalUsers.toLocaleString(),
      change: usersThisMonth > 0 ? `+${usersThisMonth}` : "0",
      changeText: "this month",
      icon: "pi-users", iconBg: "#e2f5c0", iconColor: "#5a9e10", changeColor: "#5a9e10",
    },
    {
      label: "Total Posts",
      value: loading ? null : totalPosts.toLocaleString(),
      change: postsThisWeek > 0 ? `+${postsThisWeek}` : "0",
      changeText: "new this week",
      icon: "pi-file-edit", iconBg: "#dbeafe", iconColor: "#2563eb", changeColor: "#2563eb",
    },
    {
      label: "Active Posts",
      value: loading ? null : `${enabledPosts}`,
      change: `${enabledPct}%`,
      changeText: "of total posts",
      icon: "pi-eye", iconBg: "#fef3c7", iconColor: "#d97706", changeColor: "#d97706",
    },
    {
      label: "Disabled Posts",
      value: loading ? null : `${disabledPosts}`,
      change: `${disabledPct}%`,
      changeText: "of total posts",
      icon: "pi-ban", iconBg: "#fee2e2", iconColor: "#ef4444", changeColor: "#ef4444",
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">{loading ? "Loading…" : greeting}</p>
        </div>
        <button
          disabled={loading}
          onClick={load}
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            padding: "0.55rem 1.25rem",
            borderRadius: "999px",
            border: "1.5px solid var(--green-300)",
            background: loading ? "var(--green-50)" : "linear-gradient(135deg, var(--green-50) 0%, white 100%)",
            color: "var(--green-700)",
            fontSize: "0.8rem", fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.65 : 1,
            boxShadow: "0 2px 8px rgba(108,186,20,0.12)",
            transition: "all 0.2s",
            letterSpacing: "-0.01em",
          }}
          onMouseEnter={e => { if (!loading) { const el = e.currentTarget as HTMLElement; el.style.background = "linear-gradient(135deg, var(--green-100) 0%, var(--green-50) 100%)"; el.style.borderColor = "var(--green-400)"; el.style.boxShadow = "0 4px 14px rgba(108,186,20,0.22)"; el.style.transform = "translateY(-1px)"; }}}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "linear-gradient(135deg, var(--green-50) 0%, white 100%)"; el.style.borderColor = "var(--green-300)"; el.style.boxShadow = "0 2px 8px rgba(108,186,20,0.12)"; el.style.transform = ""; }}
        >
          <i className={`pi ${loading ? "pi-spin pi-spinner" : "pi-refresh"}`} style={{ fontSize: "0.78rem" }} />
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      {error && (
        <div style={{ padding:"1rem 1.5rem", marginBottom:"1.5rem", background:"#fef2f2", border:"1px solid #fecaca", borderRadius:"10px", color:"#991b1b", fontSize:"0.875rem", display:"flex", alignItems:"center", gap:"0.625rem" }}>
          <i className="pi pi-exclamation-circle" />
          Failed to load data. <button onClick={load} style={{ background:"none", border:"none", color:"#991b1b", fontWeight:600, cursor:"pointer", textDecoration:"underline", padding:0 }}>Try again</button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        {statCards.map(c => (
          <div key={c.label} className="stat-card">
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1rem" }}>
              <span style={{ fontSize:"0.82rem", fontWeight:500, color:"#6b7280" }}>{c.label}</span>
              <div className="stat-icon-box" style={{ background:c.iconBg }}>
                <i className={`pi ${c.icon}`} style={{ fontSize:"1.15rem", color:c.iconColor }} />
              </div>
            </div>
            <div style={{ fontSize:"1.75rem", fontWeight:700, color:"#1e2d3d", lineHeight:1, marginBottom:"0.5rem" }}>
              {c.value === null
                ? <i className="pi pi-spin pi-spinner" style={{ fontSize:"1.2rem", color:"#9ca3af" }} />
                : c.value}
            </div>
            <div style={{ fontSize:"0.78rem" }}>
              <span style={{ color:c.changeColor, fontWeight:600 }}>{c.change} </span>
              <span style={{ color:"#9ca3af" }}>{c.changeText}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recent Activity */}
        <div className="content-card lg:col-span-2">
          <div className="content-card-header">
            <span className="content-card-title">Recent Activity</span>
          </div>
          <div>
            {loading ? (
              <div style={{ padding:"2.5rem", textAlign:"center", color:"#9ca3af" }}>
                <i className="pi pi-spin pi-spinner" style={{ fontSize:"1.5rem" }} />
                <p style={{ marginTop:"0.75rem", fontSize:"0.82rem" }}>Loading activity…</p>
              </div>
            ) : activity.length === 0 ? (
              <div style={{ padding:"2.5rem", textAlign:"center", color:"#9ca3af", fontSize:"0.875rem" }}>
                <i className="pi pi-inbox" style={{ fontSize:"1.75rem", display:"block", marginBottom:"0.5rem" }} />
                No activity yet
              </div>
            ) : activity.map((item, i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:"1rem", padding:"0.875rem 1.5rem", borderBottom: i < activity.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                <div style={{ width:34, height:34, borderRadius:"50%", background:bgMap[item.type], display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <i className={`pi ${iconMap[item.type]}`} style={{ fontSize:"0.8rem", color:clrMap[item.type] }} />
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:"0.85rem", fontWeight:600, color:"#1e2d3d", margin:"0 0 0.1rem" }}>{item.action}</p>
                  <p style={{ fontSize:"0.75rem", color:"#9ca3af", margin:0 }}>by {item.user}</p>
                </div>
                <span style={{ fontSize:"0.72rem", color:"#9ca3af", flexShrink:0 }}>{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">

          {/* Posts chart */}
          <div className="content-card">
            <div className="content-card-header">
              <span className="content-card-title">Posts Status</span>
            </div>
            <div style={{ padding:"1.25rem 1.5rem" }}>
              {loading ? (
                <div style={{ textAlign:"center", padding:"2rem", color:"#9ca3af" }}>
                  <i className="pi pi-spin pi-spinner" style={{ fontSize:"1.5rem" }} />
                </div>
              ) : totalPosts === 0 ? (
                <div style={{ textAlign:"center", padding:"2rem", color:"#9ca3af", fontSize:"0.85rem" }}>No posts yet</div>
              ) : (
                <>
                  <div style={{ position:"relative", display:"flex", justifyContent:"center" }}>
                    <Chart type="doughnut" data={donutData} options={donutOptions} style={{ maxWidth:"200px" }} />
                    <div style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-60%)", textAlign:"center", pointerEvents:"none" }}>
                      <div style={{ fontSize:"1.5rem", fontWeight:700, color:"#1e2d3d", lineHeight:1 }}>{totalPosts}</div>
                      <div style={{ fontSize:"0.7rem", color:"#9ca3af", marginTop:"2px" }}>total</div>
                    </div>
                  </div>
                  <div style={{ display:"flex", justifyContent:"center", gap:"1.5rem", marginTop:"0.75rem" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"0.4rem", fontSize:"0.78rem", color:"#374151" }}>
                      <span style={{ width:10, height:10, borderRadius:"50%", background:"#5a9e10", display:"inline-block" }} />
                      Enabled ({enabledPosts})
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:"0.4rem", fontSize:"0.78rem", color:"#374151" }}>
                      <span style={{ width:10, height:10, borderRadius:"50%", background:"#ef4444", display:"inline-block" }} />
                      Disabled ({disabledPosts})
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="content-card">
            <div className="content-card-header">
              <span className="content-card-title">Quick Actions</span>
            </div>
            <div style={{ padding:"1.25rem 1.5rem", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.75rem" }}>
              {[
                { icon:"pi-user-plus",   label:"Add User",  bg:"#e2f5c0", color:"#284a06", href:"/users", count: null      },
                { icon:"pi-plus-circle", label:"New Post",  bg:"#dbeafe", color:"#1e40af", href:"/posts", count: null      },
                { icon:"pi-users",       label:"New Users",        bg:"#ffedd5", color:"#c2410c", href:"/users", count: usersThisMonth, countLabel:"this month" },
                { icon:"pi-file-edit",   label:"Posts this week",  bg:"#ede9fe", color:"#6d28d9", href:"/posts", count: postsThisWeek,  countLabel:"this week"  },
              ].map(({ icon, label, bg, color, href, count, countLabel }) => (
                <a key={label} href={href} style={{ textDecoration:"none" }}>
                  <button style={{ width:"100%", background:bg, color, border:"none", borderRadius:"10px", padding:"0.875rem 0.5rem", cursor:"pointer", fontSize:"0.78rem", fontWeight:600, display:"flex", flexDirection:"column", alignItems:"center", gap:"0.3rem", transition:"opacity 0.15s" }}
                    onMouseEnter={e => (e.currentTarget.style.opacity = "0.75")}
                    onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                  >
                    <i className={`pi ${icon}`} style={{ fontSize:"1.1rem" }} />
                    {count !== null ? (
                      <>
                        <span style={{ fontSize:"1.2rem", fontWeight:800, lineHeight:1 }}>
                          {loading ? "—" : count}
                        </span>
                        <span style={{ fontSize:"0.7rem", opacity:0.75 }}>{countLabel}</span>
                      </>
                    ) : label}
                  </button>
                </a>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
