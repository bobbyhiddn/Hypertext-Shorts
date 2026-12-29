/** The canvas a neon world is drawn on. It holds the frame until its pictures and fonts are loaded and drawn. */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, useVideoConfig } from "remotion";
import { Neon, type Air, type Tex } from "./gl";

export type NeonScene = { air: Air; draw: (n: Neon, tex: Record<string, Tex>) => void };

export const NeonStage: React.FC<{ scene: NeonScene; images: Record<string, string>; fonts: [string, string][] }> = ({ scene, images, fonts }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1); // a half-size draft draws a quarter of the pixels
  const ref = useRef<HTMLCanvasElement>(null), neon = useRef<Neon | null>(null), tex = useRef<Record<string, Tex>>({});
  const [ready, setReady] = useState(false), [handle] = useState(() => delayRender("neon world", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    (async () => {
      const n = new Neon(ref.current!); neon.current = n;
      await Promise.all(fonts.map(([f, s]) => document.fonts.load(f, s)));
      await Promise.all(Object.entries(images).map(async ([k, src]) => {
        const i = new Image(); i.src = src; await i.decode(); const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d")!.drawImage(i, 0, 0); tex.current[k] = n.upload(c);
      }));
      setReady(true);
    })().catch((e) => { throw e; });
  }, []);
  useLayoutEffect(() => { if (!ready || !neon.current) return; neon.current.frame(scene.air, (n) => scene.draw(n, tex.current)); continueRender(handle); });
  return <canvas ref={ref} width={Math.round(width * k)} height={Math.round(height * k)} style={{ position: "absolute", inset: 0, width, height }} />;
};
