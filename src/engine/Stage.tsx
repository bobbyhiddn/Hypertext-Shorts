import React, { createContext, useContext } from "react";
import { fog, OX, OY, P, toView, type Cam } from "./camera";

/** The current camera, shared by everything placed in the world. */
export const CamCtx = createContext<Cam>({ x: 0, y: 0, z: P, rx: 0, ry: 0, rz: 0 });
export const useCam = () => useContext(CamCtx);

/** A CSS 3D world seen through `cam`. Children are <Place>s. */
export const Stage: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <CamCtx.Provider value={cam}>
    <div style={{ position: "absolute", inset: 0, perspective: `${P}px`, perspectiveOrigin: `${OX}px ${OY}px`, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", left: OX, top: OY, width: 0, height: 0, transformStyle: "preserve-3d", transformOrigin: "0 0",
          transform: `translateZ(${P}px) rotateZ(${-cam.rz}deg) rotateX(${-cam.rx}deg) rotateY(${-cam.ry}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`,
        }}
      >
        {children}
      </div>
    </div>
  </CamCtx.Provider>
);

/**
 * Something at a point in the world, centred on that point.
 * It is skipped when behind or very close to the camera, and fades with distance.
 */
export const Place: React.FC<{
  x?: number; y?: number; z: number; rx?: number; ry?: number; rz?: number; scale?: number;
  opacity?: number; far?: number; flat?: boolean; children: React.ReactNode; style?: React.CSSProperties;
}> = ({ x = 0, y = 0, z, rx = 0, ry = 0, rz = 0, scale = 1, opacity = 1, far, flat, children, style }) => {
  const cam = useCam();
  const v = toView(cam, x, y, z);
  const o = opacity * fog(v.d, far);
  if (o <= 0.002 || v.d < 60) return null;
  return (
    <div
      style={{
        position: "absolute", left: 0, top: 0, opacity: o, transformStyle: flat ? "flat" : "preserve-3d",
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${scale}) translate(-50%, -50%)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
