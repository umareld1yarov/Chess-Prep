// Расставляет время каждого слова озвучки: whisper.cpp → public/captions-a.json.
// Запуск: node scripts/transcribe.mjs ../voice-a.wav public/captions-a.json
import path from "path";
import fs from "fs";
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
  toCaptions,
} from "@remotion/install-whisper-cpp";

const input = path.resolve(process.argv[2] ?? "../voice-a.wav");
const out = process.argv[3] ?? "public/captions-a.json";
const to = path.resolve("../whisper.cpp");
const model = "small";
const version = "1.5.5";

await installWhisperCpp({ to, version });
await downloadWhisperModel({ model, folder: to });

const whisperCppOutput = await transcribe({
  model,
  whisperPath: to,
  whisperCppVersion: version,
  inputPath: input,
  tokenLevelTimestamps: true,
  language: "ru",
});

const { captions } = toCaptions({ whisperCppOutput });
fs.writeFileSync(out, JSON.stringify(captions, null, 2));
console.log(captions.map((c) => `${c.startMs}-${c.endMs} ${c.text}`).join("\n"));
