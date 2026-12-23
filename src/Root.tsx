import { Composition, staticFile } from "remotion";
import { Scene, myCompSchema } from "./Scene";
import { getMediaMetadata } from "./helpers/get-media-metadata";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { SungkanShort, SUNGKAN_FRAMES } from "./videos/sungkan/Sungkan";
import { PareidoliaShort, PAREIDOLIA_FRAMES } from "./videos/pareidolia/Pareidolia";
import { TidurShort, TIDUR_FRAMES } from "./videos/tidur/Tidur";
import { MenguapShort, MENGUAP_FRAMES } from "./videos/menguap/Menguap";
import { AirJam6Short, AIRJAM6_FRAMES } from "./videos/air-jam-6/AirJam6";
import { RumahShort, RUMAH_FRAMES } from "./videos/rumah/Rumah";
import { MotorShort, MOTOR_FRAMES } from "./videos/motor/Motor";
import { UjiPose, UjiTeks, UjiOverlay } from "./fakta/UjiSiV2";
import { UjiIkon, UjiBubble, UjiGerak, UjiLensa } from "./fakta/UjiIkonGerak";
import { UjiPerbaikanA, UjiPerbaikanBubble } from "./fakta/UjiPerbaikanA";
import { UjiLatarDapur, UjiLatarTeras, UjiLatarWarung, UjiIkonBaru } from "./fakta/latar/UjiLatar";
import { UjiGestureSisa, UjiLatarSi } from "./fakta/UjiPerbaikanV2";
import { UjiShadingSi, UjiShadingIkon, UjiShadingLatar } from "./fakta/UjiShading";
import { UjiBubbleSceneMini, UjiTimingPose, BubbleTestScene } from "./fakta/UjiPerbaikanB";

// Welcome to the Remotion Three Starter Kit!
// Two compositions have been created, showing how to use
// the `ThreeCanvas` component and the `useVideoTexture` hook.

// You can play around with the example or delete everything inside the canvas.

// Remotion Docs:
// https://remotion.dev/docs

// @remotion/three Docs:
// https://remotion.dev/docs/three

// React Three Fiber Docs:
// https://docs.pmnd.rs/react-three-fiber/getting-started/introduction

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene"
        component={Scene}
        fps={30}
        durationInFrames={300}
        width={1280}
        height={720}
        schema={myCompSchema}
        defaultProps={{
          deviceType: "phone",
          phoneColor: "rgb(110, 152, 191)" as const,
          baseScale: 1,
          mediaMetadata: null,
          videoSrc: null,
        }}
        calculateMetadata={async ({ props }) => {
          const videoSrc =
            props.deviceType === "phone"
              ? staticFile("phone.mp4")
              : staticFile("tablet.mp4");

          const mediaMetadata = await getMediaMetadata(videoSrc);

          return {
            props: {
              ...props,
              mediaMetadata,
              videoSrc,
            },
          };
        }}
      />
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        fps={30}
        durationInFrames={BRIDGE_FRAMES}
        width={1080}
        height={1920}
      />
      <Composition
        id="SungkanShort"
        component={SungkanShort}
        fps={30}
        durationInFrames={SUNGKAN_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="TidurShort"
        component={TidurShort}
        fps={30}
        durationInFrames={TIDUR_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="MenguapShort"
        component={MenguapShort}
        fps={30}
        durationInFrames={MENGUAP_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="AirJam6Short"
        component={AirJam6Short}
        fps={30}
        durationInFrames={AIRJAM6_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="PareidoliaShort"
        component={PareidoliaShort}
        fps={30}
        durationInFrames={PAREIDOLIA_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="RumahShort"
        component={RumahShort}
        fps={30}
        durationInFrames={RUMAH_FRAMES}
        width={720}
        height={1280}
      />
      <Composition
        id="MotorShort"
        component={MotorShort}
        fps={30}
        durationInFrames={MOTOR_FRAMES}
        width={720}
        height={1280}
      />
      {/* Still uji perbaikan Si v2 + sistem teks (bukan video produksi) */}
      <Composition id="UjiPose" component={UjiPose} fps={30} durationInFrames={30} width={720} height={1280} />
      <Composition id="UjiTeks" component={UjiTeks} fps={30} durationInFrames={30} width={720} height={1280} />
      <Composition id="UjiOverlay" component={UjiOverlay} fps={30} durationInFrames={30} width={720} height={1280} />
      {/* Uji perbaikan ikon + gerakan (bukan video produksi) */}
      <Composition id="UjiIkon" component={UjiIkon} fps={30} durationInFrames={30} width={720} height={1280} />
      <Composition id="UjiBubble" component={UjiBubble} fps={30} durationInFrames={30} width={720} height={1280} />
      <Composition id="UjiLensa" component={UjiLensa} fps={30} durationInFrames={30} width={720} height={1280} />
      <Composition id="UjiGerak" component={UjiGerak} fps={30} durationInFrames={180} width={720} height={1280} />
      {/* Uji pasca-perbaikan cacat wajib audit ikon-gerak */}
      <Composition id="UjiPerbaikanA" component={UjiPerbaikanA} fps={30} durationInFrames={180} width={720} height={1280} />
      <Composition id="UjiPerbaikanBubble" component={UjiPerbaikanBubble} fps={30} durationInFrames={150} width={720} height={1280} />
      <Composition id="UjiLatarDapur" component={UjiLatarDapur} fps={30} durationInFrames={90} width={720} height={1280} />
      <Composition id="UjiLatarTeras" component={UjiLatarTeras} fps={30} durationInFrames={90} width={720} height={1280} />
      <Composition id="UjiLatarWarung" component={UjiLatarWarung} fps={30} durationInFrames={90} width={720} height={1280} />
      <Composition id="UjiIkonBaru" component={UjiIkonBaru} fps={30} durationInFrames={90} width={720} height={1280} />
      <Composition id="UjiGestureSisa" component={UjiGestureSisa} fps={30} durationInFrames={270} width={720} height={1280} />
      <Composition id="UjiLatarSi" component={UjiLatarSi} fps={30} durationInFrames={90} width={720} height={1280} />
      {/* Uji shading + bubble scene mini + timing pose */}
      <Composition id="UjiShadingSi" component={UjiShadingSi} fps={30} durationInFrames={30} width={1440} height={1280} />
      <Composition id="UjiShadingIkon" component={UjiShadingIkon} fps={30} durationInFrames={30} width={1440} height={1280} />
      <Composition id="UjiShadingLatar" component={UjiShadingLatar} fps={30} durationInFrames={30} width={1440} height={1280} />
      <Composition id="UjiBubbleSceneMini" component={UjiBubbleSceneMini} fps={30} durationInFrames={150} width={720} height={1280} />
      <Composition id="UjiTimingPose" component={UjiTimingPose} fps={30} durationInFrames={210} width={720} height={1280} />
      {/* Uji clip-path bubble scene mini di GitHub Actions skala 0,75 (90 frame) */}
      <Composition id="BubbleTestShort" component={BubbleTestScene} fps={30} durationInFrames={90} width={720} height={1280} />
    </>
  );
};
