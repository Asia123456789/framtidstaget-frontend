"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Tag } from "primereact/tag";
import { Toast } from "primereact/toast";
import { getPosts, getPostId } from "@/api/postApi";
import type { Post } from "@/api/postApi";

/* ── scroll-reveal hook ── */
function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ── animated counter hook ── */
function useCounter(target: number, active: boolean, duration = 1800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(eased * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [active, target, duration]);
  return value;
}

const HERO_SLIDES = [
  {
    badge: "",
    lines: ["Empowering Youth,", "Building Futures"],
    desc: "Framtidståget supports children and young people facing challenging situations through international exchanges, integration programs, and dedicated social care in Stockholm.",
    cta: "Discover Our Work",
    ctaHref: "#about",
    trusts: [
      { icon: "pi-star-fill", text: "Erasmus+ since 2011" },
      { icon: "pi-send",      text: "European Solidarity Corps" },
      { icon: "pi-shield",    text: "Non-profit · Registered NGO" },
      { icon: "pi-heart",     text: "20 dedicated employees" },
    ],
  },
  {
    badge: "",
    lines: ["International", "Youth Exchanges"],
    desc: "Opening doors to the world for young people with fewer opportunities through EU-funded exchanges, training courses, and partnership projects across Europe.",
    cta: "Our Programs",
    ctaHref: "#programs",
    trusts: [
      { icon: "pi-globe",  text: "Active since 2011" },
      { icon: "pi-users",  text: "Youth exchanges across Europe" },
      { icon: "pi-book",   text: "Training courses & seminars" },
      { icon: "pi-star",   text: "EU-funded projects" },
    ],
  },
  {
    badge: "",
    lines: ["Support When", "It Matters Most"],
    desc: "Providing psychological support, therapy, and foster family placement for vulnerable children and young people facing violence, family difficulties, or social hardship.",
    cta: "Contact Us",
    ctaHref: "#contact",
    trusts: [
      { icon: "pi-heart",  text: "Psychological support" },
      { icon: "pi-users",  text: "Foster family placement" },
      { icon: "pi-shield", text: "Child protection" },
      { icon: "pi-star",   text: "Family guidance" },
    ],
  },
];

const WORK_AREAS = [
  {
    icon: "pi-globe",
    title: "Youth Work",
    tag: "Erasmus+",
    desc: "Providing international experiences for young people with fewer opportunities through EU-funded exchanges, training courses, and partnership projects.",
    points: ["Youth exchanges in Sweden & abroad", "Training courses & seminars", "Active Erasmus+ partner since 2011"],
  },
  {
    icon: "pi-heart",
    title: "Integration Work",
    tag: "Since 2019",
    desc: "Helping asylum seekers and newcomers integrate into Swedish society through practical skills, sport, and community-building activities.",
    points: ["Mobile repair & cooking courses", "Sport & acro-parkour training", "Family integration activities"],
  },
  {
    icon: "pi-users",
    title: "Social Work",
    tag: "Core Program",
    desc: "Supporting vulnerable children and young people facing violence, family difficulties, or social hardship through therapy and foster placement.",
    points: ["Psychological support & therapy", "Family conflict guidance", "Foster family placement"],
  },
];

export default function HomePage() {
  const toast    = useRef<Toast>(null);
  const [mounted, setMounted]       = useState(false);
  const [posts,   setPosts]         = useState<Post[]>([]);
  const [loading, setLoading]       = useState(true);
  const [form,    setForm]          = useState({ name: "", email: "", message: "" });
  const [sending, setSending]       = useState(false);
  const [selected, setSelected]     = useState<Post | null>(null);
  const [cardImgIdx, setCardImgIdx] = useState<Record<number, number>>({});
  const [modalMediaIdx, setModalMediaIdx] = useState(0);
  const [heroSlide, setHeroSlide]   = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroDir, setHeroDir]       = useState<1 | -1>(1);
  const [prevHero, setPrevHero]     = useState<number | null>(null);

  const statsR    = useReveal();
  const aboutR    = useReveal();
  const workR     = useReveal();
  const programsR = useReveal();
  const postsR    = useReveal();
  const ctaR      = useReveal();
  const contactR  = useReveal();

  const cYears = useCounter(27,  statsR.visible);
  const cStaff = useCounter(20,  statsR.visible);
  const cYouth = useCounter(170, statsR.visible);
  const cESC   = useCounter(12,  statsR.visible);

  useEffect(() => {
    setMounted(true);
    getPosts()
      .then(all => setPosts(all.filter(p => p.status === "enabled")))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (heroPaused) return;
    const id = setInterval(() => {
      setHeroDir(1);
      setPrevHero(heroSlide);
      setHeroSlide(s => (s + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(id);
  }, [heroPaused, heroSlide]);

  const handleContact = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.current?.show({ severity: "warn", summary: "Required", detail: "Please fill in all fields.", life: 3000 });
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast.current?.show({ severity: "success", summary: "Sent!", detail: "We'll get back to you shortly.", life: 4000 });
      setForm({ name: "", email: "", message: "" });
    } catch {
      toast.current?.show({ severity: "error", summary: "Error", detail: "Failed to send. Please try again.", life: 4000 });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Toast ref={toast} />

      {/* ════════════════════════════
          HERO — SLIDES
      ════════════════════════════ */}
      <section
        id="hero"
        style={{ height: "100vh", minHeight: 600, position: "relative", overflow: "hidden" }}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        {/* shared background */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(150deg, #071009 0%, #0f2d10 40%, #1a4010 75%, #142a0c 100%)",
        }} />
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: "linear-gradient(rgba(255,255,255,0.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.018) 1px,transparent 1px)",
          backgroundSize: "72px 72px",
        }} />

        {/* ambient orbs */}
        <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", top: -250, right: -180, background: "radial-gradient(circle, rgba(108,186,20,0.12) 0%, transparent 68%)", animation: "ft-float 9s ease-in-out infinite", pointerEvents: "none" }} />
        <div style={{ position: "absolute", width: 480, height: 480, borderRadius: "50%", bottom: -120, left: -120, background: "radial-gradient(circle, rgba(40,120,10,0.18) 0%, transparent 68%)", animation: "ft-float 12s ease-in-out infinite reverse", pointerEvents: "none" }} />
        <div style={{ position: "absolute", width: 280, height: 280, borderRadius: "50%", top: "38%", left: "12%", background: "radial-gradient(circle, rgba(163,230,53,0.06) 0%, transparent 68%)", animation: "ft-float-x 15s ease-in-out infinite", pointerEvents: "none" }} />
        <div style={{ position: "absolute", width: 180, height: 180, borderRadius: "50%", top: "20%", right: "18%", background: "radial-gradient(circle, rgba(163,230,53,0.07) 0%, transparent 68%)", animation: "ft-float 7s ease-in-out infinite", animationDelay: "3s", pointerEvents: "none" }} />

        {/* slides */}
        {HERO_SLIDES.map((slide, i) => {
          const active  = i === heroSlide;
          const exiting = i === prevHero;

          /* direction-aware X position:
             active  → 0%
             exiting → exits in the direction it came from (-dir * 100%)
             others  → wait on the incoming side (dir * 100%)           */
          const xPct = active ? 0 : exiting ? -heroDir * 100 : heroDir * 100;

          const contentStyle = (delay: string): React.CSSProperties => ({
            opacity: mounted && active ? 1 : 0,
            transform: mounted && active ? "translateY(0)" : "translateY(22px)",
            transition: active
              ? `opacity 0.65s ease ${delay}, transform 0.65s ease ${delay}`
              : "opacity 0.2s ease, transform 0.2s ease",
          });
          return (
            <div
              key={i}
              style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: "7rem 1.5rem 8rem",
                transform: `translateX(${xPct}%) scale(${active ? 1 : 0.93})`,
                opacity: active ? 1 : exiting ? 0 : 0,
                filter: exiting ? "blur(6px)" : "blur(0px)",
                transition: (active || exiting)
                  ? "transform 0.95s cubic-bezier(0.76, 0, 0.24, 1), opacity 0.65s ease, filter 0.65s ease"
                  : "none",
                willChange: "transform, opacity",
              }}
            >
              <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "center", position: "relative", zIndex: 1 }}>

                {/* badge */}
                {slide.badge && (
                  <div style={{
                    ...contentStyle("0.1s"),
                    display: "inline-flex", alignItems: "center", gap: "0.6rem",
                    background: "rgba(108,186,20,0.1)", color: "#a3e635",
                    border: "1px solid rgba(108,186,20,0.22)",
                    fontSize: "0.73rem", fontWeight: 600,
                    padding: "0.4rem 1.1rem", borderRadius: "999px", marginBottom: "2rem",
                    backdropFilter: "blur(6px)",
                  }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#a3e635", animation: "ft-pulse-dot 2s ease-in-out infinite", display: "inline-block" }} />
                    {slide.badge}
                  </div>
                )}

                {/* headline */}
                <h1 style={{
                  ...contentStyle("0.22s"),
                  color: "white",
                  fontSize: "clamp(2.6rem, 6.5vw, 5rem)",
                  fontWeight: 900, lineHeight: 1.04,
                  letterSpacing: "-0.04em", marginBottom: "1.5rem",
                }}>
                  {slide.lines[0]}<br />
                  <span style={{
                    background: "linear-gradient(90deg, #a3e635 0%, #6cba14 40%, #c5eb81 80%)",
                    backgroundSize: "200% auto",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    animation: "ft-shimmer 4s linear infinite",
                  }}>
                    {slide.lines[1]}
                  </span>
                </h1>

                {/* description */}
                <p style={{
                  ...contentStyle("0.36s"),
                  color: "rgba(255,255,255,0.58)",
                  fontSize: "clamp(0.98rem, 2vw, 1.18rem)",
                  lineHeight: 1.82,
                  maxWidth: 580, margin: "0 auto 2.75rem",
                }}>
                  {slide.desc}
                </p>

                {/* CTAs */}
                <div style={{
                  ...contentStyle("0.48s"),
                  display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "center",
                }}>
                  <a href={slide.ctaHref} style={{ textDecoration: "none" }}>
                    <button style={{
                      display: "inline-flex", alignItems: "center", gap: "0.6rem",
                      background: "linear-gradient(135deg, #6cba14, #3d6e0b)",
                      border: "none", color: "white", fontWeight: 700,
                      padding: "0.95rem 2.4rem", borderRadius: "var(--radius-md)",
                      fontSize: "0.95rem", cursor: "pointer",
                      boxShadow: "0 8px 28px rgba(108,186,20,0.38)",
                      transition: "transform 0.2s, box-shadow 0.2s", fontFamily: "inherit",
                    }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)"; (e.currentTarget as HTMLElement).style.boxShadow = "0 14px 36px rgba(108,186,20,0.52)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 28px rgba(108,186,20,0.38)"; }}
                    >
                      {slide.cta}
                      <i className="pi pi-arrow-right" style={{ fontSize: "0.85rem" }} />
                    </button>
                  </a>
                </div>

                {/* trust badges row */}
                <div style={{
                  ...contentStyle("0.62s"),
                  display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "1.75rem",
                  marginTop: "3.5rem",
                }}>
                  {slide.trusts.map(({ icon, text }) => (
                    <div key={text} style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "rgba(255,255,255,0.38)", fontSize: "0.78rem", fontWeight: 500 }}>
                      <i className={`pi ${icon}`} style={{ color: "rgba(163,230,53,0.65)", fontSize: "0.8rem" }} />
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* prev arrow */}
        <button
          onClick={() => { setHeroDir(-1); setPrevHero(heroSlide); setHeroSlide(s => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length); }}
          style={{
            position: "absolute", left: "1.5rem", top: "50%", transform: "translateY(-50%)",
            width: 48, height: 48, borderRadius: "50%",
            background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)",
            color: "rgba(255,255,255,0.65)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            backdropFilter: "blur(8px)", transition: "background 0.2s, color 0.2s, border-color 0.2s",
            zIndex: 20,
          }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(108,186,20,0.22)"; el.style.borderColor = "rgba(108,186,20,0.4)"; el.style.color = "white"; }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.07)"; el.style.borderColor = "rgba(255,255,255,0.14)"; el.style.color = "rgba(255,255,255,0.65)"; }}
        >
          <i className="pi pi-chevron-left" style={{ fontSize: "1rem" }} />
        </button>

        {/* next arrow */}
        <button
          onClick={() => { setHeroDir(1); setPrevHero(heroSlide); setHeroSlide(s => (s + 1) % HERO_SLIDES.length); }}
          style={{
            position: "absolute", right: "1.5rem", top: "50%", transform: "translateY(-50%)",
            width: 48, height: 48, borderRadius: "50%",
            background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)",
            color: "rgba(255,255,255,0.65)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            backdropFilter: "blur(8px)", transition: "background 0.2s, color 0.2s, border-color 0.2s",
            zIndex: 20,
          }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(108,186,20,0.22)"; el.style.borderColor = "rgba(108,186,20,0.4)"; el.style.color = "white"; }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.07)"; el.style.borderColor = "rgba(255,255,255,0.14)"; el.style.color = "rgba(255,255,255,0.65)"; }}
        >
          <i className="pi pi-chevron-right" style={{ fontSize: "1rem" }} />
        </button>

        {/* bottom controls: dots + scroll indicator */}
        <div style={{
          position: "absolute", bottom: "2rem", left: "50%", transform: "translateX(-50%)",
          display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem",
          zIndex: 20,
        }}>
          {/* dot nav */}
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => { const d = i > heroSlide ? 1 : -1; setHeroDir(d); setPrevHero(heroSlide); setHeroSlide(i); }}
                style={{
                  width: heroSlide === i ? 28 : 8, height: 8, borderRadius: 4,
                  background: heroSlide === i ? "#a3e635" : "rgba(255,255,255,0.22)",
                  border: "none", cursor: "pointer", padding: 0,
                  transition: "width 0.4s cubic-bezier(0.4,0,0.2,1), background 0.4s ease",
                }}
              />
            ))}
          </div>

          {/* scroll indicator — animated line */}
          <div style={{
            opacity: mounted ? 1 : 0, transition: "opacity 0.8s ease 1.2s",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 0,
          }}>
            <div style={{ width: 1, height: 52, background: "rgba(255,255,255,0.12)", position: "relative", overflow: "hidden", borderRadius: 1 }}>
              <div style={{
                position: "absolute", top: 0, left: 0, right: 0,
                height: "45%", borderRadius: 1,
                background: "linear-gradient(180deg, transparent, #a3e635, transparent)",
                animation: "ft-scroll-line 1.8s ease-in-out infinite",
              }} />
            </div>
          </div>
        </div>

        {/* progress bar at very bottom */}
        {!heroPaused && (
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: "rgba(255,255,255,0.06)", zIndex: 20 }}>
            <div
              key={heroSlide}
              style={{
                height: "100%", background: "#a3e635", transformOrigin: "left",
                animation: "ft-bar-grow 6s linear forwards",
              }}
            />
          </div>
        )}
      </section>

      {/* ════════════════════════════
          STATS BAR
      ════════════════════════════ */}
      <div ref={statsR.ref}>
        <section style={{
          background: "var(--green-50)",
          borderBottom: "1px solid var(--green-200)",
        }}>
          <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "4rem 1.5rem" }}>
            <div className="home-stats-grid">
              {[
                { count: cYears, suffix: "+", label: "Years of Experience", sub: "Est. 1997", delay: "ft-d1" },
                { count: cStaff, suffix: "+", label: "Dedicated Employees",  sub: "Full-time staff", delay: "ft-d2" },
                { count: cYouth, suffix: "+", label: "Young People / Year",  sub: "Reached annually", delay: "ft-d3" },
                { count: cESC,   suffix: "+", label: "Years ESC Experience", sub: "Since 2011", delay: "ft-d4" },
              ].map(({ count, suffix, label, sub, delay }, idx) => (
                <div
                  key={label}
                  className={`ft-reveal home-stats-item ${delay} ${statsR.visible ? "ft-visible" : ""}`}
                  style={{
                    textAlign: "center", padding: "0 2rem",
                    borderRight: idx < 3 ? "1px solid var(--green-200)" : "none",
                  }}
                >
                  <div style={{
                    fontSize: "clamp(2.4rem, 4vw, 3.5rem)", fontWeight: 900,
                    letterSpacing: "-0.055em", lineHeight: 1,
                    color: "var(--green-700)",
                  }}>
                    {count}{suffix}
                  </div>
                  <div style={{ fontSize: "0.88rem", color: "var(--slate-800)", fontWeight: 700, marginTop: "0.6rem", letterSpacing: "-0.01em" }}>{label}</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--slate-400)", fontWeight: 500, marginTop: "0.25rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ════════════════════════════
          ABOUT
      ════════════════════════════ */}
      <section id="about" className="home-section" style={{ background: "white", overflow: "hidden" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div
            ref={aboutR.ref}
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "4.5rem", alignItems: "center" }}
          >
            {/* left */}
            <div className={`ft-reveal-left ${aboutR.visible ? "ft-visible" : ""}`}>
              <span className="section-badge">Who We Are</span>
              <h2 className="section-title" style={{ marginBottom: "1.25rem" }}>
                The Train of Future<br />
                <span style={{ color: "#a3e635" }}>since 1997</span>
              </h2>
              <p style={{ fontSize: "1rem", color: "var(--slate-500)", lineHeight: 1.82, marginBottom: "1.1rem" }}>
                <strong style={{ color: "var(--slate-800)" }}>Föreningen Framtidståget</strong> is a non-governmental,
                non-profit organisation based in Stockholm, Sweden. Our name translates to{" "}
                <em>"the Train of Future"</em> reflecting our commitment to carrying young people toward brighter possibilities.
              </p>
              <p style={{ fontSize: "1rem", color: "var(--slate-500)", lineHeight: 1.82, marginBottom: "2rem" }}>
                With 20 dedicated employees, we work to help and empower children and young people who are
                at risk, have fewer opportunities, are refugees, or are newcomers giving them the tools to
                navigate life's challenges and build a future.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {[
                  { text: "Young people at risk and in difficult situations", icon: "pi-shield" },
                  { text: "Young people with fewer opportunities",            icon: "pi-star" },
                  { text: "Refugees and newcomers to Sweden",                 icon: "pi-heart" },
                ].map(({ text, icon }) => (
                  <div key={text} style={{
                    display: "flex", gap: "0.875rem", alignItems: "center",
                    background: "white", border: "1px solid var(--slate-200)",
                    borderRadius: "var(--radius-md)", padding: "0.75rem 1rem",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: "var(--radius-sm)",
                      background: "var(--green-50)", border: "1px solid var(--green-200)",
                      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}>
                      <i className={`pi ${icon}`} style={{ fontSize: "0.78rem", color: "var(--green-600)" }} />
                    </div>
                    <span style={{ fontSize: "0.9rem", color: "var(--slate-700)", fontWeight: 500, lineHeight: 1.45 }}>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* right — org card */}
            <div className={`ft-reveal-right ${aboutR.visible ? "ft-visible" : ""}`} style={{ position: "relative" }}>
              <div style={{
                background: "white",
                borderRadius: "var(--radius-xl)",
                border: "1.5px solid var(--green-300)",
                overflow: "hidden",
                boxShadow: "0 8px 40px rgba(108,186,20,0.12)",
              }}>
                {/* top banner */}
                <div style={{
                  background: "linear-gradient(135deg, #0f2d10 0%, #1e4a0a 100%)",
                  padding: "2rem 2rem 1.5rem",
                  position: "relative", overflow: "hidden",
                }}>
                  <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)", backgroundSize: "32px 32px" }} />
                  <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle, rgba(163,230,53,0.12) 0%, transparent 70%)", pointerEvents: "none" }} />
                  <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "1.25rem" }}>
                    <img
                      src="/Logo_PNG_transparent white.png"
                      alt="Framtidstaget"
                      style={{ width: 72, height: 72, objectFit: "contain", flexShrink: 0 }}
                    />
                    <div>
                      <p style={{ margin: "0 0 0.25rem", fontSize: "1.1rem", fontWeight: 900, color: "white", letterSpacing: "-0.02em" }}>Framtidståget</p>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>Föreningen · Stockholm, Sweden</p>
                    </div>
                  </div>
                </div>

                {/* body */}
                <div style={{ padding: "1.75rem 2rem" }}>
                  {/* address row */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", padding: "0.75rem 1rem", background: "var(--green-50)", borderRadius: "var(--radius-md)", border: "1px solid var(--green-100)" }}>
                    <i className="pi pi-map-marker" style={{ color: "var(--green-600)", fontSize: "0.9rem", flexShrink: 0 }} />
                    <span style={{ fontSize: "0.82rem", color: "var(--slate-600)", fontWeight: 500 }}>Instrumentvägen 20, 126 53 Stockholm</span>
                  </div>

                  {/* stats grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1.5rem" }}>
                    {[
                      { label: "OID",     value: "E10125298", icon: "pi-hashtag"  },
                      { label: "Founded", value: "1997",      icon: "pi-calendar" },
                      { label: "Type",    value: "NGO",       icon: "pi-building" },
                      { label: "Staff",   value: "20+",       icon: "pi-users"    },
                    ].map(({ label, value, icon }) => (
                      <div key={label} style={{
                        background: "var(--slate-50)",
                        borderRadius: "var(--radius-md)",
                        padding: "0.9rem 1rem",
                        border: "1px solid var(--slate-200)",
                        display: "flex", alignItems: "center", gap: "0.75rem",
                      }}>
                        <div style={{ width: 32, height: 32, borderRadius: "var(--radius-sm)", background: "var(--green-50)", border: "1px solid var(--green-200)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <i className={`pi ${icon}`} style={{ fontSize: "0.75rem", color: "var(--green-600)" }} />
                        </div>
                        <div>
                          <div style={{ fontSize: "0.58rem", fontWeight: 700, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: "0.15rem" }}>{label}</div>
                          <div style={{ fontSize: "0.88rem", fontWeight: 800, color: "var(--slate-800)" }}>{value}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* badges */}
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {["Erasmus+", "ESC", "Youth Work", "Integration"].map(badge => (
                      <span key={badge} style={{
                        fontSize: "0.7rem", fontWeight: 700,
                        background: "var(--green-50)",
                        color: "var(--green-700)",
                        border: "1px solid var(--green-300)",
                        padding: "0.3rem 0.75rem", borderRadius: "999px",
                      }}>{badge}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* decorative blobs */}
              <div style={{ position: "absolute", bottom: -24, right: -24, width: 130, height: 130, borderRadius: "50%", background: "var(--green-300)", opacity: 0.2, filter: "blur(40px)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", top: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "var(--green-400)", opacity: 0.15, filter: "blur(25px)", pointerEvents: "none" }} />
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          WORK AREAS
      ════════════════════════════ */}
      <section className="home-section" style={{ background: "var(--slate-50)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div ref={workR.ref}>
            <div className={`ft-reveal ${workR.visible ? "ft-visible" : ""}`} style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span className="section-badge">What We Do</span>
              <h2 className="section-title">Three Pillars of Our Work</h2>
              <p className="section-subtitle" style={{ maxWidth: "500px", margin: "0 auto" }}>
                Every day, our teams work across three core areas to support young people who need it most.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.75rem" }}>
              {WORK_AREAS.map(({ icon, title, tag, desc, points }, i) => (
                <div
                  key={title}
                  className={`ft-reveal ft-d${i + 1} ${workR.visible ? "ft-visible" : ""}`}
                >
                  <div style={{
                    background: "white",
                    borderRadius: "var(--radius-xl)",
                    padding: "0",
                    border: "1.5px solid var(--green-300)",
                    height: "100%", overflow: "hidden",
                    transition: "box-shadow 0.3s, transform 0.3s, border-color 0.3s",
                    cursor: "default",
                    display: "flex", flexDirection: "column",
                    boxShadow: "0 2px 12px rgba(108,186,20,0.08)",
                  }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 20px 56px rgba(108,186,20,0.15)"; el.style.transform = "translateY(-6px)"; el.style.borderColor = "var(--green-500)"; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 2px 12px rgba(108,186,20,0.08)"; el.style.transform = "translateY(0)"; el.style.borderColor = "var(--green-300)"; }}
                  >
                    <div style={{ height: 5, background: "linear-gradient(90deg, var(--green-500), var(--green-400))", flexShrink: 0 }} />

                    <div style={{ padding: "2rem 2.1rem 2.1rem", flex: 1, display: "flex", flexDirection: "column" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.75rem" }}>
                        <div style={{
                          width: 52, height: 52, borderRadius: "var(--radius-md)",
                          background: "var(--green-50)",
                          border: "1.5px solid var(--green-300)",
                          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                        }}>
                          <i className={`pi ${icon}`} style={{ fontSize: "1.35rem", color: "var(--green-600)" }} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
                          <span style={{ fontSize: "2.25rem", fontWeight: 900, color: "var(--green-100)", letterSpacing: "-0.06em", lineHeight: 1 }}>0{i + 1}</span>
                          <span style={{ fontSize: "0.63rem", fontWeight: 700, background: "var(--green-50)", color: "var(--green-700)", border: "1px solid var(--green-300)", padding: "0.2rem 0.7rem", borderRadius: "999px" }}>{tag}</span>
                        </div>
                      </div>

                      <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--slate-800)", margin: "0 0 0.65rem", letterSpacing: "-0.025em" }}>{title}</h3>
                      <p style={{ fontSize: "0.875rem", color: "var(--slate-500)", lineHeight: 1.75, margin: "0 0 1.5rem", flex: 1 }}>{desc}</p>

                      <div style={{ borderTop: "1px solid var(--green-100)", paddingTop: "1.25rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                        {points.map(pt => (
                          <div key={pt} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                            <i className="pi pi-check-circle" style={{ color: "var(--green-500)", fontSize: "0.95rem", flexShrink: 0, marginTop: "0.1rem" }} />
                            <span style={{ fontSize: "0.84rem", color: "var(--slate-600)", fontWeight: 500, lineHeight: 1.55 }}>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          PROGRAMS
      ════════════════════════════ */}
      <section id="programs" className="home-section" style={{ background: "white" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div ref={programsR.ref}>
            <div className={`ft-reveal ${programsR.visible ? "ft-visible" : ""}`} style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span className="section-badge">EU Programs</span>
              <h2 className="section-title">International Programs</h2>
              <p className="section-subtitle" style={{ maxWidth: "500px", margin: "0 auto" }}>
                Recognised by the European Union, we create opportunities for young people across borders.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.75rem" }}>
              {[
                {
                  delay: "ft-d1",
                  topIcon: "pi-star-fill",
                  topLabel: "Erasmus+",
                  category: "EU Youth Program",
                  title: "Youth Mobility Program",
                  desc: "Since 2011, Framtidståget has provided around 170 young people annually with opportunities to participate in international mobility projects. We coordinate 4–8 Erasmus+ projects per year, both in Sweden and abroad, focusing on youth with fewer opportunities.",
                  stats: [{ n: "2011", l: "Partner since" }, { n: "170+", l: "Youth / year" }, { n: "4–8", l: "Projects" }, { n: "15+", l: "Countries" }],
                  highlights: ["Youth exchanges in Sweden & abroad", "Training courses & seminars", "Focus on fewer opportunities"],
                },
                {
                  delay: "ft-d2",
                  topIcon: "pi-send",
                  topLabel: "European Solidarity Corps",
                  category: "EU Volunteering Program",
                  title: "Volunteer Service Program",
                  desc: "For over 12 years, Framtidståget has worked with ESC projects both as a sending and hosting organisation long-term and short-term. We host volunteers from Programme and Partner countries across Europe and the MENA region.",
                  stats: [{ n: "12+", l: "Years ESC" }, { n: "Both", l: "Send & Host" }, { n: "Long", l: "Term focus" }, { n: "MENA", l: "Region reach" }],
                  highlights: ["Hosting & sending volunteers", "Long-term & short-term projects", "Europe & MENA reach"],
                },
              ].map(({ delay, topIcon, topLabel, category, title, desc, stats, highlights }) => (
                <div key={title} className={`ft-reveal ${delay} ${programsR.visible ? "ft-visible" : ""}`}>
                  <div style={{
                    background: "white", borderRadius: "var(--radius-xl)",
                    border: "1.5px solid var(--green-300)", height: "100%", overflow: "hidden",
                    transition: "box-shadow 0.3s, transform 0.3s, border-color 0.3s",
                    display: "flex", flexDirection: "column",
                    boxShadow: "0 2px 12px rgba(108,186,20,0.08)",
                  }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 20px 56px rgba(108,186,20,0.15)"; (e.currentTarget as HTMLElement).style.transform = "translateY(-6px)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--green-500)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 2px 12px rgba(108,186,20,0.08)"; (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.borderColor = "var(--green-300)"; }}
                  >
                    {/* top accent line */}
                    <div style={{ height: 5, background: "linear-gradient(90deg, var(--green-500), var(--green-400))", flexShrink: 0 }} />

                    <div style={{ padding: "2rem 2rem 0", flex: 1, display: "flex", flexDirection: "column" }}>
                      {/* icon + label */}
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.75rem" }}>
                        <div style={{
                          width: 52, height: 52, borderRadius: "var(--radius-md)", flexShrink: 0,
                          background: "var(--green-50)",
                          border: "1.5px solid var(--green-300)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <i className={`pi ${topIcon}`} style={{ fontSize: "1.2rem", color: "var(--green-600)" }} />
                        </div>
                        <div>
                          <p style={{ margin: "0 0 0.15rem", fontSize: "0.63rem", fontWeight: 700, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.1em" }}>{category}</p>
                          <p style={{ margin: 0, fontSize: "1rem", fontWeight: 800, color: "var(--slate-800)", letterSpacing: "-0.015em" }}>{topLabel}</p>
                        </div>
                      </div>

                      <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--slate-800)", margin: "0 0 0.75rem", letterSpacing: "-0.025em" }}>{title}</h3>
                      <p style={{ fontSize: "0.9rem", color: "var(--slate-500)", lineHeight: 1.78, margin: "0 0 1.5rem", flex: 1 }}>{desc}</p>

                      {/* highlights */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "2rem" }}>
                        {highlights.map(h => (
                          <div key={h} style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            <i className="pi pi-check-circle" style={{ color: "var(--green-500)", fontSize: "0.95rem", flexShrink: 0 }} />
                            <span style={{ fontSize: "0.84rem", color: "var(--slate-600)", fontWeight: 500 }}>{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* stats strip */}
                    <div style={{
                      display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
                      borderTop: "1px solid var(--green-100)",
                      background: "var(--green-50)",
                    }}>
                      {stats.map(({ n, l }, idx) => (
                        <div key={l} style={{
                          padding: "1rem 0.5rem", textAlign: "center",
                          borderRight: idx < 3 ? "1px solid var(--green-200)" : "none",
                        }}>
                          <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--green-700)", letterSpacing: "-0.03em" }}>{n}</div>
                          <div style={{ fontSize: "0.58rem", color: "var(--slate-400)", fontWeight: 600, marginTop: "0.2rem", textTransform: "uppercase", letterSpacing: "0.05em", lineHeight: 1.3 }}>{l}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          POSTS
      ════════════════════════════ */}
      <section id="posts" className="home-section" style={{ background: "var(--slate-50)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div ref={postsR.ref}>
            <div className={`ft-reveal ${postsR.visible ? "ft-visible" : ""}`} style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span className="section-badge">Latest News</span>
              <h2 className="section-title">Recent Posts</h2>
              <p className="section-subtitle">Stay up to date with the latest news and articles from our community.</p>
            </div>

            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", padding: "5rem 0" }}>
                <div style={{ textAlign: "center" }}>
                  <i className="pi pi-spin pi-spinner" style={{ fontSize: "2.5rem", color: "var(--green-600)" }} />
                  <p style={{ color: "var(--slate-400)", fontSize: "0.875rem", marginTop: "1rem" }}>Loading posts…</p>
                </div>
              </div>
            ) : posts.length === 0 ? (
              <div className={`ft-reveal ${postsR.visible ? "ft-visible" : ""}`} style={{ textAlign: "center", padding: "4rem 0" }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--green-50)", border: "2px solid var(--green-100)", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "1.25rem" }}>
                  <i className="pi pi-file-edit" style={{ fontSize: "2rem", color: "var(--green-400)" }} />
                </div>
                <p style={{ fontWeight: 700, color: "var(--slate-700)", margin: "0 0 0.375rem" }}>No posts yet</p>
                <p style={{ fontSize: "0.875rem", color: "var(--slate-400)", margin: 0 }}>Check back soon — new content is on its way.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.75rem" }}>
                {posts.map((post, i) => (
                  <article
                    key={getPostId(post)}
                    className={`pub-post-card ft-reveal ft-d${Math.min(i + 1, 6)} ${postsR.visible ? "ft-visible" : ""}`}
                    onClick={() => { setSelected(post); setModalMediaIdx(0); }}
                    style={{ cursor: "pointer" }}
                  >
                    {/* ── thumbnail ── */}
                    <div style={{ position: "relative", flexShrink: 0, overflow: "hidden" }}>
                      {(post.images?.length ?? 0) > 0 ? (
                        <>
                          <img
                            src={post.images![cardImgIdx[getPostId(post)] ?? 0]}
                            alt={post.title || "Post"}
                            style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", display: "block", transition: "transform 0.4s ease" }}
                          />
                          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 55%, rgba(0,0,0,0.38) 100%)", pointerEvents: "none" }} />
                          {post.images!.length > 1 && (
                            <>
                              <button
                                onClick={e => { e.stopPropagation(); const id = getPostId(post); setCardImgIdx(prev => ({ ...prev, [id]: ((prev[id] ?? 0) - 1 + post.images!.length) % post.images!.length })); }}
                                style={{ position: "absolute", left: "0.45rem", top: "50%", transform: "translateY(-50%)", width: 28, height: 28, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(0,0,0,0.45)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", transition: "background 0.15s" }}
                                onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,0,0,0.7)")}
                                onMouseLeave={e => (e.currentTarget.style.background = "rgba(0,0,0,0.45)")}
                              ><i className="pi pi-chevron-left" style={{ fontSize: "0.65rem" }} /></button>
                              <button
                                onClick={e => { e.stopPropagation(); const id = getPostId(post); setCardImgIdx(prev => ({ ...prev, [id]: ((prev[id] ?? 0) + 1) % post.images!.length })); }}
                                style={{ position: "absolute", right: "0.45rem", top: "50%", transform: "translateY(-50%)", width: 28, height: 28, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(0,0,0,0.45)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", transition: "background 0.15s" }}
                                onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,0,0,0.7)")}
                                onMouseLeave={e => (e.currentTarget.style.background = "rgba(0,0,0,0.45)")}
                              ><i className="pi pi-chevron-right" style={{ fontSize: "0.65rem" }} /></button>
                              <div style={{ position: "absolute", bottom: "0.6rem", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "0.3rem", alignItems: "center" }}>
                                {post.images!.map((_, idx) => (
                                  <div
                                    key={idx}
                                    onClick={e => { e.stopPropagation(); setCardImgIdx(prev => ({ ...prev, [getPostId(post)]: idx })); }}
                                    style={{ width: idx === (cardImgIdx[getPostId(post)] ?? 0) ? 18 : 6, height: 6, borderRadius: 3, background: "white", opacity: idx === (cardImgIdx[getPostId(post)] ?? 0) ? 1 : 0.45, transition: "width 0.3s, opacity 0.3s", cursor: "pointer" }}
                                  />
                                ))}
                              </div>
                            </>
                          )}
                        </>
                      ) : (post.videos?.length ?? 0) > 0 ? (
                        <div style={{ aspectRatio: "16/9", background: "linear-gradient(135deg, #0b1a0d, #1e4a0a)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(163,230,53,0.15)", border: "2px solid rgba(163,230,53,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <i className="pi pi-play" style={{ fontSize: "1.4rem", color: "#a3e635", marginLeft: "3px" }} />
                          </div>
                        </div>
                      ) : (
                        <div style={{ aspectRatio: "16/9", background: "linear-gradient(135deg, var(--green-50), var(--green-100))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <i className="pi pi-file-edit" style={{ fontSize: "2.5rem", color: "var(--green-300)" }} />
                        </div>
                      )}
                      {/* media count badges */}
                      {((post.images?.length ?? 0) + (post.videos?.length ?? 0)) > 0 && (
                        <div style={{ position: "absolute", top: "0.5rem", right: "0.5rem", display: "flex", gap: "0.3rem", zIndex: 2 }}>
                          {(post.images?.length ?? 0) > 0 && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", background: "rgba(0,0,0,0.52)", color: "white", fontSize: "0.67rem", fontWeight: 600, padding: "0.18rem 0.5rem", borderRadius: "999px", backdropFilter: "blur(4px)" }}>
                              <i className="pi pi-image" style={{ fontSize: "0.58rem" }} /> {post.images!.length}
                            </span>
                          )}
                          {(post.videos?.length ?? 0) > 0 && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", background: "rgba(0,0,0,0.52)", color: "#a3e635", fontSize: "0.67rem", fontWeight: 600, padding: "0.18rem 0.5rem", borderRadius: "999px", backdropFilter: "blur(4px)" }}>
                              <i className="pi pi-video" style={{ fontSize: "0.58rem" }} /> {post.videos!.length}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {/* ── card body ── */}
                    <div style={{ padding: "1.375rem", flex: 1, display: "flex", flexDirection: "column" }}>
                      <h3 style={{ fontSize: "0.975rem", fontWeight: 700, color: "var(--slate-900)", margin: "0 0 0.5rem", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {post.title || "Untitled"}
                      </h3>
                      {post.description && (
                        <p style={{ fontSize: "0.85rem", color: "var(--slate-500)", margin: "0 0 1rem", lineHeight: 1.65, flex: 1, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {post.description}
                        </p>
                      )}
                      <div style={{ marginTop: "auto", paddingTop: "0.875rem", borderTop: "1px solid var(--slate-100)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        {post.created_at ? (
                          <span style={{ fontSize: "0.72rem", color: "var(--slate-400)", fontWeight: 500 }}>
                            {new Date(post.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        ) : <span />}
                        <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "var(--green-700)", fontSize: "0.78rem", fontWeight: 600 }}>
                          View <i className="pi pi-arrow-right" style={{ fontSize: "0.65rem" }} />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          CTA BANNER
      ════════════════════════════ */}
      <section className="home-cta-section" style={{
        background: "linear-gradient(148deg, #071009 0%, #0f2010 60%, #0a1a08 100%)",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)", backgroundSize: "56px 56px" }} />
        <div style={{ position: "absolute", top: -100, right: -100, width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(163,230,53,0.07) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: -60, left: -60, width: 280, height: 280, borderRadius: "50%", background: "radial-gradient(circle, rgba(108,186,20,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div ref={ctaR.ref} className={`ft-reveal ${ctaR.visible ? "ft-visible" : ""}`} style={{ maxWidth: "720px", margin: "0 auto", textAlign: "center", position: "relative" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            background: "rgba(163,230,53,0.1)", color: "#a3e635",
            border: "1px solid rgba(163,230,53,0.2)",
            fontSize: "0.7rem", fontWeight: 700, padding: "0.3rem 0.9rem",
            borderRadius: "999px", marginBottom: "1.75rem",
            textTransform: "uppercase", letterSpacing: "0.09em",
          }}>
            <i className="pi pi-heart-fill" style={{ fontSize: "0.62rem" }} />
            Join Our Mission
          </div>
          <h2 style={{ color: "white", fontSize: "clamp(1.8rem, 3.5vw, 3rem)", fontWeight: 900, letterSpacing: "-0.035em", margin: "0 0 1.1rem", lineHeight: 1.08 }}>
            Together we can<br />make a difference
          </h2>
          <p style={{ color: "rgba(255,255,255,0.55)", fontSize: "1rem", lineHeight: 1.8, margin: "0 0 2.75rem" }}>
            Whether you want to volunteer, partner with us, or simply learn more about our work we would love to hear from you.
          </p>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <a href="#contact" style={{ textDecoration: "none" }}>
              <button
                style={{
                  display: "inline-flex", alignItems: "center", gap: "0.75rem",
                  background: "linear-gradient(135deg, #a3e635 0%, #6cba14 100%)",
                  color: "#1a3a05",
                  border: "none",
                  fontWeight: 800, fontSize: "1rem",
                  padding: "1.05rem 2.75rem", borderRadius: "999px",
                  cursor: "pointer",
                  boxShadow: "0 0 0 0 rgba(163,230,53,0.5), 0 8px 28px rgba(108,186,20,0.45)",
                  transition: "transform 0.2s, box-shadow 0.2s",
                  letterSpacing: "-0.01em",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "translateY(-3px) scale(1.03)";
                  el.style.boxShadow = "0 0 0 6px rgba(163,230,53,0.18), 0 16px 40px rgba(108,186,20,0.55)";
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "";
                  el.style.boxShadow = "0 0 0 0 rgba(163,230,53,0.5), 0 8px 28px rgba(108,186,20,0.45)";
                }}
              >
                <span style={{ width: 34, height: 34, borderRadius: "50%", background: "rgba(26,58,5,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <i className="pi pi-envelope" style={{ fontSize: "0.9rem" }} />
                </span>
                Get in Touch
              </button>
            </a>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          CONTACT
      ════════════════════════════ */}
      <section id="contact" className="home-section" style={{ background: "white" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div ref={contactR.ref}>
            <div className={`ft-reveal ${contactR.visible ? "ft-visible" : ""}`} style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span className="section-badge">Get In Touch</span>
              <h2 className="section-title">Contact Us</h2>
              <p className="section-subtitle">Have a question or want to get involved? We&apos;d love to hear from you.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "3rem", alignItems: "start" }}>

              {/* info */}
              <div className={`ft-reveal-left ft-d1 ${contactR.visible ? "ft-visible" : ""}`}>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--slate-800)", marginBottom: "0.5rem", letterSpacing: "-0.025em" }}>Let&apos;s talk</h3>
                <p style={{ fontSize: "0.9rem", color: "var(--slate-500)", marginBottom: "2rem", lineHeight: 1.72 }}>
                  Reach out through any of these channels and we&apos;ll respond within 24 hours.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {[
                    { icon: "pi-envelope",   label: "Email",   value: "info@framtidstaget.se",             href: "mailto:projekt@framtidstaget.se" },
                    { icon: "pi-phone",      label: "Phone",   value: "+46 123 031 55 07",                       href: "tel:+4686810584" },
                    { icon: "pi-map-marker", label: "Address", value: "Instrumentvägen 20, 126 53 Stockholm", href: undefined },
                    { icon: "pi-clock",      label: "Hours",   value: "Mon–Fri, 09:00–17:00",                 href: undefined },
                  ].map(({ icon, label, value, href }) => (
                    <div key={label} style={{
                      display: "flex", gap: "1rem", alignItems: "center",
                      background: "white", border: "1px solid var(--slate-200)",
                      borderRadius: "var(--radius-lg)", padding: "1rem 1.25rem",
                      transition: "box-shadow 0.2s, border-color 0.2s",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                    }}
                      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 4px 16px rgba(0,0,0,0.06)"; el.style.borderColor = "var(--green-300)"; }}
                      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)"; el.style.borderColor = "var(--slate-200)"; }}
                    >
                      <div style={{
                        width: 42, height: 42, borderRadius: "var(--radius-md)", flexShrink: 0,
                        background: "var(--green-50)", border: "1px solid var(--green-200)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <i className={`pi ${icon}`} style={{ color: "var(--green-600)", fontSize: "1rem" }} />
                      </div>
                      <div>
                        <p style={{ fontSize: "0.63rem", fontWeight: 700, color: "var(--slate-400)", textTransform: "uppercase", letterSpacing: "0.09em", margin: "0 0 0.2rem" }}>{label}</p>
                        {href
                          ? <a href={href} style={{ fontSize: "0.92rem", color: "var(--slate-700)", fontWeight: 600, textDecoration: "none" }}
                              onMouseEnter={e => (e.currentTarget.style.color = "var(--green-700)")}
                              onMouseLeave={e => (e.currentTarget.style.color = "var(--slate-700)")}
                            >{value}</a>
                          : <p style={{ fontSize: "0.92rem", color: "var(--slate-700)", fontWeight: 600, margin: 0 }}>{value}</p>
                        }
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* form */}
              <div
                className={`ft-reveal-right ft-d2 ${contactR.visible ? "ft-visible" : ""}`}
                style={{ background: "white", borderRadius: "var(--radius-xl)", padding: "2.5rem", border: "1px solid var(--slate-200)", boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}
              >
                <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--slate-800)", margin: "0 0 1.75rem", letterSpacing: "-0.01em" }}>Send a message</h3>
                <form onSubmit={handleContact} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  <div className="home-contact-row">
                    <div>
                      <label className="form-label">Name <span style={{ color: "#ef4444" }}>*</span></label>
                      <InputText value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Your name" style={{ width: "100%" }} />
                    </div>
                    <div>
                      <label className="form-label">Email <span style={{ color: "#ef4444" }}>*</span></label>
                      <InputText type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="your@email.com" style={{ width: "100%" }} />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Message <span style={{ color: "#ef4444" }}>*</span></label>
                    <InputTextarea value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} placeholder="Write your message here…" rows={5} autoResize={false} style={{ width: "100%", resize: "none" }} />
                  </div>
                  <Button
                    type="submit"
                    label={sending ? "Sending…" : "Send Message"}
                    icon={sending ? "pi pi-spin pi-spinner" : "pi pi-send"}
                    disabled={sending}
                    style={{ width: "100%", padding: "0.95rem", fontWeight: 700, fontSize: "0.95rem", borderRadius: "var(--radius-md)" }}
                  />
                </form>
              </div>
            </div>

            {/* map */}
            <div
              className={`ft-reveal ft-d3 ${contactR.visible ? "ft-visible" : ""}`}
              style={{ marginTop: "3.5rem", borderRadius: "var(--radius-xl)", overflow: "hidden", border: "1px solid var(--slate-200)" }}
            >
              <iframe
                src="https://maps.google.com/maps?q=Instrumentv%C3%A4gen+20%2C+126+53+Stockholm+Sweden&t=&z=16&ie=UTF8&iwloc=&output=embed"
                width="100%" height="380"
                style={{ border: 0, display: "block" }}
                allowFullScreen loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Framtidstaget — Instrumentvägen 20, Stockholm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          POST MODAL — unified media viewer
      ════════════════════════════ */}
      {selected && (() => {
        const imgs = selected.images ?? [];
        const vids = selected.videos ?? [];
        type MediaItem = { t: "img" | "vid"; url: string };
        const allMedia: MediaItem[] = [
          ...imgs.map(url => ({ t: "img" as const, url })),
          ...vids.map(url => ({ t: "vid" as const, url })),
        ];
        const cur = allMedia[modalMediaIdx] ?? allMedia[0] ?? null;
        return (
          <div
            onClick={() => setSelected(null)}
            style={{
              position: "fixed", inset: 0, zIndex: 9999,
              background: "rgba(0,0,0,0.78)", backdropFilter: "blur(8px)",
              display: "flex", alignItems: "center", justifyContent: "center",
              padding: "1.5rem",
              animation: "ft-fadeIn 0.2s ease",
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                background: "white", borderRadius: "var(--radius-xl)",
                maxWidth: "780px", width: "100%", maxHeight: "90vh",
                overflow: "hidden", display: "flex", flexDirection: "column",
                boxShadow: "0 32px 100px rgba(0,0,0,0.5)",
                animation: "ft-fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1)",
              }}
            >
              {/* ── unified media area ── */}
              {allMedia.length > 0 ? (
                <div style={{ position: "relative", flexShrink: 0, background: "#000" }}>
                  {/* main viewer */}
                  <div style={{ width: "100%", maxHeight: 370, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                    {cur?.t === "img" ? (
                      <img key={cur.url} src={cur.url} alt={selected.title || "Post"} style={{ width: "100%", maxHeight: 370, objectFit: "contain", display: "block" }} />
                    ) : cur?.t === "vid" ? (
                      <video key={cur.url} src={cur.url} controls autoPlay style={{ width: "100%", maxHeight: 370, display: "block" }} />
                    ) : null}
                  </div>
                  {allMedia.length > 1 && (
                    <>
                      <button
                        onClick={() => setModalMediaIdx(i => (i - 1 + allMedia.length) % allMedia.length)}
                        style={{ position: "absolute", left: "0.75rem", top: "45%", transform: "translateY(-50%)", width: 40, height: 40, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(0,0,0,0.55)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(6px)", transition: "background 0.15s", zIndex: 2 }}
                        onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,0,0,0.82)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "rgba(0,0,0,0.55)")}
                      ><i className="pi pi-chevron-left" style={{ fontSize: "0.9rem" }} /></button>
                      <button
                        onClick={() => setModalMediaIdx(i => (i + 1) % allMedia.length)}
                        style={{ position: "absolute", right: "0.75rem", top: "45%", transform: "translateY(-50%)", width: 40, height: 40, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(0,0,0,0.55)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(6px)", transition: "background 0.15s", zIndex: 2 }}
                        onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,0,0,0.82)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "rgba(0,0,0,0.55)")}
                      ><i className="pi pi-chevron-right" style={{ fontSize: "0.9rem" }} /></button>
                      {/* counter */}
                      <div style={{ position: "absolute", top: "0.6rem", right: "0.75rem", background: "rgba(0,0,0,0.55)", color: "white", fontSize: "0.72rem", fontWeight: 600, padding: "0.2rem 0.6rem", borderRadius: "999px", backdropFilter: "blur(6px)", zIndex: 2 }}>
                        {modalMediaIdx + 1} / {allMedia.length}
                      </div>
                      {/* media type badge */}
                      <div style={{ position: "absolute", top: "0.6rem", left: "0.75rem", background: cur?.t === "vid" ? "rgba(37,99,235,0.75)" : "rgba(0,0,0,0.5)", color: "white", fontSize: "0.67rem", fontWeight: 600, padding: "0.2rem 0.55rem", borderRadius: "999px", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", gap: "0.3rem", zIndex: 2 }}>
                        <i className={`pi ${cur?.t === "vid" ? "pi-video" : "pi-image"}`} style={{ fontSize: "0.62rem" }} />
                        {cur?.t === "vid" ? "Video" : "Photo"}
                      </div>
                    </>
                  )}
                  {/* thumbnail strip */}
                  {allMedia.length > 1 && (
                    <div style={{ display: "flex", gap: "0.375rem", padding: "0.5rem 0.75rem", background: "rgba(0,0,0,0.78)", overflowX: "auto" }}>
                      {allMedia.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => setModalMediaIdx(idx)}
                          style={{ width: 60, height: 44, flexShrink: 0, borderRadius: "var(--radius-sm)", border: idx === modalMediaIdx ? "2px solid #a3e635" : "2px solid rgba(255,255,255,0.18)", overflow: "hidden", cursor: "pointer", opacity: idx === modalMediaIdx ? 1 : 0.55, transition: "border-color 0.2s, opacity 0.2s" }}
                        >
                          {item.t === "img" ? (
                            <img src={item.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            <div style={{ width: "100%", height: "100%", background: "#1a2534", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              <i className="pi pi-play-circle" style={{ color: "#60a5fa", fontSize: "1.1rem" }} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ height: 200, background: "linear-gradient(135deg, var(--green-50), var(--green-100))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <i className="pi pi-file-edit" style={{ fontSize: "3.5rem", color: "var(--green-300)" }} />
                </div>
              )}
              {/* ── content ── */}
              <div style={{ padding: "1.75rem 2rem", overflowY: "auto", flex: 1 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                     {/* {imgs.length > 0 && <Tag value={`${imgs.length}  photo${imgs.length > 1 ? "s" : ""}`} icon="pi pi-image" severity="success" rounded />}
                     {vids.length > 0 && <Tag value={`${vids.length}  video${vids.length > 1 ? "s" : ""}`} icon="pi pi-video" severity="info" rounded />} */}
                  </div> 
                  <button
                    onClick={() => setSelected(null)}
                    style={{ background: "var(--slate-100)", border: "none", borderRadius: "50%", width: 34, height: 34, cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--slate-600)", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "var(--slate-200)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "var(--slate-100)")}
                    aria-label="Close"
                  ><i className="pi pi-times" /></button>
                </div>
                <h2 style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--slate-900)", margin: "0 0 0.75rem", lineHeight: 1.25, letterSpacing: "-0.025em" }}>
                  {selected.title || "Untitled"}
                </h2>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1.25rem" }}>
                  {selected.created_at && (
                    <span style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8rem", color: "var(--slate-400)", fontWeight: 500 }}>
                      <i className="pi pi-calendar" style={{ fontSize: "0.75rem" }} />
                      {new Date(selected.created_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
                    </span>
                  )}
                </div>
                {selected.description && (
                  <p style={{ fontSize: "0.95rem", color: "var(--slate-600)", lineHeight: 1.8, margin: 0, whiteSpace: "pre-wrap" }}>
                    {selected.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
