import { useEffect, useRef } from "react";
import { seasonalPalettes } from "@/config/theme";
import type { SeasonId } from "@/utils/getSeason";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  stroke: string;
  phase: number;
  spin: number;
  rotation: number;
  kind: "primary" | "secondary" | "tertiary";
  life?: number;
  maxLife?: number;
}

interface SeasonalEffectsCanvasProps {
  season: SeasonId;
  enabled: boolean;
}

const MAX_DPR = 2;

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Smooth horizontal lane weighted slightly toward left/right edges on wider viewports. */
function pickLanternX(width: number): number {
  if (width >= 768 && Math.random() < 0.72) {
    return Math.random() < 0.5
      ? Math.random() * (width * 0.22)
      : width * (0.78 + Math.random() * 0.22);
  }
  return Math.random() * width;
}

export default function SeasonalEffectsCanvas({
  season,
  enabled,
}: SeasonalEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = seasonalPalettes[season];
    const colors = [
      palette["particle-primary"],
      palette["particle-secondary"],
      palette["particle-tertiary"],
    ] as const;
    const strokeColor = palette["particle-stroke"];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const isCompactViewport = width < 640;
    const particles: Particle[] = [];

    const createAmbientParticle = (randomY = false): Particle => {
      const randKind: Particle["kind"] =
        Math.random() < 0.65
          ? "primary"
          : Math.random() < 0.85
            ? "secondary"
            : "tertiary";

      switch (season) {
        case "christmas": {
          const isSparkle = randKind === "secondary" && Math.random() < 0.45;
          return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -14,
            vx: (Math.random() - 0.5) * 18,
            vy: isSparkle ? 22 + Math.random() * 18 : 34 + Math.random() * 44,
            size: isSparkle ? 2.5 + Math.random() * 2.5 : 2.5 + Math.random() * 4,
            alpha: isSparkle ? 0.5 + Math.random() * 0.4 : 0.68 + Math.random() * 0.28,
            color: isSparkle
              ? palette["particle-secondary"]
              : palette["particle-primary"],
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 1.4,
            rotation: Math.random() * Math.PI * 2,
            kind: isSparkle ? "secondary" : "primary",
          };
        }

        case "avurudu": {
          return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -18,
            vx: -12 + (Math.random() - 0.5) * 28,
            vy: 30 + Math.random() * 34,
            size: randKind === "tertiary" ? 2 + Math.random() * 2 : 5 + Math.random() * 5,
            alpha: 0.55 + Math.random() * 0.35,
            color: pick(colors),
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 2.2,
            rotation: Math.random() * Math.PI * 2,
            kind: randKind,
          };
        }

        case "vesak": {
          return {
            x: pickLanternX(width),
            y: randomY ? Math.random() * height : height + 26,
            vx: (Math.random() - 0.5) * 10,
            vy: -(18 + Math.random() * 22),
            size: randKind === "tertiary" ? 2.5 + Math.random() * 2 : 10 + Math.random() * 6,
            alpha: 0.58 + Math.random() * 0.32,
            color: pick(colors),
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.4,
            rotation: (Math.random() - 0.5) * 0.2,
            kind: randKind === "tertiary" ? "tertiary" : "primary",
          };
        }

        case "diwali": {
          return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : height + 12,
            vx: (Math.random() - 0.5) * 16,
            vy: -(24 + Math.random() * 32),
            size: 2.2 + Math.random() * 3.4,
            alpha: 0.45 + Math.random() * 0.45,
            color: pick(colors),
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: 0,
            rotation: 0,
            kind: randKind,
          };
        }

        case "black-friday": {
          return {
            x: Math.random() * (width + 200) - 100,
            y: randomY ? Math.random() * height : -24,
            vx: -38 - Math.random() * 24,
            vy: 82 + Math.random() * 68,
            size: 6 + Math.random() * 8,
            alpha: 0.32 + Math.random() * 0.35,
            color: pick(colors),
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: 0,
            rotation: -0.45,
            kind: randKind,
          };
        }

        case "new-year":
        default: {
          return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : height + 12,
            vx: (Math.random() - 0.5) * 14,
            vy: -(22 + Math.random() * 26),
            size: 2 + Math.random() * 2.5,
            alpha: 0.42 + Math.random() * 0.35,
            color: palette["particle-primary"],
            stroke: strokeColor,
            phase: Math.random() * Math.PI * 2,
            spin: 0,
            rotation: 0,
            kind: "secondary",
          };
        }
      }
    };

    const countBySeason: Record<SeasonId, number> = {
      christmas: isCompactViewport ? 32 : 52,
      "new-year": isCompactViewport ? 16 : 24,
      avurudu: isCompactViewport ? 22 : 36,
      vesak: isCompactViewport ? 14 : 22,
      diwali: isCompactViewport ? 26 : 44,
      "black-friday": isCompactViewport ? 20 : 34,
    };

    const baseCount = countBySeason[season];
    for (let i = 0; i < baseCount; i++) {
      particles.push(createAmbientParticle(true));
    }

    const burstParticles: Particle[] = [];
    let fireworkCooldown = 0.6;

    const spawnFireworkBurst = () => {
      const originX = width * (0.14 + Math.random() * 0.72);
      const originY = height * (0.14 + Math.random() * 0.34);
      const primaryColor = pick(colors);
      const burstCount = isCompactViewport ? 22 : 34;

      for (let i = 0; i < burstCount; i++) {
        const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.14;
        const speed = 55 + Math.random() * 115;
        const maxLife = 1.2 + Math.random() * 0.7;
        burstParticles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 2.4,
          alpha: 0.92,
          color: i % 3 === 0 ? palette["particle-secondary"] : primaryColor,
          stroke: strokeColor,
          phase: 0,
          spin: 0,
          rotation: 0,
          kind: "primary",
          life: maxLife,
          maxLife,
        });
      }
    };

    if (season === "new-year") {
      spawnFireworkBurst();
    }

    const drawSnowflake = (p: Particle, twinkle: number) => {
      ctx.save();
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.kind === "secondary") {
        // Soft gold four-point shimmer star
        ctx.fillStyle = p.color;
        ctx.beginPath();
        const r = p.size * 1.35;
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.fill();
      } else {
        // Frosted studio snowflake disc with subtle slate rim for light-surface visibility
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawPetal = (p: Particle) => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.kind === "tertiary") {
        // Warm Avurudu sunlight dust speck
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Erabadu curved petal silhouette
        const len = p.size;
        const wid = p.size * 0.52;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.bezierCurveTo(wid, -len * 0.4, wid, len * 0.55, 0, len);
        ctx.bezierCurveTo(-wid, len * 0.55, -wid, -len * 0.4, 0, -len);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawLantern = (p: Particle, twinkle: number) => {
      ctx.save();
      ctx.globalAlpha = p.alpha * (0.85 + twinkle * 0.15);
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(p.phase) * 0.06);

      if (p.kind === "tertiary") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      const s = p.size;
      // Outer diamond lantern frame (Atapattama motif)
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.72, -s * 0.24);
      ctx.lineTo(s * 0.52, s * 0.58);
      ctx.lineTo(0, s * 0.9);
      ctx.lineTo(-s * 0.52, s * 0.58);
      ctx.lineTo(-s * 0.72, -s * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner warm glow core
      ctx.fillStyle = palette["glow"];
      ctx.globalAlpha = p.alpha * 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.fill();

      // Short geometric lantern tassels
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.82);
      ctx.lineTo(-s * 0.22, s * 1.25);
      ctx.moveTo(0, s * 0.9);
      ctx.lineTo(0, s * 1.38);
      ctx.moveTo(s * 0.22, s * 0.82);
      ctx.lineTo(s * 0.22, s * 1.25);
      ctx.stroke();

      ctx.restore();
    };

    const drawSpark = (p: Particle, twinkle: number) => {
      ctx.save();
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawStreak = (p: Particle) => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size);
      ctx.stroke();
      ctx.restore();
    };

    let animationId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const step = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        animationId = window.requestAnimationFrame(step);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += dt * 1.6;
        p.rotation += p.spin * dt;
        const sway =
          season === "black-friday" ? 0 : Math.sin(p.phase + elapsed * 0.3) * 14;
        p.x += (p.vx + sway) * dt;
        p.y += p.vy * dt;

        const outBottom = p.vy > 0 && p.y > height + 30;
        const outTop = p.vy < 0 && p.y < -36;
        if (outBottom || outTop || p.x < -60 || p.x > width + 60) {
          particles[i] = createAmbientParticle(false);
          continue;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(p.phase * 1.8);
        switch (season) {
          case "christmas":
            drawSnowflake(p, twinkle);
            break;
          case "avurudu":
            drawPetal(p);
            break;
          case "vesak":
            drawLantern(p, twinkle);
            break;
          case "black-friday":
            drawStreak(p);
            break;
          case "diwali":
          case "new-year":
          default:
            drawSpark(p, twinkle);
            break;
        }
      }

      if (season === "new-year") {
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0) {
          spawnFireworkBurst();
          fireworkCooldown = 1.6 + Math.random() * 1.6;
        }

        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const bp = burstParticles[i];
          bp.x += bp.vx * dt;
          bp.y += bp.vy * dt;
          bp.vx *= 1 - 1.4 * dt;
          bp.vy = bp.vy * (1 - 1.4 * dt) + 52 * dt;
          bp.life = (bp.life ?? 0) - dt;

          if ((bp.life ?? 0) <= 0) {
            burstParticles.splice(i, 1);
            continue;
          }

          const ratio = Math.max(0, (bp.life ?? 0) / (bp.maxLife || 1));
          ctx.save();
          ctx.globalAlpha = ratio * bp.alpha;
          ctx.fillStyle = bp.color;
          ctx.strokeStyle = bp.stroke;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, bp.size * (0.6 + ratio * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      animationId = window.requestAnimationFrame(step);
    };

    animationId = window.requestAnimationFrame(step);

    const handleMotionChange = () => {
      if (motionQuery.matches) {
        window.cancelAnimationFrame(animationId);
        ctx.clearRect(0, 0, width, height);
      }
    };
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.removeEventListener("resize", resize);
      motionQuery.removeEventListener("change", handleMotionChange);
      window.cancelAnimationFrame(animationId);
    };
  }, [season, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="sport-seasonal-canvas"
    />
  );
}
