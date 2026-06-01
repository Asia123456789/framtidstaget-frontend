"use client";

import "./globals.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { PrimeReactProvider } from "primereact/api";
import { isAuthenticated, clearAuth, getAuth } from "@/lib/auth";
import { getMe } from "@/api/authApi";
import { getUsers } from "@/api/userApi";

const ADMIN_PATHS = ["/dashboard", "/users", "/posts"];
const isAdminPath = (p: string) => ADMIN_PATHS.some(a => p === a || p.startsWith(a + "/"));

const adminNav = [
  { href: "/dashboard", label: "Dashboard", icon: "pi-th-large"  },
  { href: "/users",     label: "Users",     icon: "pi-users",     superadminOnly: true }, // ✅ restricted
  { href: "/posts",     label: "Posts",     icon: "pi-file-edit" },
];

/* ══════════════════════════════════
   ADMIN LAYOUT
══════════════════════════════════ */
function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const [ready,  setReady]        = useState(false);
  const [sidebarOpen, setSidebar] = useState(false);
  const [profile, setProfile]     = useState<{ first_name?: string; last_name?: string } | null>(null);

  const auth = getAuth();
  const role = auth?.role;

  // ✅ Filter nav based on role
  const visibleNav = adminNav.filter(item => {
    if (item.superadminOnly) return role === "Superadmin";
    return true;
  });

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
    } else {
      if (pathname.startsWith("/users") && role !== "Superadmin") {
        router.replace("/dashboard");
      } else {
        const email = getAuth()?.email;
        getMe().then(me => {
          if (me?.first_name || me?.last_name) {
            setProfile(me);
          } else if (email) {
            // /me didn't return name fields — look up from users list
            getUsers().then(users => {
              const found = users.find(u => u.email === email);
              if (found) setProfile(found);
            }).catch(() => {});
          }
        });
        setReady(true);
      }
    }
  }, [router, pathname, role]);

  if (!ready) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", background:"var(--slate-50)" }}>
      <div style={{ textAlign:"center" }}>
        <i className="pi pi-spin pi-spinner" style={{ fontSize:"2rem", color:"var(--green-600)" }} />
        <p style={{ marginTop:"0.75rem", fontSize:"0.875rem", color:"var(--slate-400)", fontWeight:500 }}>Loading…</p>
      </div>
    </div>
  );

  const handleLogout = () => { clearAuth(); router.push("/"); };
  const currentPage  = adminNav.find(n => n.href === pathname);

  return (
    <div>
      <div className={`sidebar-mask ${sidebarOpen ? "visible" : ""}`} onClick={() => setSidebar(false)} />

      {/* ── SIDEBAR ── */}
      <aside className={`layout-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <img src="/Logo_PNG_transparent white.png" alt="Framtidstaget" style={{ width:"100%", height:"100%", objectFit:"contain" }} />
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Main Menu</div>
          {visibleNav.map(({ href, label, icon }) => ( // ✅ visibleNav instead of adminNav
            <Link
              key={href}
              href={href}
              onClick={() => setSidebar(false)}
              className={`sidebar-item ${pathname === href ? "active" : ""}`}
            >
              <i className={`pi ${icon}`} />
              <span style={{ flex: 1 }}>{label}</span>
              {pathname === href && (
                <i className="pi pi-chevron-right" style={{ fontSize:"0.65rem", opacity:0.5 }} />
              )}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">{profile?.first_name?.[0]?.toUpperCase() ?? "A"}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div className="sidebar-user-name">{[profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Administrator"}</div>
              <div className="sidebar-user-role">{role ?? "Admin"}</div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              style={{ background:"none", border:"none", cursor:"pointer", color:"rgba(255,255,255,0.35)", padding:"0.375rem", borderRadius:"6px", display:"flex", transition:"color 0.15s, background 0.15s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.75)"; (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.07)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.35)"; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >
              <i className="pi pi-sign-out" style={{ fontSize:"0.95rem" }} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className="layout-main">
        {/* Topbar */}
        <div className="layout-topbar">
          <button className="topbar-hamburger" onClick={() => setSidebar(v => !v)} aria-label="Toggle menu">
            <i className="pi pi-bars" style={{ fontSize:"1.1rem" }} />
          </button>
          <div>
            <p className="topbar-title">{currentPage?.label ?? "Admin Panel"}</p>
            <p className="topbar-subtitle">Framtidstaget Administration</p>
          </div>
          <div className="topbar-actions">
            <div
              className="topbar-user"
              onClick={handleLogout}
              title="Sign out"
            >
              <div className="topbar-avatar">{profile?.first_name?.[0]?.toUpperCase() ?? "A"}</div>
              <div className="hidden sm:block">
                <div className="topbar-user-name">{[profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Admin"}</div>
                <div className="topbar-user-role">{role ?? "Admin"}</div>
              </div>
              <i className="pi pi-sign-out hidden sm:block" style={{ fontSize:"0.78rem", color:"var(--slate-400)", marginLeft:"0.125rem" }} />
            </div>
          </div>
        </div>

        <div className="page-content">{children}</div>

        <div className="layout-footer">
          <span>© {new Date().getFullYear()} Framtidstaget. All rights reserved.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════
   PUBLIC LAYOUT
══════════════════════════════════ */
function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname   = usePathname();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { href: "#hero",    label: "Home"    },
    { href: "#about",   label: "About"   },
    { href: "#posts",   label: "Posts"   },
    { href: "#contact", label: "Contact" },
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", minHeight:"100vh" }}>

      {/* ── HEADER ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 100,
        background: scrolled ? "rgba(7,13,8,0.97)" : "#070d08",
        backdropFilter: scrolled ? "blur(16px)" : "none",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        boxShadow: scrolled ? "0 2px 20px rgba(0,0,0,0.4)" : "none",
        transition: "all 0.25s",
      }}>
        <div style={{ maxWidth:"1200px", margin:"0 auto", padding:"0 1.5rem" }}>
          <div style={{ display:"flex", alignItems:"center", height:"84px", gap:"0.5rem" }}>

            <Link href="/" style={{ display:"flex", alignItems:"center", gap:"0.625rem", marginRight:"1.5rem" }}>
              <img src="/Logo_PNG_transparent white.png" alt="Framtidstaget" style={{ width:100, height:"auto", objectFit:"contain", flexShrink:0 }} />
            </Link>

            <nav className="hidden md:flex" style={{ alignItems:"center", gap:"0.125rem" }}>
              {navLinks.map(({ href, label }) => (
                <a key={label} href={href} className="pub-nav-link" style={{ color:"rgba(255,255,255,0.75)", fontWeight:600 }}>{label}</a>
              ))}
            </nav>

            <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:"0.625rem" }}>
              <Link
                href="/login"
                style={{ width:38, height:38, borderRadius:"50%", background:"rgba(108,186,20,0.18)", border:"1.5px solid rgba(108,186,20,0.45)", display:"flex", alignItems:"center", justifyContent:"center", color:"#a3e635", transition:"background 0.15s, border-color 0.15s" }}
                title="Admin Login"
              >
                <i className="pi pi-user" style={{ fontSize:"0.95rem" }} />
              </Link>
              <button
                className="md:hidden"
                onClick={() => setMenu(v => !v)}
                style={{ background:"none", border:"none", cursor:"pointer", padding:"0.5rem", color:"rgba(255,255,255,0.75)", borderRadius:"8px" }}
                aria-label="menu"
              >
                <i className={`pi ${menu ? "pi-times" : "pi-bars"}`} style={{ fontSize:"1.2rem" }} />
              </button>
            </div>
          </div>

          {menu && (
            <div className="md:hidden" style={{ paddingBottom:"1rem", borderTop:"1px solid rgba(108,186,20,0.2)" }}>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.25rem", paddingTop:"0.75rem" }}>
                {navLinks.map(({ href, label }) => (
                  <a key={label} href={href} onClick={() => setMenu(false)} className="pub-nav-link" style={{ color:"rgba(255,255,255,0.75)" }}>{label}</a>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      <main style={{ flex:1 }}>{children}</main>

      {pathname !== "/login" && (
        <footer style={{ background:"#070d08", color:"white", borderTop:"1px solid rgba(255,255,255,0.06)" }}>
          {/* accent line */}
          <div style={{ height:3, background:"linear-gradient(90deg,transparent 0%,#6cba14 30%,#a3e635 60%,transparent 100%)" }} />

          {/* main grid */}
          <div style={{ maxWidth:"1200px", margin:"0 auto", padding:"3rem 1.5rem 2.5rem" }}>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"3rem", marginBottom:"2.5rem" }}>

              {/* Brand column */}
              <div>
                <img src="/Logo_PNG_transparent white.png" alt="Framtidstaget" style={{ width:140, height:"auto", display:"block", marginBottom:"1rem" }} />
                <p style={{ color:"var(--slate-400)", fontSize:"0.84rem", lineHeight:1.8, margin:"0 0 1.25rem", maxWidth:280 }}>
                  Supporting children and young people facing challenging situations through international exchanges, integration programs, and dedicated social care in Stockholm.
                </p>
                {/* social icons */}
                <div style={{ display:"flex", gap:"0.625rem" }}>
                  {[
                    { icon:"pi-facebook",  href:"https://www.facebook.com/framtidstaget" },
                    { icon:"pi-instagram", href:"https://www.instagram.com/framtidstagetstockholm" },
                    { icon:"pi-linkedin",  href:"https://www.linkedin.com/company/f%C3%B6reningen-framtidst%C3%A5get/posts/?feedView=all" },
                    { icon:"pi-youtube",   href:"https://www.youtube.com/@futuretrainstockholm" },
                  ].map(({ icon, href }) => (
                    <a key={icon} href={href} target="_blank" rel="noopener noreferrer"
                      style={{ width:36, height:36, borderRadius:"var(--radius-sm)", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.09)", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--slate-400)", transition:"all 0.2s", textDecoration:"none" }}
                      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background="rgba(108,186,20,0.15)"; el.style.borderColor="rgba(108,186,20,0.4)"; el.style.color="#a3e635"; }}
                      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background="rgba(255,255,255,0.05)"; el.style.borderColor="rgba(255,255,255,0.09)"; el.style.color="var(--slate-400)"; }}
                    >
                      <i className={`pi ${icon}`} style={{ fontSize:"0.82rem" }} />
                    </a>
                  ))}
                </div>
              </div>

              {/* Quick links */}
              <div>
                <p style={{ color:"rgba(255,255,255,0.35)", fontWeight:700, fontSize:"0.65rem", textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:"1.25rem", margin:"0 0 1.25rem" }}>Quick Links</p>
                {[["#hero","Home"],["#about","About Us"],["#programs","EU Programs"],["#posts","Latest News"],["#contact","Contact"]].map(([href, label]) => (
                  <a key={label} href={href}
                    style={{ display:"flex", alignItems:"center", gap:"0.5rem", color:"var(--slate-400)", fontSize:"0.84rem", marginBottom:"0.625rem", transition:"color 0.15s", textDecoration:"none" }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color="white"; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color="var(--slate-400)"; }}
                  >
                    <i className="pi pi-chevron-right" style={{ fontSize:"0.58rem", color:"var(--green-600)" }} />
                    {label}
                  </a>
                ))}
              </div>

              {/* Programs */}
              <div>
                <p style={{ color:"rgba(255,255,255,0.35)", fontWeight:700, fontSize:"0.65rem", textTransform:"uppercase", letterSpacing:"0.12em", margin:"0 0 1.25rem" }}>Our Work</p>
                {[["Youth Exchanges","Erasmus+"],["Integration Work","Since 2019"],["Social Care","Core Program"],["European Solidarity Corps","ESC"]].map(([label, tag]) => (
                  <div key={label} style={{ marginBottom:"0.75rem" }}>
                    <span style={{ display:"block", color:"var(--slate-300)", fontSize:"0.83rem", fontWeight:600, lineHeight:1.3 }}>{label}</span>
                    <span style={{ display:"inline-block", marginTop:"0.2rem", fontSize:"0.62rem", fontWeight:700, color:"var(--green-500)", background:"rgba(108,186,20,0.1)", border:"1px solid rgba(108,186,20,0.2)", borderRadius:"999px", padding:"0.1rem 0.5rem", letterSpacing:"0.04em" }}>{tag}</span>
                  </div>
                ))}
              </div>

              {/* Contact */}
              <div>
                <p style={{ color:"rgba(255,255,255,0.35)", fontWeight:700, fontSize:"0.65rem", textTransform:"uppercase", letterSpacing:"0.12em", margin:"0 0 1.25rem" }}>Get in Touch</p>
                {[
                  { icon:"pi-envelope", label:"Email", val:"info@framtidstaget.se" },
                  { icon:"pi-phone",    label:"Phone", val:"+46 123 031 55 07" },
                  { icon:"pi-map-marker", label:"Address", val:"Stockholm, Sweden" },
                  { icon:"pi-clock",    label:"Hours", val:"Mon–Fri, 09:00–17:00" },
                ].map(({ icon, label, val }) => (
                  <div key={label} style={{ display:"flex", gap:"0.75rem", marginBottom:"0.875rem", alignItems:"flex-start" }}>
                    <div style={{ width:30, height:30, borderRadius:"var(--radius-sm)", background:"rgba(108,186,20,0.1)", border:"1px solid rgba(108,186,20,0.18)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:1 }}>
                      <i className={`pi ${icon}`} style={{ fontSize:"0.72rem", color:"var(--green-500)" }} />
                    </div>
                    <div>
                      <span style={{ display:"block", fontSize:"0.65rem", color:"var(--slate-500)", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:"0.1rem" }}>{label}</span>
                      <span style={{ fontSize:"0.82rem", color:"var(--slate-300)" }}>{val}</span>
                    </div>
                  </div>
                ))}
              </div>

            </div>

            {/* bottom bar */}
            <div style={{ borderTop:"1px solid rgba(255,255,255,0.06)", paddingTop:"1.75rem" }}>
              <p style={{ color:"var(--slate-500)", fontSize:"0.78rem", margin:0 }}>
                © {new Date().getFullYear()} Framtidstaget. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

/* ══════════════════════════════════
   ROOT LAYOUT
══════════════════════════════════ */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <PrimeReactProvider>
          {isAdminPath(pathname)
            ? <AdminLayout>{children}</AdminLayout>
            : <PublicLayout>{children}</PublicLayout>
          }
        </PrimeReactProvider>
      </body>
    </html>
  );
}