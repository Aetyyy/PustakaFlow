'use client';

import { useEffect, useRef } from 'react';

export default function ParallaxBackground() {
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const orb1Ref = useRef<HTMLDivElement | null>(null);
  const orb2Ref = useRef<HTMLDivElement | null>(null);
  const orb3Ref = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const waveRef = useRef<SVGSVGElement | null>(null);
  const shapeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;

    let rafId = 0;
    const applyScrollParallax = () => {
      rafId = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      if (gridRef.current) {
        gridRef.current.style.transform = `translate3d(0, ${(p * 120).toFixed(1)}px, 0)`;
      }
      if (orb1Ref.current) {
        orb1Ref.current.style.transform = `translate3d(${(p * 70).toFixed(1)}px, ${(-p * 180).toFixed(1)}px, 0)`;
      }
      if (orb2Ref.current) {
        orb2Ref.current.style.transform = `translate3d(${(-p * 70).toFixed(1)}px, ${(p * 200).toFixed(1)}px, 0)`;
      }
      if (orb3Ref.current) {
        orb3Ref.current.style.transform = `translate3d(${(-p * 55).toFixed(1)}px, ${(-p * 150).toFixed(1)}px, 0)`;
      }
      if (orbitRef.current) {
        orbitRef.current.style.transform = `translate3d(0, ${(-p * 140).toFixed(1)}px, 0) rotate(${(p * 120).toFixed(1)}deg)`;
      }
      if (waveRef.current) {
        waveRef.current.style.transform = `translate3d(${(-p * 45).toFixed(1)}px, ${(p * 95).toFixed(1)}px, 0)`;
      }
      if (shapeRef.current) {
        shapeRef.current.style.transform = `translate3d(0, ${(-p * 160).toFixed(1)}px, 0) rotate(${(p * 75).toFixed(1)}deg)`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(applyScrollParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    applyScrollParallax();

    const onPointerMove = (e: MouseEvent) => {
      if (!spotlightRef.current) return;
      spotlightRef.current.style.background = `radial-gradient(540px circle at ${e.clientX}px ${e.clientY}px, rgba(0, 102, 204, 0.14), transparent 65%)`;
    };
    if (isFinePointer) {
      window.addEventListener('mousemove', onPointerMove, { passive: true });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      if (isFinePointer) {
        window.removeEventListener('mousemove', onPointerMove);
      }
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Desktop-only Cursor Spotlight */}
      <div ref={spotlightRef} className="hidden md:block absolute inset-0" />

      {/* GPU-translated Parallax Grid */}
      <div
        ref={gridRef}
        className="bg-grid-pattern absolute -inset-32 opacity-[0.45] dark:opacity-[0.34] will-change-transform"
      />

      {/* Zero-blur Radial Gradient Aurora Orbs (cool on iPhone GPU, 60/120fps) */}
      <div ref={orb1Ref} className="absolute -top-32 -left-32 w-[560px] h-[560px] will-change-transform">
        <div
          className="animate-orb-a w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,102,204,0.28) 0%, rgba(6,182,212,0.16) 42%, transparent 72%)',
          }}
        />
      </div>

      <div ref={orb2Ref} className="absolute top-[24%] -right-36 w-[600px] h-[600px] will-change-transform">
        <div
          className="animate-orb-b w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at center, rgba(79,70,229,0.24) 0%, rgba(6,182,212,0.16) 44%, transparent 72%)',
          }}
        />
      </div>

      <div ref={orb3Ref} className="absolute -bottom-32 left-[18%] w-[560px] h-[560px] will-change-transform">
        <div
          className="animate-orb-c w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at center, rgba(6,182,212,0.24) 0%, rgba(0,102,204,0.14) 44%, transparent 72%)',
          }}
        />
      </div>

      {/* Flowing Motion Graphic SVG Waves */}
      <svg
        ref={waveRef}
        className="absolute top-[18%] -left-[10%] w-[120%] h-[360px] opacity-[0.22] dark:opacity-[0.18] will-change-transform"
        viewBox="0 0 1440 360"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 180 C240 60 480 300 720 180 C960 60 1200 300 1440 180"
          stroke="#0066CC"
          strokeWidth="1.5"
        />
        <path
          d="M0 220 C260 100 500 330 760 200 C1020 70 1220 260 1440 150"
          stroke="#06B6D4"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />
      </svg>

      {/* Orbital Motion Graphic (Spins smoothly on mobile & desktop + scroll parallax) */}
      <div
        ref={orbitRef}
        className="absolute -top-12 right-[4%] w-[360px] md:w-[420px] h-[360px] md:h-[420px] will-change-transform"
      >
        <svg
          className="animate-spin-slow w-full h-full opacity-[0.34] dark:opacity-[0.3]"
          viewBox="0 0 420 420"
          fill="none"
        >
          <circle cx="210" cy="210" r="175" stroke="#0066CC" strokeWidth="1" strokeDasharray="8 10" />
          <circle cx="210" cy="210" r="125" stroke="#06B6D4" strokeWidth="1.2" />
          <circle cx="210" cy="210" r="72" stroke="#4F46E5" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="385" cy="210" r="6" fill="#0066CC" />
          <circle cx="85" cy="210" r="5" fill="#06B6D4" />
          <circle cx="210" cy="138" r="4" fill="#4F46E5" />
        </svg>
      </div>

      {/* Floating Geometric Shapes */}
      <div
        ref={shapeRef}
        className="absolute bottom-[18%] left-[7%] w-[180px] md:w-[200px] h-[180px] md:h-[200px] rounded-[36px] border border-[#06B6D4]/28 bg-[#06B6D4]/[0.04] will-change-transform"
      />
      <div className="animate-drift-slow absolute top-[28%] left-[16%] w-4 h-4 rounded-[4px] rotate-45 border-2 border-[var(--accent-primary)]/40" />
      <div
        className="animate-drift-slow absolute top-[64%] right-[18%] w-3.5 h-3.5 rounded-full bg-[#06B6D4]/45"
        style={{ animationDelay: '1.2s' }}
      />
      <div
        className="animate-drift-slow absolute bottom-[26%] left-[44%] w-3 h-3 rounded-full bg-[#4F46E5]/45"
        style={{ animationDelay: '2.1s' }}
      />
      <div className="animate-drift-slow absolute top-[44%] left-[8%] text-[var(--accent-primary)]/35 font-mono text-[18px] select-none">
        +
      </div>
      <div
        className="animate-drift-slow absolute top-[72%] right-[8%] text-[#06B6D4]/35 font-mono text-[18px] select-none"
        style={{ animationDelay: '1.7s' }}
      >
        +
      </div>
    </div>
  );
}
