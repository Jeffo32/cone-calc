import { useState, useEffect, useRef, useCallback } from "react";

function AnimatedNumber({ value, decimals = 0 }) {
  const displayRef = useRef(0);
  const [, forceRender] = useState(0);
  const rafRef = useRef(null);
  const targetRef = useRef(value);

  useEffect(() => {
    targetRef.current = value;
    cancelAnimationFrame(rafRef.current);
    const tick = () => {
      const diff = targetRef.current - displayRef.current;
      if (Math.abs(diff) < 0.5) {
        displayRef.current = targetRef.current;
        forceRender(n => n + 1);
        return;
      }
      displayRef.current += diff * 0.18;
      forceRender(n => n + 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value]);

  return <span>{displayRef.current.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>;
}

function Slider({ label, value, min, max, step = 1, onChange, unit = "", color = "#7bc67e" }) {
  const trackRef = useRef(null);
  const dragging = useRef(false);

  const pct = ((value - min) / (max - min)) * 100;

  const getValueFromEvent = useCallback((e) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    const stepped = Math.round(raw / step) * step;
    return Math.max(min, Math.min(max, stepped));
  }, [min, max, step]);

  const onDown = useCallback((e) => {
    e.preventDefault();
    dragging.current = true;
    const val = getValueFromEvent(e);
    if (val !== undefined) onChange(val);

    const onMove = (e) => {
      if (!dragging.current) return;
      e.preventDefault();
      const val = getValueFromEvent(e);
      if (val !== undefined) onChange(val);
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
    window.addEventListener("mousemove", onMove, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
  }, [getValueFromEvent, onChange]);

  return (
    <div style={{ marginBottom: 22, userSelect: "none" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7a9a7a", textTransform: "uppercase", letterSpacing: 2 }}>{label}</span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, color: "#d4f0d4", fontWeight: 600 }}>{value}{unit}</span>
      </div>
      <div
        ref={trackRef}
        onMouseDown={onDown}
        onTouchStart={onDown}
        style={{ position: "relative", height: 20, cursor: "pointer", display: "flex", alignItems: "center" }}
      >
        {/* Track background */}
        <div style={{ position: "absolute", left: 0, right: 0, height: 4, borderRadius: 2, background: "#1a2e1a" }} />
        {/* Track fill */}
        <div style={{ position: "absolute", left: 0, width: `${pct}%`, height: 4, borderRadius: 2, background: `linear-gradient(to right, ${color}88, ${color})` }} />
        {/* Thumb */}
        <div style={{
          position: "absolute",
          left: `${pct}%`,
          transform: "translateX(-50%)",
          width: 16, height: 16,
          borderRadius: "50%",
          background: color,
          border: "2px solid #060e06",
          boxShadow: `0 0 8px ${color}99`,
          transition: "box-shadow 0.1s",
        }} />
      </div>
    </div>
  );
}

function SmokeBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);

    const ZONE = H * 0.55; // smoke dies by 55% down screen

    const particles = Array.from({ length: 35 }, () => makeParticle(W, H));

    function makeParticle(W, H) {
      return {
        x: Math.random() * W,
        y: -Math.random() * H * 0.3,
        r: 50 + Math.random() * 120,
        vx: (Math.random() - 0.5) * 0.25,
        vy: 0.1 + Math.random() * 0.25,
        alpha: 0,
        targetAlpha: 0.04 + Math.random() * 0.07,
        life: 0,
        maxLife: 400 + Math.random() * 400,
      };
    }

    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      particles.forEach((p, i) => {
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.r += 0.1;

        if (p.alpha < p.targetAlpha) p.alpha += 0.0006;
        if (p.life > p.maxLife * 0.65) p.alpha -= 0.0008;

        // fade out based on vertical position (0% opacity at ZONE)
        const posFade = Math.max(0, 1 - p.y / ZONE);
        const finalAlpha = p.alpha * posFade;

        if (p.life > p.maxLife || p.y > ZONE + p.r) {
          particles[i] = makeParticle(W, H);
          return;
        }

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(140,200,140,${finalAlpha})`);
        grad.addColorStop(1, `rgba(60,120,60,0)`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} style={{
      position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
      pointerEvents: "none", zIndex: 0,
    }} />
  );
}

const ERA_OPTIONS = [
  { value: "experimental", label: "🌱 Experimental", desc: "Just started", perDay: 1 },
  { value: "casual", label: "🍃 Casual", desc: "Weekend warrior", perDay: 2 },
  { value: "regular", label: "🔥 Regular", desc: "Most days", perDay: 4 },
  { value: "heavy", label: "💨 Heavy", desc: "Daily session", perDay: 7 },
  { value: "chronic", label: "☁️ Chronic", desc: "All day every day", perDay: 15 },
];

export default function App() {
  const [age, setAge] = useState(25);
  const [startAge, setStartAge] = useState(17);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [frequency, setFrequency] = useState("regular");

  const yearsSmoked = Math.max(0, age - startAge);
  const totalDays = yearsSmoked * 365.25;
  const activeDays = totalDays * (daysPerWeek / 7);
  const selectedEra = ERA_OPTIONS.find(e => e.value === frequency);
  const conesPerDay = selectedEra?.perDay ?? 4;
  const totalCones = Math.round(activeDays * conesPerDay);

  const gramsPerCone = 0.3;
  const totalGrams = totalCones * gramsPerCone;
  const totalOunces = totalGrams / 28.35;
  const totalQPs = totalOunces / 4;
  const moneySpent = totalGrams * 12;
  const hoursStoned = totalCones * 2.5;
  const daysDazed = hoursStoned / 24;

  const getVerdict = () => {
    if (totalCones < 500) return { text: "A curious dabbler at best.", color: "#7bc67e" };
    if (totalCones < 2000) return { text: "Veteran status. Knows the vibe.", color: "#a8d870" };
    if (totalCones < 5000) return { text: "A seasoned lung architect.", color: "#d4c84a" };
    if (totalCones < 15000) return { text: "Genuinely impressive commitment.", color: "#e0944a" };
    return { text: "An absolute cone goblin. Legend.", color: "#e05a4a" };
  };
  const verdict = getVerdict();

  const statCards = [
    { label: "Grams burned", val: totalGrams, dec: 0, icon: "⚖️" },
    { label: "Ounces", val: totalOunces, dec: 1, icon: "📦" },
    { label: "Quarter Pounds", val: totalQPs, dec: 2, icon: "🧱" },
    { label: "$ Spent (AUD est.)", val: moneySpent, dec: 0, icon: "💸" },
    { label: "Hours stoned", val: hoursStoned, dec: 0, icon: "⏳" },
    { label: "Days glazed over", val: daysDazed, dec: 1, icon: "😶‍🌫️" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#060e06", padding: "40px 20px", fontFamily: "'DM Sans', sans-serif", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { display: none; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .fade-up { animation: fadeUp 0.5s ease both; }
        @keyframes pulseGlow {
          0%,100% { box-shadow: 0 0 20px rgba(123,198,126,0.15); }
          50% { box-shadow: 0 0 40px rgba(123,198,126,0.35); }
        }
      `}</style>

      <SmokeBackground />
      <div style={{ width: "100%", maxWidth: 820, margin: "0 auto", position: "relative", zIndex: 1 }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", letterSpacing: 4, textTransform: "uppercase", marginBottom: 12 }}>The Definitive</div>
          <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(48px, 10vw, 88px)", color: "#d4f0d4", margin: 0, lineHeight: 0.95, letterSpacing: 2 }}>
            CONE<br /><span style={{ color: "#7bc67e" }}>CALCULATOR</span>
          </h1>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#3a6a3a", marginTop: 12, letterSpacing: 1 }}>for your mate. obviously.</div>
          <div style={{ width: 40, height: 1, background: "#7bc67e", margin: "16px auto 0" }} />
        </div>

        {/* Main Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20, marginBottom: 20 }}>

          {/* Controls */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid #0e2a0e", borderRadius: 16, padding: 28 }}>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", letterSpacing: 3, textTransform: "uppercase", marginBottom: 24 }}>Your Mate's Profile</div>

            <Slider label="His age now" value={age} min={16} max={80} onChange={setAge} unit=" yrs" color="#7bc67e" />
            <Slider label="Started smoking at" value={Math.min(startAge, age - 1)} min={10} max={40} onChange={v => setStartAge(Math.min(v, age - 1))} unit=" yrs" color="#a8d870" />
            <Slider label="Days per week he smokes" value={daysPerWeek} min={1} max={7} onChange={setDaysPerWeek} unit=" days" color="#d4c84a" />

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7a9a7a", textTransform: "uppercase", letterSpacing: 2, marginBottom: 10 }}>Session Intensity</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {ERA_OPTIONS.map((opt) => (
                  <button key={opt.value} onClick={() => setFrequency(opt.value)}
                    style={{ padding: "10px 14px", borderRadius: 8, border: frequency === opt.value ? "1px solid #7bc67e" : "1px solid #1a2e1a",
                      background: frequency === opt.value ? "rgba(123,198,126,0.12)" : "transparent",
                      color: frequency === opt.value ? "#d4f0d4" : "#3a6a3a",
                      fontFamily: "'DM Mono', monospace", fontSize: 11, cursor: "pointer", transition: "all 0.2s",
                      display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                    <span>{opt.label}</span>
                    <span style={{ color: frequency === opt.value ? "#7bc67e" : "#2a4a2a", fontSize: 10 }}>{opt.perDay}/day</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: "12px 16px", background: "rgba(123,198,126,0.06)", border: "1px solid rgba(123,198,126,0.15)", borderRadius: 10 }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7a9a7a", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>Years on the bong</div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 20, color: "#7bc67e", fontWeight: 500 }}>
                {yearsSmoked.toFixed(1)} <span style={{ fontSize: 11, color: "#3a6a3a" }}>years</span>
              </div>
            </div>
          </div>

          {/* Result */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ background: "linear-gradient(135deg, rgba(123,198,126,0.1) 0%, rgba(6,14,6,0.9) 100%)", border: "1px solid rgba(123,198,126,0.3)", borderRadius: 16, padding: 28, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", position: "relative", overflow: "hidden", minHeight: 340, animation: "pulseGlow 4s ease-in-out infinite" }}>
              <div style={{ position: "absolute", top: -30, right: -30, width: 100, height: 100, borderRadius: "50%", background: "radial-gradient(circle, rgba(123,198,126,0.15) 0%, transparent 70%)" }} />
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Total Cones Ripped</div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(56px, 12vw, 96px)", color: "#d4f0d4", lineHeight: 1, marginBottom: 4 }}>
                <AnimatedNumber value={totalCones} />
              </div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, color: "#7bc67e", letterSpacing: 3, marginBottom: 20 }}>CONES</div>
              <div style={{ padding: "10px 18px", borderRadius: 8, border: `1px solid ${verdict.color}44`, background: `${verdict.color}11`, marginBottom: 16 }}>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: verdict.color, letterSpacing: 1 }}>{verdict.text}</div>
              </div>
              <div style={{ width: "100%", height: 1, background: "rgba(123,198,126,0.12)", marginBottom: 16 }} />
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#3a6a3a", lineHeight: 1.8 }}>
                {conesPerDay} cones/day · {daysPerWeek} days/wk · {yearsSmoked.toFixed(1)} yrs
              </div>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid #0e2a0e", borderRadius: 16, padding: 28, marginBottom: 20 }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", letterSpacing: 3, textTransform: "uppercase", marginBottom: 20 }}>The Full Damage</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
            {statCards.map((card) => (
              <div key={card.label} style={{ background: "rgba(123,198,126,0.04)", border: "1px solid #0e2a0e", borderRadius: 10, padding: "14px 12px", textAlign: "center" }}>
                <div style={{ fontSize: 20, marginBottom: 8 }}>{card.icon}</div>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: "#d4f0d4", lineHeight: 1, marginBottom: 6 }}>
                  <AnimatedNumber value={card.val} decimals={card.dec} />
                </div>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", textTransform: "uppercase", letterSpacing: 1.5 }}>{card.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Comparisons */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid #0e2a0e", borderRadius: 16, padding: 28, marginBottom: 24 }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#7bc67e", letterSpacing: 3, textTransform: "uppercase", marginBottom: 20 }}>Put It In Perspective</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Sydney to Melbourne drives", val: (hoursStoned / 9), icon: "🚗", unit: "x", desc: "9hr drive" },
              { label: "Feature films watched (stoned)", val: (hoursStoned / 2), icon: "🎬", unit: "x", desc: "avg 2hr film" },
              { label: "Times around the Earth (in steps)", val: (daysDazed * 8000 / 40075), icon: "🌍", unit: "x", desc: "if he paced" },
              { label: "Bongs stacked end-to-end", val: (totalCones * 0.3 / 1000), icon: "📏", unit: "km", desc: "30cm each" },
            ].map((item) => {
              const pct = Math.min((item.val / 1000) * 100, 100);
              return (
                <div key={item.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 14 }}>{item.icon}</span>
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "#8ab88a" }}>{item.label}</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: "#2a4a2a" }}>{item.desc}</span>
                    </div>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, color: "#d4f0d4", fontWeight: 600 }}>
                      <AnimatedNumber value={item.val} decimals={1} />{item.unit}
                    </span>
                  </div>
                  <div style={{ height: 5, background: "#0e2a0e", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(to right, #3a8a3e, #7bc67e)", borderRadius: 3, transition: "width 0.4s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ textAlign: "center", fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#1a3a1a", letterSpacing: 1, paddingBottom: 20 }}>
          for entertainment purposes only · assumes 0.3g per cone · $12/g AUD est.
        </div>
      </div>
    </div>
  );
}
