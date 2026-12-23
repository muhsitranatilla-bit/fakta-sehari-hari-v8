// Entry terpisah video 05 (MotorShort saja), pola rumah-entry.tsx —
// tidak menyentuh src/Root.tsx.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { MotorShort, MOTOR_FRAMES } from "./videos/motor/Motor";

const MotorRoot: React.FC = () => (
  <Composition
    id="MotorShort"
    component={MotorShort}
    durationInFrames={MOTOR_FRAMES}
    fps={30}
    width={720}
    height={1280}
  />
);

registerRoot(MotorRoot);
