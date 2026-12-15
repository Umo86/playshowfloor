import { KokoroTTS } from "kokoro-js";
const tts = await KokoroTTS.from_pretrained(
  "onnx-community/Kokoro-82M-v1.0-ONNX",
  { device: "cpu", dtype: "q8" },
);
for (let [i, words] of [
  "Hey! What kept you?",
  "We have been waiting for you, boss.",
  "We have a event to play!",
].entries()) {
  let audio = await tts.generate(words, {
    voice: i === 1 ? "am_michael" : "af_heart",
    speed: i === 0 ? 0.85 : 0.89,
  });
  console.log(i, audio.audio.length / audio.sampling_rate);
  await audio.save("cinema/take" + i + ".wav");
}
