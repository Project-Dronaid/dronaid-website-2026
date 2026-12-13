import { useEffect, useRef } from 'react';

interface InteractiveGridProps {
  cellSize?: number;
  radius?: number;
  strength?: number;
}

const InteractiveGrid = ({
  cellSize = 56,
  radius = 170,
  strength = 18,
}: InteractiveGridProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Track pointer in container-local coordinates with smooth lerping
    const pointer = { x: -9999, y: -9999, active: false };
    const smooth = { x: -9999, y: -9999, intensity: 0 };
    let isRunning = false;

    const startLoop = () => {
      if (!isRunning) {
        isRunning = true;
        animationFrameId = window.requestAnimationFrame(draw);
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const nextWidth = parent.clientWidth;
      const nextHeight = parent.clientHeight;
      if (Math.abs(nextWidth - width) < 2 && Math.abs(nextHeight - height) < 2) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      cols = Math.ceil(width / cellSize) + 2;
      rows = Math.ceil(height / cellSize) + 2;
      startLoop();
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (x >= -radius && x <= rect.width + radius && y >= -radius && y <= rect.height + radius) {
        if (!pointer.active) {
          smooth.x = x;
          smooth.y = y;
        }
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
        startLoop();
      } else {
        pointer.active = false;
      }
    };

    const handleMouseLeave = () => {
      pointer.active = false;
    };

    const displace = (gx: number, gy: number) => {
      if (smooth.intensity < 0.004) return [gx, gy] as const;

      const dx = gx - smooth.x;
      const dy = gy - smooth.y;
      const distSq = dx * dx + dy * dy;
      const rSq = radius * radius;

      if (distSq >= rSq || distSq === 0) return [gx, gy] as const;

      const dist = Math.sqrt(distSq);
      const t = 1 - dist / radius;
      // Smooth cubic falloff
      const force = t * t * (3 - 2 * t) * strength * smooth.intensity;
      return [gx + (dx / dist) * force, gy + (dy / dist) * force] as const;
    };

    const draw = () => {
      if (pointer.active) {
        smooth.x += (pointer.x - smooth.x) * 0.14;
        smooth.y += (pointer.y - smooth.y) * 0.14;
        smooth.intensity += (1 - smooth.intensity) * 0.12;
      } else {
        smooth.intensity += (0 - smooth.intensity) * 0.08;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Hairline grid using brand Light grey (#D4DADD)
      ctx.strokeStyle = 'rgba(212, 218, 221, 0.085)';
      ctx.lineWidth = 1;

      // Vertical lines
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const baseX = c * cellSize;
        for (let r = 0; r <= rows; r++) {
          const baseY = r * cellSize;
          const [px, py] = displace(baseX, baseY);
          if (r === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
      }

      // Horizontal lines
      for (let r = 0; r <= rows; r++) {
        const baseY = r * cellSize;
        for (let c = 0; c <= cols; c++) {
          const baseX = c * cellSize;
          const [px, py] = displace(baseX, baseY);
          if (c === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
      }
      ctx.stroke();

      const settled =
        !pointer.active && smooth.intensity < 0.004;

      if (settled) {
        smooth.intensity = 0;
        isRunning = false;
      } else {
        animationFrameId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      isRunning = false;
      resizeObserver.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [cellSize, radius, strength]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0 [mask-image:linear-gradient(to_bottom,transparent_0%,black_120px,black_100%)]"
    />
  );
};

export default InteractiveGrid;
