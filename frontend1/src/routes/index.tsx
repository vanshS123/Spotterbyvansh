import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const [scrolled, setScrolled] = useState(0);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <main className="relative bg-background text-foreground overflow-x-hidden">
      {/* NAV */}
      <header className="fixed top-0 inset-x-0 z-50 px-6 md:px-10 py-5 flex items-center justify-between mix-blend-difference text-white">
        <a href="#top" className="flex items-end gap-2.5 font-display text-xl tracking-tight">
          <span className="inline-block w-2 h-2 rounded-full bg-accent pulse-dot mb-1.5" />
          <span>Spotter</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-60 mb-1">by Vansh</span>
        </a>
        <nav className="hidden md:flex items-center gap-8 text-xs uppercase tracking-[0.2em]">
          <a href="#story" className="hover:text-accent transition">Why</a>
          <a href="#how" className="hover:text-accent transition">How it works</a>
          <a href="#rules" className="hover:text-accent transition">Compliance</a>
          <a href="#faq" className="hover:text-accent transition">FAQ</a>
        </nav>
        <a
          href="/login"
          className="font-mono text-[11px] uppercase tracking-[0.18em] border border-white/40 px-4 py-2 rounded-full hover:bg-white hover:text-black transition"
        >
          Plan a Trip →
        </a>
      </header>

      {/* HERO with video */}
      <section className="relative h-[100svh] w-full overflow-hidden">
        <video
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster=""
          style={{ transform: `scale(${1 + scrolled * 0.0004}) translateY(${scrolled * 0.2}px)` }}
        >
          <source src="/hero-bg.mp4" type="video/mp4" />
        </video>
        {/* Cinematic gradient + vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/90" />
        <div className="absolute inset-0 grain" />

        {/* Top label */}
        <div className="absolute top-28 inset-x-0 flex justify-center text-[10px] md:text-xs uppercase tracking-[0.4em] text-white/70 reveal">
          <span className="px-4 py-1.5 border border-white/20 rounded-full backdrop-blur-sm font-mono">
            Spotter · by Vansh · FMCSA 70/8 ready
          </span>
        </div>

        {/* CENTER HERO TEXT */}
        <div className="relative z-10 h-full flex flex-col items-center justify-center px-6 text-center">
          <h1 className="font-display text-white text-balance leading-[0.92] text-[15vw] md:text-[8.5vw] reveal tracking-tight">
            Drive the road.
            <br />
            <span className="italic font-light text-accent">We'll handle the paperwork.</span>
          </h1>
          <p className="mt-8 max-w-xl text-white/80 text-base md:text-lg text-balance reveal leading-relaxed" style={{ animationDelay: "0.25s" }}>
            Spotter plans your route, schedules every rest and fuel stop, and
            auto-draws your daily ELD logs — so you can focus on what's outside the windshield.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 reveal" style={{ animationDelay: "0.45s" }}>
            <a
              href="/login"
              className="group inline-flex items-center justify-center gap-3 bg-accent text-accent-foreground font-medium px-7 py-4 rounded-full hover:bg-white transition-all shadow-2xl shadow-accent/20"
            >
              Plan my trip — free
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </a>
            <a
              href="#how"
              className="inline-flex items-center justify-center gap-2 text-white/90 px-7 py-4 rounded-full border border-white/25 hover:bg-white/10 transition backdrop-blur-sm"
            >
              See a 60-second demo
            </a>
          </div>

          <div className="mt-10 flex items-center gap-6 text-[11px] uppercase tracking-[0.25em] text-white/60 font-mono reveal" style={{ animationDelay: "0.65s" }}>
            {/* <span className="flex items-center gap-2"><Check /> No login</span> */}
            <span className="flex items-center gap-2"><Check /> No card</span>
            <span className="flex items-center gap-2"><Check /> Free map</span>
          </div>
        </div>

        {/* Bottom HUD */}
        <div className="absolute bottom-0 inset-x-0 px-6 md:px-10 pb-8 flex items-end justify-between text-white/70 text-[11px] font-mono uppercase tracking-[0.2em]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent pulse-dot" />
            Spotter v1.0 · Powered by OpenStreetMap
          </div>
          <div className="hidden md:block">Built by Vansh · For drivers, not desks</div>
          <div className="flex items-center gap-2">
            scroll
            <span className="inline-block w-px h-8 bg-white/40 animate-pulse" />
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-border py-6 overflow-hidden bg-background">
        <div className="flex marquee whitespace-nowrap font-display text-3xl md:text-5xl italic text-muted-foreground">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-12 px-8 shrink-0">
              <span>Route</span><Dot /><span className="text-accent not-italic font-light">Rest</span><Dot />
              <span>Refuel</span><Dot /><span className="not-italic font-light">Pickup</span><Dot />
              <span className="text-accent">Drive</span><Dot /><span>On-Duty</span><Dot />
              <span className="italic">Sleeper</span><Dot /><span>Off-Duty</span><Dot />
            </div>
          ))}
        </div>
      </section>

      {/* STORY — chapters */}
      <section id="story" className="relative px-6 md:px-12 py-32 md:py-48 max-w-6xl mx-auto">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Chapter 01 — Why Spotter</p>
        <h2 className="font-display text-5xl md:text-7xl leading-[1.05] text-balance max-w-4xl">
          A trip is more than <span className="italic text-accent">two pins</span> on a map.
        </h2>
        <p className="mt-8 max-w-2xl text-lg text-muted-foreground leading-relaxed">
          It's eleven hours behind the wheel. Fourteen on duty. A thirty-minute break
          you can't skip. Ten hours in the bunk. A thousand miles between fuel stops.
          And a logbook that has to match every minute of it — or the load doesn't roll.
        </p>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
          Spotter does the math for you. You tell it where you are, where the freight is,
          and where it's going. It hands you back a routed map, every stop marked, and a
          stack of daily logs already drawn — inspection-ready.
        </p>

        <div className="mt-20 grid md:grid-cols-3 gap-px bg-border">
          {[
            { k: "70", l: "hours / 8 days", s: "Your cycle limit" },
            { k: "11", l: "driving max", s: "Per shift" },
            { k: "14", l: "on-duty window", s: "Clock starts at pickup" },
          ].map((s) => (
            <div key={s.k} className="bg-background p-10">
              <div className="font-display text-7xl text-accent">{s.k}</div>
              <div className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{s.l}</div>
              <div className="mt-3 text-sm text-muted-foreground/80">{s.s}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative px-6 md:px-12 py-32 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Chapter 02 — How Spotter works</p>
          <h2 className="font-display text-5xl md:text-7xl leading-[1.05] text-balance max-w-4xl">
            Four inputs.<br />
            <span className="italic text-accent font-light">A complete compliance picture.</span>
          </h2>

          <div className="mt-20 grid md:grid-cols-2 gap-12 lg:gap-20 items-start">
            <ol className="space-y-10">
              {[
                ["Current location", "Where you and the truck are right now. Spotter starts the clock here."],
                ["Pickup", "We block 1 hour on-duty for loading — and route you the fastest legal way to the dock."],
                ["Dropoff", "Another hour at the receiver, planned into your day automatically."],
                ["Cycle used (hrs)", "Tell us what's already on your 70. We'll respect it down to the minute."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-6 group">
                  <span className="font-mono text-sm text-accent mt-1 w-8">0{i + 1}</span>
                  <div className="flex-1 border-b border-border pb-8 group-hover:border-accent transition-colors">
                    <h3 className="font-display text-2xl md:text-3xl">{t}</h3>
                    <p className="mt-2 text-muted-foreground">{d}</p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Mock ELD sheet */}
            <div className="sticky top-24">
              <div className="bg-[oklch(0.97_0.02_80)] text-[oklch(0.1_0.01_60)] rounded-sm shadow-2xl p-6 font-mono text-[10px] rotate-[-1deg] hover:rotate-0 transition-transform duration-700">
                <div className="flex justify-between border-b border-black/40 pb-2">
                  <span>DRIVER'S DAILY LOG</span>
                  <span>24 HRS</span>
                </div>
                <EldGrid />
                <div className="mt-3 flex justify-between text-[9px] opacity-70">
                  <span>Total miles: 612</span>
                  <span>Carrier: ACME LOGISTICS</span>
                </div>
              </div>
              <p className="mt-4 text-center text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground">
                Auto-drawn for every day of the trip
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* RULES */}
      <section id="rules" className="px-6 md:px-12 py-32 border-t border-border bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Chapter 03 — The rules we honor</p>
          <h2 className="font-display text-5xl md:text-7xl leading-[1.05] text-balance">
            Built around the way you actually <span className="italic text-accent">drive.</span>
          </h2>
          <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-border">
            {[
              ["Property-carrying", "70 hrs / 8 days schedule, baked in."],
              ["Fueling", "Stops scheduled every 1,000 miles."],
              ["Pickup / Dropoff", "1 hour on-duty at each end."],
              ["Clear conditions", "Standard weather, no adverse-driving exception."],
            ].map(([t, d]) => (
              <div key={t} className="bg-background p-8 hover:bg-muted transition-colors">
                <div className="w-8 h-px bg-accent mb-6" />
                <h3 className="font-display text-xl">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="px-6 md:px-12 py-32 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Chapter 04 — Questions, answered</p>
          <h2 className="font-display text-5xl md:text-6xl leading-[1.05] text-balance">
            The fine print, <span className="italic text-accent">in plain English.</span>
          </h2>
          <div className="mt-16 divide-y divide-border border-y border-border">
            {[
              ["Do I need an account?", "No. Open Spotter, type three locations, get your route and logs. Nothing to sign up for."],
              ["Is the map really free?", "Yes — we route on OpenStreetMap data. No API keys, no surprise bills."],
              ["Can I print the ELD logs?", "Every daily log is a clean SVG. Print, screenshot, or save to PDF — inspector-ready."],
              ["What if my trip is longer than a day?", "Spotter draws a separate log sheet for every 24-hour window, with rests and sleeper time already filled in."],
              ["Who made this?", "Vansh — built Spotter to make HOS compliance feel less like homework."],
            ].map(([q, a]) => (
              <details key={q} className="group py-6">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-6">
                  <span className="font-display text-xl md:text-2xl">{q}</span>
                  <span className="font-mono text-accent text-2xl transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 text-muted-foreground leading-relaxed max-w-2xl">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="start" className="relative px-6 py-40 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-background to-muted" />
        <div className="relative max-w-3xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Chapter 05 — Roll out</p>
          <h2 className="font-display text-6xl md:text-8xl leading-[0.95] text-balance">
            Plot it.<br /><span className="italic text-accent font-light">Drive it.</span><br />Log it.
          </h2>
          <p className="mt-8 text-muted-foreground max-w-lg mx-auto text-lg">
            One short form. A live map with every rest and fuel stop marked.
            A stack of daily logs, drawn and ready before you turn the key.
          </p>
          <a
            href="/login"
            className="mt-12 inline-flex items-center gap-3 bg-accent text-accent-foreground font-medium px-8 py-5 rounded-full hover:bg-foreground hover:text-background transition-all group shadow-2xl shadow-accent/20"
          >
            Start your trip with Spotter
            <span className="transition-transform group-hover:translate-x-1">→</span>
          </a>
          <p className="mt-6 text-xs font-mono uppercase tracking-[0.25em] text-muted-foreground">
            Free · Easy To Use · Built by Vansh
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 md:px-12 py-12 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          Spotter © {new Date().getFullYear()} · by Vansh
        </div>
        <div>Drawn for the long haul.</div>
      </footer>
    </main>
  );
}

function Dot() {
  return <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent/60" />;
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="w-3 h-3 text-accent" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M4 12l5 5L20 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EldGrid() {
  // four duty status rows, 24 columns
  const rows = ["OFF", "SB", "D", "ON"];
  // simple sample path: OFF 0-6, SB 6-7, D 7-13, ON 13-14, D 14-18, OFF 18-24
  const segments = [
    { row: 0, from: 0, to: 6 },
    { row: 1, from: 6, to: 7 },
    { row: 2, from: 7, to: 13 },
    { row: 3, from: 13, to: 14 },
    { row: 2, from: 14, to: 18 },
    { row: 0, from: 18, to: 24 },
  ];
  const W = 360, H = 110, padL = 30, rowH = H / 4;
  const xAt = (h: number) => padL + (h / 24) * (W - padL);

  return (
    <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full mt-3">
      {/* hour ticks */}
      {Array.from({ length: 25 }).map((_, i) => (
        <line key={i} x1={xAt(i)} y1={0} x2={xAt(i)} y2={H} stroke="currentColor" strokeWidth={i % 6 === 0 ? 0.7 : 0.25} opacity={0.5} />
      ))}
      {/* row lines + labels */}
      {rows.map((r, i) => (
        <g key={r}>
          <line x1={padL} y1={i * rowH} x2={W} y2={i * rowH} stroke="currentColor" strokeWidth={0.5} opacity={0.6} />
          <text x={4} y={i * rowH + rowH / 2 + 3} fontSize={7} fill="currentColor">{r}</text>
        </g>
      ))}
      <line x1={padL} y1={H} x2={W} y2={H} stroke="currentColor" strokeWidth={0.5} opacity={0.6} />

      {/* duty path */}
      {segments.map((s, i) => {
        const y = s.row * rowH + rowH / 2;
        const prev = segments[i - 1];
        const prevY = prev ? prev.row * rowH + rowH / 2 : y;
        return (
          <g key={i}>
            {prev && <line x1={xAt(s.from)} y1={prevY} x2={xAt(s.from)} y2={y} stroke="oklch(0.55 0.2 30)" strokeWidth={1.5} />}
            <line x1={xAt(s.from)} y1={y} x2={xAt(s.to)} y2={y} stroke="oklch(0.55 0.2 30)" strokeWidth={1.5} />
          </g>
        );
      })}
      {/* hour numbers */}
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={xAt(h)} y={H + 10} fontSize={6} textAnchor="middle" fill="currentColor" opacity={0.7}>
          {h === 0 ? "M" : h === 12 ? "N" : h}
        </text>
      ))}
    </svg>
  );
}
