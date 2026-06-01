"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Toast } from "primereact/toast";
import { loginUser } from "@/api/authApi";
import { isAuthenticated, saveAuth } from "@/lib/auth";

const FEATURES = [
  { icon: "pi-th-large",  label: "Dashboard",  desc: "Full admin control center"   },
  { icon: "pi-users",     label: "Users",       desc: "Manage roles & permissions"  },
  { icon: "pi-file-edit", label: "Content",     desc: "Create & publish posts"      },
  { icon: "pi-chart-bar", label: "Analytics",   desc: "Real-time site insights"     },
];

export default function LoginPage() {
  const router = useRouter();
  const toast  = useRef<Toast>(null);

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [focused,  setFocused]  = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated()) router.replace("/dashboard");
  }, [router]);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email || !password) {
      toast.current?.show({ severity: "warn", summary: "Required", detail: "Please fill in all fields.", life: 3000 });
      return;
    }
    try {
      setLoading(true);
      const auth = await loginUser(email, password);
      saveAuth(auth);
      toast.current?.show({ severity: "success", summary: "Welcome back!", detail: "Redirecting…", life: 2000 });
      setTimeout(() => router.push("/dashboard"), 800);
    } catch {
      toast.current?.show({ severity: "error", summary: "Login failed", detail: "Invalid email or password.", life: 4000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .login-page { min-height: 100vh; display: flex; }

        /* LEFT PANEL */
        .login-left {
          width: 46%;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          background: linear-gradient(158deg, #040c05 0%, #0a1f0b 50%, #152e0f 100%);
          padding: 2.75rem 3rem;
          position: relative;
          overflow: hidden;
        }

        /* RIGHT PANEL */
        .login-right {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(145deg, #eef6e4 0%, #f6fbf0 45%, #ffffff 100%);
          padding: 2rem 1.5rem;
          position: relative;
          min-height: 100vh;
        }

        /* FORM CARD */
        .login-card {
          width: 100%;
          max-width: 460px;
          background: #fff;
          border-radius: 24px;
          border: 1px solid rgba(108,186,20,0.16);
          box-shadow: 0 24px 64px rgba(0,0,0,0.09), 0 4px 16px rgba(108,186,20,0.07);
          overflow: hidden;
          position: relative;
          z-index: 1;
        }

        .login-card-body   { padding: 2.75rem 2.75rem 2rem; }
        .login-card-footer { padding: 1.25rem 2.75rem; background: #f8fafb; border-top: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between; }

        /* INPUT WRAPPER */
        .login-field {
          display: flex;
          align-items: center;
          border-radius: 12px;
          border: 1.5px solid #e2e8f0;
          background: #f8fafc;
          overflow: hidden;
          transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
        }
        .login-field.focused {
          border-color: #6cba14;
          background: rgba(108,186,20,0.04);
          box-shadow: 0 0 0 3.5px rgba(108,186,20,0.11);
        }
        .login-field input {
          flex: 1;
          border: none;
          background: transparent;
          outline: none;
          padding: 0.9rem 0.75rem 0.9rem 0;
          font-size: 0.925rem;
          color: #1e293b;
          font-family: inherit;
        }
        .login-field input::placeholder { color: #94a3b8; }
        .login-field-icon {
          padding: 0 0.9rem;
          display: flex;
          align-items: center;
          color: #94a3b8;
          font-size: 0.9rem;
          transition: color 0.18s;
        }
        .login-field.focused .login-field-icon { color: #6cba14; }

        /* SUBMIT BUTTON */
        .login-btn {
          width: 100%;
          padding: 1rem;
          background: linear-gradient(135deg, #5dab11 0%, #79d115 100%);
          border: none;
          border-radius: 13px;
          color: white;
          font-size: 0.975rem;
          font-weight: 800;
          font-family: inherit;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          box-shadow: 0 8px 24px rgba(108,186,20,0.36);
          transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
          letter-spacing: -0.01em;
        }
        .login-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 14px 36px rgba(108,186,20,0.48);
          background: linear-gradient(135deg, #5dab11 0%, #8ae01e 100%);
        }
        .login-btn:active:not(:disabled) { transform: translateY(0); }
        .login-btn:disabled { background: #cbd5e1; box-shadow: none; cursor: not-allowed; }

        /* BACK LINK */
        .login-back { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; font-weight: 600; color: #94a3b8; text-decoration: none; transition: color 0.15s; }
        .login-back:hover { color: #5dab11; }

        /* RESPONSIVE — hide left panel on small screens */
        @media (max-width: 1023px) {
          .login-left { display: none !important; }
          .login-right { padding: 2rem 1rem; }
          .login-card-body { padding: 2.25rem 1.75rem 1.75rem; }
          .login-card-footer { padding: 1.125rem 1.75rem; }
        }
        @media (max-width: 480px) {
          .login-right { padding: 1.25rem 0.75rem; align-items: flex-start; padding-top: 3.5rem; }
          .login-card { border-radius: 18px; }
          .login-card-body { padding: 2rem 1.5rem 1.5rem; }
          .login-card-footer { padding: 1rem 1.5rem; flex-direction: column; gap: 0.75rem; }
        }
      `}</style>

      <div className="login-page">
        <Toast ref={toast} />

        {/* ════════════════════════
            LEFT — branding
        ════════════════════════ */}
        <div className="login-left">
          {/* Grid texture */}
          <div style={{ position:"absolute",inset:0,pointerEvents:"none", backgroundImage:"linear-gradient(rgba(255,255,255,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.02) 1px,transparent 1px)", backgroundSize:"44px 44px" }} />

          {/* Ambient orbs */}
          <div style={{ position:"absolute",width:520,height:520,top:-210,right:-160,borderRadius:"50%",background:"radial-gradient(circle,rgba(108,186,20,0.14) 0%,transparent 65%)",pointerEvents:"none" }} />
          <div style={{ position:"absolute",width:380,height:380,bottom:-130,left:-90,borderRadius:"50%",background:"radial-gradient(circle,rgba(20,90,10,0.2) 0%,transparent 65%)",pointerEvents:"none" }} />
          <div style={{ position:"absolute",width:180,height:180,top:"42%",left:"18%",borderRadius:"50%",background:"radial-gradient(circle,rgba(163,230,53,0.06) 0%,transparent 65%)",pointerEvents:"none" }} />

          {/* Logo */}
          <div style={{ position:"relative",zIndex:1,display:"flex",alignItems:"center",gap:"0.8rem" }}>
            <div style={{ width:44,height:44,borderRadius:12,background:"rgba(108,186,20,0.16)",border:"1px solid rgba(108,186,20,0.28)",display:"flex",alignItems:"center",justifyContent:"center" }}>
              <img src="/Logo_PNG_transparent white.png" alt="" style={{ width:27,height:27,objectFit:"contain" }} />
            </div>
            <div>
              <p style={{ margin:0,color:"white",fontWeight:800,fontSize:"0.97rem",letterSpacing:"-0.02em",lineHeight:1.2 }}>Framtidstaget</p>
              <p style={{ margin:0,color:"rgba(255,255,255,0.28)",fontSize:"0.62rem",fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase" }}>Admin Portal</p>
            </div>
          </div>

          {/* Copy */}
          <div style={{ flex:1,display:"flex",flexDirection:"column",justifyContent:"center",position:"relative",zIndex:1,paddingTop:"0.5rem" }}>

            {/* Online pill */}
            <div style={{ display:"inline-flex",alignItems:"center",gap:"0.5rem",background:"rgba(108,186,20,0.1)",border:"1px solid rgba(108,186,20,0.22)",borderRadius:"999px",padding:"0.3rem 0.9rem",marginBottom:"1.75rem",width:"fit-content" }}>
              <span style={{ width:7,height:7,borderRadius:"50%",background:"#6cba14",boxShadow:"0 0 7px rgba(108,186,20,0.9)",display:"inline-block" }} />
              <span style={{ fontSize:"0.67rem",fontWeight:700,color:"#a3e635",letterSpacing:"0.07em",textTransform:"uppercase" }}>Secure Access</span>
            </div>

            <h1 style={{ color:"white",fontWeight:900,fontSize:"clamp(1.85rem,2.6vw,2.85rem)",letterSpacing:"-0.045em",lineHeight:1.07,margin:"0 0 1.1rem" }}>
              Welcome back to<br />
              <span style={{ background:"linear-gradient(90deg,#a3e635 0%,#6cba14 50%,#c5eb81 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",backgroundClip:"text" }}>
                your dashboard
              </span>
            </h1>

            <p style={{ color:"rgba(255,255,255,0.38)",fontSize:"0.88rem",lineHeight:1.82,margin:"0 0 2.25rem",maxWidth:340 }}>
              Sign in to manage content, users, and site settings from one powerful control centre.
            </p>

            {/* 2×2 feature grid */}
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.625rem",marginBottom:"1.75rem" }}>
              {FEATURES.map(({ icon, label, desc }) => (
                <div key={label} style={{ background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"0.9rem" }}>
                  <div style={{ width:32,height:32,borderRadius:8,background:"rgba(108,186,20,0.15)",border:"1px solid rgba(108,186,20,0.22)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:"0.65rem" }}>
                    <i className={`pi ${icon}`} style={{ fontSize:"0.82rem",color:"#90d630" }} />
                  </div>
                  <p style={{ margin:"0 0 0.2rem",color:"rgba(255,255,255,0.82)",fontSize:"0.82rem",fontWeight:700,lineHeight:1.3 }}>{label}</p>
                  <p style={{ margin:0,color:"rgba(255,255,255,0.27)",fontSize:"0.68rem",lineHeight:1.4 }}>{desc}</p>
                </div>
              ))}
            </div>

            {/* Stats strip */}
            <div style={{ display:"flex",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,overflow:"hidden" }}>
              {[{v:"27+",l:"Years"},{v:"20",l:"Staff"},{v:"170+",l:"Youth/yr"}].map(({ v, l }, i, arr) => (
                <div key={l} style={{ flex:1,textAlign:"center",padding:"0.875rem 0",borderRight:i<arr.length-1?"1px solid rgba(255,255,255,0.06)":"none" }}>
                  <p style={{ margin:"0 0 0.2rem",fontSize:"1.3rem",fontWeight:900,color:"#a3e635",letterSpacing:"-0.04em",lineHeight:1 }}>{v}</p>
                  <p style={{ margin:0,fontSize:"0.6rem",color:"rgba(255,255,255,0.27)",fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em" }}>{l}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* ════════════════════════
            RIGHT — form
        ════════════════════════ */}
        <div className="login-right">
          {/* BG glow */}
          <div style={{ position:"absolute",inset:0,background:"radial-gradient(ellipse at 50% 45%,rgba(108,186,20,0.08) 0%,transparent 60%)",pointerEvents:"none" }} />

          <div className="login-card">
            {/* Accent bar */}
            <div style={{ height:4,background:"linear-gradient(90deg,#5dab11,#a3e635,#5dab11)" }} />

            <div className="login-card-body">

              {/* Brand row — shown on mobile too */}
              <div style={{ display:"flex",alignItems:"center",gap:"0.9rem",marginBottom:"2.25rem" }}>
                <div style={{ width:50,height:50,borderRadius:14,background:"linear-gradient(135deg,#5dab11,#79d115)",boxShadow:"0 6px 20px rgba(108,186,20,0.32)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                  <i className="pi pi-lock" style={{ fontSize:"1.2rem",color:"white" }} />
                </div>
                <div>
                  <p style={{ margin:0,fontSize:"0.63rem",fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:"0.1em" }}>Secure Login</p>
                  <p style={{ margin:0,fontSize:"0.92rem",fontWeight:800,color:"#0f172a" }}>Framtidstaget Admin</p>
                </div>
              </div>

              {/* Heading */}
              <div style={{ marginBottom:"1.75rem" }}>
                <h2 style={{ fontSize:"1.65rem",fontWeight:900,color:"#0f172a",letterSpacing:"-0.045em",margin:"0 0 0.4rem",lineHeight:1.12 }}>
                  Sign in to continue
                </h2>
                <p style={{ color:"#94a3b8",fontSize:"0.88rem",margin:0,lineHeight:1.65 }}>
                  Enter your credentials to access the admin panel.
                </p>
              </div>

              {/* Divider */}
              <div style={{ height:1,background:"linear-gradient(90deg,transparent,#e2e8f0,transparent)",marginBottom:"1.75rem" }} />

              {/* Form */}
              <form onSubmit={handleSubmit} style={{ display:"flex",flexDirection:"column",gap:"1.2rem" }}>

                {/* Email */}
                <div>
                  <label style={{ display:"block",fontSize:"0.7rem",fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:"0.5rem" }}>
                    Email Address
                  </label>
                  <div className={`login-field${focused === "email" ? " focused" : ""}`}>
                    <span className="login-field-icon"><i className="pi pi-envelope" /></span>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      onFocus={() => setFocused("email")}
                      onBlur={() => setFocused(null)}
                      placeholder="admin@framtidstaget.se"
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label style={{ display:"block",fontSize:"0.7rem",fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:"0.5rem" }}>
                    Password
                  </label>
                  <div className={`login-field${focused === "password" ? " focused" : ""}`}>
                    <span className="login-field-icon"><i className="pi pi-key" /></span>
                    <input
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onFocus={() => setFocused("password")}
                      onBlur={() => setFocused(null)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(v => !v)}
                      style={{ padding:"0 0.9rem",background:"none",border:"none",cursor:"pointer",color:"#94a3b8",display:"flex",alignItems:"center",transition:"color 0.15s",flexShrink:0 }}
                      onMouseEnter={e => (e.currentTarget.style.color = "#5dab11")}
                      onMouseLeave={e => (e.currentTarget.style.color = "#94a3b8")}
                    >
                      <i className={`pi ${showPass ? "pi-eye-slash" : "pi-eye"}`} style={{ fontSize:"0.875rem" }} />
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <button type="submit" disabled={loading} className="login-btn" style={{ marginTop:"0.375rem" }}>
                  {loading ? (
                    <><i className="pi pi-spin pi-spinner" style={{ fontSize:"0.9rem" }} /> Signing in…</>
                  ) : (
                    <><i className="pi pi-sign-in" style={{ fontSize:"0.9rem" }} /> Sign in to Dashboard</>
                  )}
                </button>
              </form>
            </div>

            {/* Card footer */}
            <div className="login-card-footer">
              <Link href="/" className="login-back">
                <i className="pi pi-arrow-left" style={{ fontSize:"0.68rem" }} />
                Back to site
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
