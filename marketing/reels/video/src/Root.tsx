import { Composition } from "remotion";
import { Reel } from "./Reel";
import { DURATION, FPS, HEIGHT, WIDTH } from "./theme";
import { DURATION_V, ReelV } from "./v/ReelV";
import { ReelV2 } from "./v2/ReelV2";
import { ReelG } from "./g/ReelG";
import { Sprite } from "./kit/Sprite";
import { ReelD } from "./d/ReelD";
import { END_D } from "./d/time";
import { ReelE } from "./e/ReelE";
import { END_E } from "./e/time";
import { ReelZh } from "./zh/ReelZh";
import { END_ZH } from "./zh/time";
import { ReelZ } from "./z/ReelZ";
import { END_Z } from "./z/time";
import { ReelI } from "./i/ReelI";
import { END_I } from "./i/time";
import { ReelK } from "./k/ReelK";
import { END_K } from "./k/time";
import { ReelL } from "./l/ReelL";
import { END_L } from "./l/time";
import { ReelM } from "./m/ReelM";
import { END_M } from "./m/time";
import { ReelN } from "./n/ReelN";
import { END_N } from "./n/time";
import { ReelO } from "./o/ReelO";
import { END_O } from "./o/time";
import { ReelP } from "./p/ReelP";
import { END_P } from "./p/time";
import { ReelQ } from "./q/ReelQ";
import { END_Q } from "./q/time";
import { ReelR } from "./r/ReelR";
import { END_R } from "./r/time";
import { ReelS } from "./s/ReelS";
import { END_S } from "./s/time";
import { ReelT } from "./t/ReelT";
import { END_T } from "./t/time";
import { ReelU } from "./u/ReelU";
import { END_U } from "./u/time";
import { ReelKh } from "./v3/ReelKh";
import { END_V3 } from "./v3/time";
import { ReelW } from "./w/ReelW";
import { END_W } from "./w/time";
import { ReelX } from "./x/ReelX";
import { END_X } from "./x/time";
import { ReelY } from "./y/ReelY";
import { END_Y } from "./y/time";
import { ReelZ2 } from "./z2/ReelZ2";
import { END_Z2 } from "./z2/time";
import { ReelZ3 } from "./z3/ReelZ3";
import { END_Z3 } from "./z3/time";
import { ReelZ4 } from "./z4/ReelZ4";
import { END_Z4 } from "./z4/time";
import { END_G } from "./g/time";
import { END, FPS2 } from "./v2/time";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ReelA" component={Reel} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelV" component={ReelV} durationInFrames={DURATION_V} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelG" component={ReelG} durationInFrames={Math.round(END_G * FPS2)} fps={FPS2} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelV2" component={ReelV2} durationInFrames={Math.round(END * FPS2)} fps={FPS2} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelD" component={ReelD} durationInFrames={Math.round(END_D * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelE" component={ReelE} durationInFrames={Math.round(END_E * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelZh" component={ReelZh} durationInFrames={Math.round(END_ZH * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelZ" component={ReelZ} durationInFrames={Math.round(END_Z * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelI" component={ReelI} durationInFrames={Math.round(END_I * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelK" component={ReelK} durationInFrames={Math.round(END_K * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelL" component={ReelL} durationInFrames={Math.round(END_L * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelM" component={ReelM} durationInFrames={Math.round(END_M * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelN" component={ReelN} durationInFrames={Math.round(END_N * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelO" component={ReelO} durationInFrames={Math.round(END_O * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelP" component={ReelP} durationInFrames={Math.round(END_P * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelQ" component={ReelQ} durationInFrames={Math.round(END_Q * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelR" component={ReelR} durationInFrames={Math.round(END_R * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelS" component={ReelS} durationInFrames={Math.round(END_S * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelT" component={ReelT} durationInFrames={Math.round(END_T * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelU" component={ReelU} durationInFrames={Math.round(END_U * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelKh" component={ReelKh} durationInFrames={Math.round(END_V3 * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelW" component={ReelW} durationInFrames={Math.round(END_W * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelX" component={ReelX} durationInFrames={Math.round(END_X * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelY" component={ReelY} durationInFrames={Math.round(END_Y * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelZ2" component={ReelZ2} durationInFrames={Math.round(END_Z2 * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelZ3" component={ReelZ3} durationInFrames={Math.round(END_Z3 * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="ReelZ4" component={ReelZ4} durationInFrames={Math.round(END_Z4 * 30)} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="Sprite" component={Sprite} durationInFrames={1} fps={30} width={700} height={700} defaultProps={{ i: 0 }} />
  </>
);
