"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const FEATURE_ROUTES = [
  "/home",
  "/hexagram",
  "/qian",
  "/ziwei",
  "/bazi",
  "/naming",
  "/yinyuan",
  "/fengshui",
  "/huangli",
  "/dream",
  "/daily",
  "/my",
];

const TAU = Math.PI * 2;
const TARGET_FRAME_MS = 1000 / 45;

type RGB = readonly [number, number, number];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulse: number;
  pulseSpeed: number;
  color: RGB;
  layer: number;
  id: number;
}

interface Dust {
  x: number;
  y: number;
  r: number;
  drift: number;
  alpha: number;
  color: RGB;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  duration: number;
  radius: number;
}

function isFeatureRoute(pathname: string) {
  return FEATURE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export function MysticParticleBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const enabled = isFeatureRoute(pathname);

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    const overlayCanvas = overlayRef.current;
    if (!canvas || !overlayCanvas) return;
    const backgroundCanvas = canvas;
    const foregroundCanvas = overlayCanvas;
    const ctx = backgroundCanvas.getContext("2d", { alpha: true });
    const overlayCtx = foregroundCanvas.getContext("2d", { alpha: true });
    if (!ctx || !overlayCtx) return;
    const narrowedCtx = ctx;
    const narrowedOverlayCtx = overlayCtx;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frameBudget = reduceMotion ? 1000 / 24 : TARGET_FRAME_MS;
    const pointer = {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      active: false,
      strength: 0,
    };
    const colors = {
      jade: [118, 220, 199] as const,
      paleJade: [184, 242, 230] as const,
      gold: [194, 155, 69] as const,
      seal: [190, 48, 43] as const,
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let dust: Dust[] = [];
    let ripples: Ripple[] = [];
    let frameId = 0;
    let last = performance.now();
    let lastDraw = performance.now();
    let visible = !document.hidden;

    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const rgba = (rgb: RGB, alpha: number) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

    function chooseColor(layer: number): RGB {
      if (layer > 0.72) return colors.gold;
      if (Math.random() > 0.985) return colors.seal;
      return Math.random() > 0.42 ? colors.jade : colors.paleJade;
    }

    function seed() {
      const area = width * height;
      const isSmall = width < 768;
      const count = isSmall
        ? Math.max(42, Math.min(78, Math.floor(area / 14500)))
        : Math.max(72, Math.min(148, Math.floor(area / 10800)));

      particles = Array.from({ length: count }, (_, id) => {
        const layer = Math.random();
        const angle = rand(0, TAU);
        const speed = mix(0.07, 0.34, layer);
        return {
          x: rand(-40, width + 40),
          y: rand(-40, height + 40),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: mix(0.75, 1.95, layer) * (Math.random() > 0.985 ? 1.9 : 1),
          pulse: rand(0, TAU),
          pulseSpeed: rand(0.55, 1.25),
          color: chooseColor(layer),
          layer,
          id,
        };
      });

      dust = Array.from({ length: Math.max(36, Math.floor(count * 0.58)) }, () => ({
        x: rand(-width * 0.1, width * 1.1),
        y: rand(-height * 0.1, height * 1.1),
        r: rand(0.45, 1.4),
        drift: rand(0.04, 0.16),
        alpha: rand(0.04, 0.18),
        color: Math.random() > 0.68 ? colors.gold : colors.jade,
      }));
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      backgroundCanvas.width = Math.floor(width * dpr);
      backgroundCanvas.height = Math.floor(height * dpr);
      foregroundCanvas.width = Math.floor(width * dpr);
      foregroundCanvas.height = Math.floor(height * dpr);
      backgroundCanvas.style.width = `${width}px`;
      backgroundCanvas.style.height = `${height}px`;
      foregroundCanvas.style.width = `${width}px`;
      foregroundCanvas.style.height = `${height}px`;
      narrowedCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      narrowedOverlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function drawBackground(t: number) {
      narrowedCtx.clearRect(0, 0, width, height);

      const base = narrowedCtx.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, "#020303");
      base.addColorStop(0.42, "#07100e");
      base.addColorStop(0.72, "#11100a");
      base.addColorStop(1, "#180708");
      narrowedCtx.fillStyle = base;
      narrowedCtx.fillRect(0, 0, width, height);

      const nebulaX = width * (0.48 + Math.sin(t * 0.000055) * 0.18);
      const nebulaY = height * (0.54 + Math.cos(t * 0.000047) * 0.14);
      const nebula = narrowedCtx.createRadialGradient(nebulaX, nebulaY, 0, nebulaX, nebulaY, Math.max(width, height) * 0.72);
      nebula.addColorStop(0, "rgba(112, 216, 197, 0.16)");
      nebula.addColorStop(0.28, "rgba(47, 84, 76, 0.13)");
      nebula.addColorStop(0.58, "rgba(185, 154, 76, 0.095)");
      nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
      narrowedCtx.fillStyle = nebula;
      narrowedCtx.fillRect(0, 0, width, height);

      const jadeGlow = narrowedCtx.createRadialGradient(width * 0.74, height * 0.32, 0, width * 0.74, height * 0.32, width * 0.46);
      jadeGlow.addColorStop(0, "rgba(112, 216, 197, 0.085)");
      jadeGlow.addColorStop(0.52, "rgba(185, 154, 76, 0.045)");
      jadeGlow.addColorStop(1, "rgba(112, 216, 197, 0)");
      narrowedCtx.fillStyle = jadeGlow;
      narrowedCtx.fillRect(0, 0, width, height);
    }

    function drawDistantGlyphs(t: number) {
      const cx = width * 0.5;
      const cy = height * 0.52;
      const radius = Math.min(width, height) * 0.28;
      narrowedCtx.save();
      narrowedCtx.translate(cx, cy);
      narrowedCtx.rotate(t * 0.000025);
      narrowedCtx.strokeStyle = "rgba(199, 168, 93, 0.095)";
      narrowedCtx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        narrowedCtx.beginPath();
        narrowedCtx.arc(0, 0, radius + i * 34, 0, TAU);
        narrowedCtx.stroke();
      }

      narrowedCtx.strokeStyle = "rgba(118, 220, 199, 0.105)";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        narrowedCtx.beginPath();
        narrowedCtx.moveTo(Math.cos(a) * (radius - 24), Math.sin(a) * (radius - 24));
        narrowedCtx.lineTo(Math.cos(a) * (radius + 66), Math.sin(a) * (radius + 66));
        narrowedCtx.stroke();
      }
      narrowedCtx.restore();
    }

    function updateParticles(dt: number, t: number) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * 0.07;

      for (const p of particles) {
        const orbit = Math.atan2(p.y - cy, p.x - cx) + Math.PI * 0.5;
        const wave = Math.sin(t * 0.00033 + p.pulse + p.id * 0.17);
        p.vx += Math.cos(orbit) * 0.0006 * p.layer + wave * 0.0009;
        p.vy += Math.sin(orbit) * 0.0006 * p.layer + Math.cos(t * 0.00029 + p.id) * 0.0009;

        if (pointer.strength > 0.01) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 210) {
            const force = (1 - dist / 210) * pointer.strength * 0.018;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        const maxSpeed = 0.58 + p.layer * 0.24;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > maxSpeed) {
          p.vx = (p.vx / speed) * maxSpeed;
          p.vy = (p.vy / speed) * maxSpeed;
        }

        p.vx *= 0.992;
        p.vy *= 0.992;
        p.x += p.vx * dt * 0.06;
        p.y += p.vy * dt * 0.06;

        if (p.x < -70) p.x = width + 70;
        if (p.x > width + 70) p.x = -70;
        if (p.y < -70) p.y = height + 70;
        if (p.y > height + 70) p.y = -70;
      }

      for (const d of dust) {
        d.x += d.drift * dt * 0.04;
        d.y += Math.sin(t * 0.00018 + d.x * 0.004) * d.drift * dt * 0.012;
        if (d.x > width + 50) {
          d.x = -50;
          d.y = rand(-height * 0.1, height * 1.1);
        }
      }
    }

    function drawDust(t: number) {
      narrowedCtx.save();
      narrowedCtx.globalCompositeOperation = "lighter";
      for (const d of dust) {
        const alpha = d.alpha * (0.6 + Math.sin(t * 0.001 + d.x) * 0.4);
        narrowedCtx.fillStyle = rgba(d.color, Math.max(0.01, alpha));
        narrowedCtx.beginPath();
        narrowedCtx.arc(d.x, d.y, d.r, 0, TAU);
        narrowedCtx.fill();
      }
      narrowedCtx.restore();
    }

    function drawConnections() {
      if (!ctx) return;
      narrowedCtx.save();
      narrowedCtx.globalCompositeOperation = "lighter";
      const maxDist = Math.min(138, Math.max(104, width * 0.085));
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist > maxDist) continue;
          const alpha = (1 - dist / maxDist) * 0.18 * (0.55 + Math.min(a.layer, b.layer));
          if (alpha < 0.024) continue;
          const col = (a.layer + b.layer) * 0.5 > 0.68 ? colors.gold : colors.jade;
          narrowedCtx.strokeStyle = rgba(col, alpha);
          narrowedCtx.lineWidth = 0.55 + ((a.layer + b.layer) * 0.5) * 0.42;
          narrowedCtx.beginPath();
          narrowedCtx.moveTo(a.x, a.y);
          narrowedCtx.lineTo(b.x, b.y);
          narrowedCtx.stroke();
        }
      }

      narrowedCtx.restore();
    }

    function drawPointerOverlay() {
      narrowedOverlayCtx.clearRect(0, 0, width, height);
      if (pointer.strength <= 0.01) return;

      narrowedOverlayCtx.save();
      narrowedOverlayCtx.globalCompositeOperation = "lighter";

      const grabDist = Math.max(210, Math.min(300, Math.max(width, height) * 0.22));
      const nearest = particles
        .map((p) => ({ p, dist: Math.hypot(pointer.x - p.x, pointer.y - p.y) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, width < 768 ? 5 : 9);

      for (const { p, dist } of nearest) {
        const falloff = Math.max(0, 1 - dist / grabDist);
        if (falloff <= 0) continue;
        const alpha = Math.pow(falloff, 1.45) * 0.24 * pointer.strength;
        const grad = narrowedOverlayCtx.createLinearGradient(pointer.x, pointer.y, p.x, p.y);
        grad.addColorStop(0, `rgba(184, 242, 230, ${alpha * 0.72})`);
        grad.addColorStop(0.46, `rgba(118, 220, 199, ${alpha * 0.46})`);
        grad.addColorStop(1, `rgba(199, 168, 93, ${alpha * 0.18})`);
        narrowedOverlayCtx.strokeStyle = grad;
        narrowedOverlayCtx.lineWidth = 0.45 + falloff * 0.55;
        narrowedOverlayCtx.beginPath();
        narrowedOverlayCtx.moveTo(pointer.x, pointer.y);
        narrowedOverlayCtx.lineTo(p.x, p.y);
        narrowedOverlayCtx.stroke();

        if (dist < grabDist * 0.4) {
          const glow = Math.max(0, 1 - dist / (grabDist * 0.4)) * pointer.strength;
          narrowedOverlayCtx.shadowBlur = 9;
          narrowedOverlayCtx.shadowColor = `rgba(184, 242, 230, ${0.22 * glow})`;
          narrowedOverlayCtx.fillStyle = `rgba(184, 242, 230, ${0.12 * glow})`;
          narrowedOverlayCtx.beginPath();
          narrowedOverlayCtx.arc(p.x, p.y, p.r * (1.4 + glow), 0, TAU);
          narrowedOverlayCtx.fill();
          narrowedOverlayCtx.shadowBlur = 0;
        }
      }

      const halo = narrowedOverlayCtx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 150);
      halo.addColorStop(0, `rgba(184, 242, 230, ${0.055 * pointer.strength})`);
      halo.addColorStop(0.38, `rgba(118, 220, 199, ${0.026 * pointer.strength})`);
      halo.addColorStop(1, "rgba(118, 220, 199, 0)");
      narrowedOverlayCtx.fillStyle = halo;
      narrowedOverlayCtx.beginPath();
      narrowedOverlayCtx.arc(pointer.x, pointer.y, 150, 0, TAU);
      narrowedOverlayCtx.fill();

      narrowedOverlayCtx.shadowBlur = 8;
      narrowedOverlayCtx.shadowColor = `rgba(184, 242, 230, ${0.28 * pointer.strength})`;
      narrowedOverlayCtx.fillStyle = `rgba(184, 242, 230, ${0.22 * pointer.strength})`;
      narrowedOverlayCtx.beginPath();
      narrowedOverlayCtx.arc(pointer.x, pointer.y, 1.8, 0, TAU);
      narrowedOverlayCtx.fill();
      narrowedOverlayCtx.restore();
    }

    function drawParticles(t: number) {
      narrowedCtx.save();
      narrowedCtx.globalCompositeOperation = "lighter";
      for (const p of particles) {
        const blink = 0.55 + Math.sin(t * 0.001 * p.pulseSpeed + p.pulse) * 0.45;
        const pointerDist = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        const lift = pointer.active ? Math.max(0, 1 - pointerDist / 180) : 0;
        const alpha = 0.3 + blink * 0.52 + lift * 0.7;
        const radius = p.r * (1 + lift * 1.5);

        narrowedCtx.shadowBlur = 8 + lift * 22;
        narrowedCtx.shadowColor = rgba(p.color, 0.45 + lift * 0.45);
        narrowedCtx.fillStyle = rgba(p.color, alpha);
        narrowedCtx.beginPath();
        narrowedCtx.arc(p.x, p.y, radius, 0, TAU);
        narrowedCtx.fill();
      }
      narrowedCtx.restore();
    }

    function drawRipples(dt: number) {
      narrowedOverlayCtx.save();
      narrowedOverlayCtx.globalCompositeOperation = "lighter";
      ripples = ripples.filter((r) => {
        r.age += dt;
        const life = r.age / r.duration;
        if (life >= 1) return false;
        for (let i = 0; i < 3; i++) {
          const radius = r.radius * (life * 1.05 + i * 0.17);
          const alpha = (1 - life) * (0.22 - i * 0.045);
          narrowedOverlayCtx.setLineDash([2, 8 + i * 3]);
          narrowedOverlayCtx.lineDashOffset = -life * 80 - i * 12;
          narrowedOverlayCtx.strokeStyle = i === 0 ? rgba(colors.paleJade, alpha) : rgba(colors.gold, alpha * 0.72);
          narrowedOverlayCtx.lineWidth = 1.1 + i * 0.45;
          narrowedOverlayCtx.beginPath();
          narrowedOverlayCtx.arc(r.x, r.y, radius, 0, TAU);
          narrowedOverlayCtx.stroke();
        }
        return true;
      });
      narrowedOverlayCtx.setLineDash([]);
      narrowedOverlayCtx.restore();
    }

    function draw(now: number) {
      drawBackground(now);
      drawDistantGlyphs(now);
      drawDust(now);
      drawConnections();
      drawParticles(now);
      narrowedOverlayCtx.clearRect(0, 0, width, height);
    }

    function frame(now: number) {
      if (!visible) {
        last = now;
        frameId = requestAnimationFrame(frame);
        return;
      }
      if (now - lastDraw < frameBudget) {
        frameId = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(42, now - last);
      last = now;
      lastDraw = now;

      drawBackground(now);
      drawDistantGlyphs(now);
      updateParticles(dt, now);
      drawDust(now);
      drawConnections();
      drawParticles(now);
      drawPointerOverlay();
      drawRipples(dt);

      frameId = requestAnimationFrame(frame);
    }

    function onPointerMove(event: PointerEvent) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      pointer.strength = Math.max(pointer.strength, 0.24);
      foregroundCanvas.dataset.pointerMoves = String(Number(foregroundCanvas.dataset.pointerMoves || "0") + 1);
      foregroundCanvas.dataset.pointer = `${Math.round(pointer.x)},${Math.round(pointer.y)}`;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onPointerDown(event: PointerEvent) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      ripples.push({
        x: pointer.x,
        y: pointer.y,
        age: 0,
        duration: 3600,
        radius: rand(120, 190),
      });
    }

    function onVisibilityChange() {
      visible = !document.hidden;
    }

    resize();
    draw(performance.now());

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    frameId = requestAnimationFrame(frame);
    window.addEventListener("resize", resize, { passive: true });

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
      />
      <canvas
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 h-screen w-screen"
      />
    </>
  );
}
