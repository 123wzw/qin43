import { useEffect, useRef } from 'react';

interface WaveformVisualizerProps {
  audioLevel: number;
  isActive: boolean;
  barCount?: number;
}

export function WaveformVisualizer({ audioLevel, isActive, barCount = 64 }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const barsRef = useRef<number[]>(new Array(barCount).fill(0));
  const targetBarsRef = useRef<number[]>(new Array(barCount).fill(0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      const barWidth = width / barCount;
      const barGap = 2;

      if (isActive) {
        for (let i = 0; i < barCount; i++) {
          const targetHeight = targetBarsRef.current[i] * height * 0.8 + 4;
          barsRef.current[i] += (targetHeight - barsRef.current[i]) * 0.15;

          if (Math.random() < 0.3) {
            targetBarsRef.current[i] = audioLevel * (0.3 + Math.random() * 0.7);
          }
        }
      } else {
        for (let i = 0; i < barCount; i++) {
          barsRef.current[i] *= 0.9;
          if (barsRef.current[i] < 2) barsRef.current[i] = 2;
        }
      }

      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#06b6d4');
      gradient.addColorStop(0.5, '#8b5cf6');
      gradient.addColorStop(1, '#ec4899');

      ctx.fillStyle = gradient;
      ctx.shadowColor = '#8b5cf6';
      ctx.shadowBlur = 10;

      for (let i = 0; i < barCount; i++) {
        const x = i * barWidth + barGap / 2;
        const barH = Math.max(2, barsRef.current[i]);
        const y = (height - barH) / 2;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth - barGap, barH, 2);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, barCount, audioLevel]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-24 md:h-32"
      style={{ imageRendering: 'crisp-edges' }}
    />
  );
}
