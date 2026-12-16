import { KokoroTTS } from "kokoro-js";
import fs from "node:fs";
const tts = await KokoroTTS.from_pretrained(
  "onnx-community/Kokoro-82M-v1.0-ONNX",
  { device: "cpu", dtype: "fp32" },
);
const rows = [
  [
    "radio",
    "Control, this is Hall One. We’ve got a queue all the way down to the water.",
    "bf_emma",
    1.09,
  ],
  ["Julie", "Hey! What kept you?", "af_bella", 1.03],
  ["Marcus", "We’ve been waiting for you, boss.", "am_puck", 1.05],
  ["Julie", "Come on. We’ve got an event to put on.", "af_bella", 1.05],
  [
    "Marcus",
    "See that boat? Took us three days to get it through the door.",
    "am_puck",
    1.05,
  ],
  [
    "Julie",
    "Two days. You spent the first day looking for the keys.",
    "af_bella",
    1.02,
  ],
  ["Marcus", "Okay, fair.", "am_puck", 0.99],
  ["radio", "Julie? Our headline sponsor just pulled out.", "bf_emma", 1.08],
  ["Marcus", "You’re kidding. That’s forty-two grand!", "am_puck", 1.05],
  ["Julie", "Right. Eighteen minutes till we open.", "af_bella", 0.99],
  ["Julie", "I can get their biggest rival on the phone.", "af_bella", 1.04],
  ["Marcus", "Or we give that screen to the exhibitors.", "am_puck", 1.02],
  ["Julie", "Your call, boss.", "af_bella", 0.94],
];
for (let [i, [name, words, voice, speed]] of rows.entries()) {
  let take = await tts.generate(words, { voice, speed });
  await take.save("cinema/line" + i + ".wav");
  console.log(i, take.audio.length / 24000);
}
