// Entry terpisah video 04 (RumahShort saja) agar Fase 1 tidak menyentuh
// src/Root.tsx yang sedang dipakai render penuh video 03 (TidurShort).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { RumahShort, RUMAH_FRAMES } from "./videos/rumah/Rumah";

const RumahRoot: React.FC = () => (
  <Composition
    id="RumahShort"
    component={RumahShort}
    durationInFrames={RUMAH_FRAMES}
    fps={30}
    width={720}
    height={1280}
  />
);

registerRoot(RumahRoot);
