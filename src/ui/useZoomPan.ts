/**
 * Zoom a posun SVG přes viewBox: tažení jedním prstem/myší, pinch dvěma prsty,
 * kolečko myši. Bez externích knihoven.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Options {
  minScale?: number; // nejmenší šířka viewBoxu = base.w * minScale (max. přiblížení)
  maxScale?: number;
}

/** Posun ukazatele (v px), od kterého gesto nepovažujeme za klepnutí. */
export const DRAG_THRESHOLD_PX = 8;

export function useZoomPan(base: ViewBox, { minScale = 0.25, maxScale = 1.15 }: Options = {}) {
  const [vb, setVb] = useState<ViewBox>(base);
  const vbRef = useRef(vb);
  vbRef.current = vb;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  /** Měřítko svg jednotek na pixel a rozměry plátna (preserveAspectRatio = meet). */
  const metrics = (v: ViewBox) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const k = Math.max(v.w / rect.width, v.h / rect.height);
    return { rect, k };
  };

  const toSvg = (v: ViewBox, cx: number, cy: number) => {
    const { rect, k } = metrics(v);
    return {
      x: v.x + v.w / 2 + (cx - rect.left - rect.width / 2) * k,
      y: v.y + v.h / 2 + (cy - rect.top - rect.height / 2) * k,
    };
  };

  /** Nový viewBox: bod `anchor` (svg) se ocitne pod pixelem (cx, cy) a zoom se vynásobí f. */
  const transform = useCallback(
    (v: ViewBox, anchor: { x: number; y: number }, cx: number, cy: number, f: number): ViewBox => {
      const minW = base.w * minScale;
      const maxW = base.w * maxScale;
      const w = Math.min(maxW, Math.max(minW, v.w * f));
      const ratio = w / v.w;
      const h = v.h * ratio;
      const { rect, k } = metrics(v);
      const k2 = k * ratio;
      let x = anchor.x - (cx - rect.left - rect.width / 2) * k2 - w / 2;
      let y = anchor.y - (cy - rect.top - rect.height / 2) * k2 - h / 2;
      // Střed pohledu držíme v okolí plánu, aby se nedal "ztratit".
      const midX = Math.min(base.x + base.w, Math.max(base.x, x + w / 2));
      const midY = Math.min(base.y + base.h, Math.max(base.y, y + h / 2));
      x = midX - w / 2;
      y = midY - h / 2;
      return { x, y, w, h };
    },
    [base.x, base.y, base.w, base.h, minScale, maxScale],
  );

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      startPoint.current = { x: e.clientX, y: e.clientY };
      dragged.current = false;
    } else {
      dragged.current = true; // dvouprstové gesto nikdy není klepnutí
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    const start = startPoint.current;
    if (start && Math.hypot(now.x - start.x, now.y - start.y) > DRAG_THRESHOLD_PX) {
      dragged.current = true;
    }
    if (!dragged.current) {
      pointers.current.set(e.pointerId, now);
      return;
    }
    // Zachytíme ukazatel až při skutečném tažení, aby klepnutí na prvky fungovalo.
    if (!svgRef.current!.hasPointerCapture(e.pointerId)) {
      svgRef.current!.setPointerCapture(e.pointerId);
    }

    const v = vbRef.current;
    if (pointers.current.size === 1) {
      const anchor = toSvg(v, prev.x, prev.y);
      setVb(transform(v, anchor, now.x, now.y, 1));
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const prevMid = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 };
      const nowMid = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      const prevDist = Math.hypot(prev.x - other.x, prev.y - other.y);
      const nowDist = Math.hypot(now.x - other.x, now.y - other.y);
      if (prevDist > 0 && nowDist > 0) {
        const anchor = toSvg(v, prevMid.x, prevMid.y);
        setVb(transform(v, anchor, nowMid.x, nowMid.y, prevDist / nowDist));
      }
    }
    pointers.current.set(e.pointerId, now);
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) startPoint.current = null;
  };

  // Kolečko musí být neprázdný (non-passive) listener, aby šel zrušit scroll stránky.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = vbRef.current;
      const anchor = toSvg(v, e.clientX, e.clientY);
      setVb(transform(v, anchor, e.clientX, e.clientY, Math.exp(e.deltaY * 0.0015)));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transform]);

  const zoomBy = (f: number) => {
    const v = vbRef.current;
    const rect = svgRef.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setVb(transform(v, toSvg(v, cx, cy), cx, cy, f));
  };

  const reset = () => setVb(base);

  /** Pro klepnutí na prvky plánu: true, pokud poslední gesto bylo tažení. */
  const wasDrag = () => dragged.current;

  return {
    svgRef,
    viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`,
    zoomed: vb.w < base.w * 0.99,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
    zoomBy,
    reset,
    wasDrag,
  };
}
