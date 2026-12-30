/** The canvas a neon world is drawn on. It holds the frame until its pictures and fonts are loaded and drawn. */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, useVideoConfig } from "remotion";
import { Neon, type Air, type Tex } from "./gl";

export type NeonScene = { air: Air; draw: (n: Neon, tex: Record<string, Tex>) => void };

/** A picture is shown as light, so its dark paper has to be black: take the colour around its edge as the paper and subtract it. */
function knockOutPaper(i: HTMLImageElement, x: CanvasRenderingContext2D, w: number, h: number) {
  const s = document.createElement("canvas"); s.width = 64; s.height = 36; const sx = s.getContext("2d")!; sx.drawImage(i, 0, 0, 64, 36); const e = sx.getImageData(0, 0, 64, 36).data, edge: number[] = [];
  for (let q = 0; q < 64 * 36; q++) { const px = q % 64, py = (q / 64) | 0; if (px < 3 || px > 60) edge.push(q * 4); else if (py < 2) edge.push(q * 4); }
  const paper = [0, 1, 2].map((ch) => { const v = edge.map((q) => e[q + ch]).sort((a, b) => a - b); return Math.min(70, v[(v.length * 0.4) | 0] + 5); });
  const im = x.getImageData(0, 0, w, h), d = im.data; for (let q = 0; q < d.length; q += 4) for (let ch = 0; ch < 3; ch++) d[q + ch] = Math.max(0, ((d[q + ch] - paper[ch]) * 255) / (255 - paper[ch]));
  x.putImageData(im, 0, 0);
}

export const NeonStage: React.FC<{ scene: NeonScene; images: Record<string, string | { src: string; focus?: number[] }>; fonts: [string, string][] }> = ({ scene, images, fonts }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1); // a half-size draft draws a quarter of the pixels
  const ref = useRef<HTMLCanvasElement>(null), neon = useRef<Neon | null>(null), tex = useRef<Record<string, Tex>>({});
  const [ready, setReady] = useState(false), [handle] = useState(() => delayRender("neon world", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    (async () => {
      const n = new Neon(ref.current!); neon.current = n;
      await Promise.all(fonts.map(([f, s]) => document.fonts.load(f, s)));
      await Promise.all(Object.entries(images).map(async ([k, src]) => {
        const plate = typeof src !== "string", i = new Image(); i.src = plate ? src.src : src; await i.decode(); const W = i.naturalWidth, H = i.naturalHeight, c = document.createElement("canvas");
        const [l, t, r, b] = (plate && src.focus) || [0, 0, 1, 1]; c.width = Math.round((r - l) * W); c.height = Math.round((b - t) * H);
        const x = c.getContext("2d", { willReadFrequently: true })!; x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, -l * W, -t * H); if (plate) knockOutPaper(i, x, c.width, c.height);
        tex.current[k] = n.upload(c);
      }));
      setReady(true);
    })().catch((e) => { throw e; });
  }, []);
  useLayoutEffect(() => { if (!ready || !neon.current) return; neon.current.frame(scene.air, (n) => scene.draw(n, tex.current)); continueRender(handle); });
  return <canvas ref={ref} width={Math.round(width * k)} height={Math.round(height * k)} style={{ position: "absolute", inset: 0, width, height }} />;
};
