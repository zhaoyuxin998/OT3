import { useEffect, useRef } from 'react';

interface AboutLatticeCanvasProps {
  className?: string;
}

interface LatticeNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  isAccent: boolean;
}

const NODE_COUNT_DESKTOP = 52;
const NODE_COUNT_MOBILE = 26;
const LINK_DISTANCE = 155;

export function AboutLatticeCanvas({ className = '' }: AboutLatticeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );
    const finePointerQuery = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    );

    let isReduced = reduceMotionQuery.matches;
    let hasFinePointer = finePointerQuery.matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let nodes: LatticeNode[] = [];

    const pointer = { x: -9999, y: -9999, active: false };

    const initNodes = () => {
      const count = width < 768 ? NODE_COUNT_MOBILE : NODE_COUNT_DESKTOP;
      nodes = Array.from({ length: count }, (_, idx) => {
        // Bias particle density slightly toward the right-center orbital zone
        const x =
          idx % 3 === 0
            ? width * (0.45 + Math.random() * 0.52)
            : Math.random() * width;
        const y = Math.random() * height;
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.14 + Math.random() * 0.24;
        return {
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: idx % 7 === 0 ? 2.6 : 1.3 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          isAccent: idx % 5 === 0,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    const drawFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle concentric telemetry rings anchored behind right-side dossier
      const cx = width * (width < 768 ? 0.5 : 0.72);
      const cy = height * 0.44;
      const maxR = Math.min(width, height) * 0.48;

      ctx.save();
      ctx.strokeStyle = 'rgba(81, 209, 209, 0.065)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * (i * 0.34), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Update positions when animated
      if (!isReduced) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;

          if (hasFinePointer && pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 25 && distSq < 26000) {
              const force = 0.012 / Math.sqrt(distSq);
              n.x += dx * force * 8;
              n.y += dy * force * 8;
            }
          }
        }
      }

      // Draw molecular & evidence bond lines
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DISTANCE) {
            const alpha = (1 - dist / LINK_DISTANCE) * 0.2;
            ctx.strokeStyle =
              a.isAccent || b.isAccent
                ? `rgba(81, 209, 209, ${alpha.toFixed(3)})`
                : `rgba(148, 179, 206, ${(alpha * 0.65).toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Pointer proximity bond lines (fine pointer only)
        if (hasFinePointer && pointer.active && !isReduced) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 170) {
            const pAlpha = (1 - pDist / 170) * 0.34;
            ctx.strokeStyle = `rgba(110, 231, 224, ${pAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        const pulse = isReduced
          ? 0.85
          : 0.65 + 0.35 * Math.sin(timeSec * 1.4 + n.phase);
        if (n.isAccent) {
          ctx.fillStyle = `rgba(81, 209, 209, ${(0.22 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(125, 240, 236, ${(0.88 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(195, 219, 236, ${(0.52 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      drawFrame(now * 0.001);
      if (!isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!hasFinePointer) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleMotionChange = () => {
      isReduced = reduceMotionQuery.matches;
      cancelAnimationFrame(rafId);
      if (isReduced) {
        drawFrame(0);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerCapChange = () => {
      hasFinePointer = finePointerQuery.matches;
      if (!hasFinePointer) pointer.active = false;
    };

    resize();
    if (isReduced) {
      drawFrame(0);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    reduceMotionQuery.addEventListener('change', handleMotionChange);
    finePointerQuery.addEventListener('change', handlePointerCapChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      reduceMotionQuery.removeEventListener('change', handleMotionChange);
      finePointerQuery.removeEventListener('change', handlePointerCapChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
