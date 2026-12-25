import React, { useEffect, useRef, useState } from 'react';
import type { GradCamRegion } from '../core/types';

interface FundusHeatmapCanvasProps {
  imageSrc: string;
  regions: GradCamRegion[];
  showHeatmap: boolean;
  heatmapOpacity: number;
  size?: number;
  altLabel?: string;
  showCrosshairCoords?: boolean;
}

export const FundusHeatmapCanvas: React.FC<FundusHeatmapCanvasProps> = ({
  imageSrc,
  regions,
  showHeatmap,
  heatmapOpacity,
  size = 360,
  altLabel = 'Retinal fundus photograph',
  showCrosshairCoords = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);

      if (showHeatmap && regions.length > 0 && heatmapOpacity > 0) {
        const heatCanvas = document.createElement('canvas');
        heatCanvas.width = size;
        heatCanvas.height = size;
        const hCtx = heatCanvas.getContext('2d');
        if (hCtx) {
          for (const region of regions) {
            const cx = region.x * size;
            const cy = region.y * size;
            const r = Math.max(24, region.radius * size * 1.45);
            const grad = hCtx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
            const alphaCenter = Math.min(0.95, region.weight * 0.92);
            grad.addColorStop(0, `rgba(220, 38, 38, ${alphaCenter})`);
            grad.addColorStop(0.35, `rgba(245, 158, 11, ${alphaCenter * 0.85})`);
            grad.addColorStop(0.68, `rgba(16, 185, 129, ${alphaCenter * 0.48})`);
            grad.addColorStop(1, 'rgba(37, 99, 235, 0)');

            hCtx.fillStyle = grad;
            hCtx.beginPath();
            hCtx.arc(cx, cy, r, 0, Math.PI * 2);
            hCtx.fill();
          }

          ctx.save();
          ctx.globalAlpha = heatmapOpacity;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(heatCanvas, 0, 0);
          ctx.restore();

          // Subtle ring outline on peak focal region for clarity
          const peak = regions[0];
          if (peak) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(peak.x * size, peak.y * size, peak.radius * size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, regions, showHeatmap, heatmapOpacity, size]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!showCrosshairCoords) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setHoverCoord({ x: Math.round(nx * 100) / 100, y: Math.round(ny * 100) / 100 });
  };

  return (
    <div className="relative w-full aspect-square bg-slate-950 rounded-lg overflow-hidden border border-slate-200">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        data-testid="fundus-canvas"
        aria-label={altLabel}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverCoord(null)}
        className="w-full h-full block cursor-crosshair"
      />
      {showCrosshairCoords && hoverCoord && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 bg-slate-950/80 text-slate-100 text-[11px] font-mono tabular-nums px-2 py-1 rounded border border-slate-700/70">
          x: {hoverCoord.x.toFixed(2)} · y: {hoverCoord.y.toFixed(2)}
        </div>
      )}
      {showHeatmap && regions.length > 0 && (
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-2 bg-slate-950/80 text-slate-100 text-[11px] font-mono px-2.5 py-1 rounded border border-slate-700/70">
          <span>Low</span>
          <span
            aria-hidden="true"
            className="w-14 h-2 rounded-sm bg-gradient-to-r from-emerald-500 via-amber-400 to-red-600"
          />
          <span>High</span>
        </div>
      )}
    </div>
  );
};
