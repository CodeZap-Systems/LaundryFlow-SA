"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };

interface SignaturePadProps {
  onChange: (value: string) => void;
  width?: number;
  height?: number;
  penColor?: string;
  backgroundColor?: string;
}

export default function SignaturePad({
  onChange,
  width = 720,
  height = 240,
  penColor = "#1B4332",
  backgroundColor = "#F8F5F0",
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);

  const redraw = useCallback(
    (strokeData: Point[][], activeStroke: Point[] = []) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "#D9D0C4";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(20, canvas.height - 48);
      ctx.lineTo(canvas.width - 20, canvas.height - 48);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";

      [...strokeData, activeStroke].forEach((stroke) => {
        if (stroke.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i += 1) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      });

      if (!hasInk && activeStroke.length === 0 && strokeData.length === 0) {
        ctx.fillStyle = "#6B7280";
        ctx.font = "16px var(--font-geist-sans)";
        ctx.fillText("Sign here", 24, 30);
      }
    },
    [backgroundColor, penColor, hasInk],
  );

  useEffect(() => {
    redraw(strokes, currentStroke);
  }, [strokes, currentStroke, redraw]);

  useEffect(() => {
    redraw([], []);
  }, [redraw]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const point = getPoint(e);
    setDrawing(true);
    setHasInk(true);
    setCurrentStroke([point]);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    e.preventDefault();
    const point = getPoint(e);
    setCurrentStroke((prev) => [...prev, point]);
  };

  const endDraw = () => {
    if (!drawing) return;
    setDrawing(false);
    if (currentStroke.length > 1) {
      const nextStrokes = [...strokes, currentStroke];
      setStrokes(nextStrokes);
      setCurrentStroke([]);

      const canvas = canvasRef.current;
      if (canvas) {
        onChange(canvas.toDataURL("image/png"));
      }
    } else {
      setCurrentStroke([]);
    }
  };

  const clear = () => {
    setStrokes([]);
    setCurrentStroke([]);
    setHasInk(false);
    onChange("");
  };

  const undo = () => {
    const next = strokes.slice(0, -1);
    setStrokes(next);
    setHasInk(next.length > 0);

    const canvas = canvasRef.current;
    if (canvas) {
      onChange(next.length ? canvas.toDataURL("image/png") : "");
    }
  };

  return (
    <div className="space-y-3">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full rounded-xl border border-[var(--sigadoc-border)]"
        onPointerDown={startDraw}
        onPointerMove={moveDraw}
        onPointerUp={endDraw}
        onPointerLeave={endDraw}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={undo}
          className="rounded-md border border-[var(--sigadoc-border)] px-3 py-2 text-sm"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={clear}
          className="rounded-md border border-[var(--sigadoc-border)] px-3 py-2 text-sm"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
