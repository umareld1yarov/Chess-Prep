// Озвучка через ElevenLabs: ключ и голос — из marketing/reels/.env (в git не попадает).
// Запуск: node scripts/tts.mjs <файл с текстом> <out.mp3> [model]
import fs from "fs";
import path from "path";

const env = Object.fromEntries(
  fs
    .readFileSync(path.resolve("../.env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const [textFile, out, model = "eleven_v3"] = process.argv.slice(2);
const text = fs.readFileSync(textFile, "utf8").trim();

const res = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: model, language_code: "ru" }),
  },
);
if (!res.ok) {
  console.error(res.status, await res.text());
  process.exit(1);
}
fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
console.log(`ok ${out} (${text.length} символов, ${model})`);
