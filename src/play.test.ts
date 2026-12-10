import { QUESTS } from "./data/quests";
import { questionsFor } from "./data/quests/access";
import { iconFor, iconIsNeutral } from "./game/icons";
import { ABILITIES, castAbility } from "./sim/abilities";
import { EMOTES } from "./sim/emotes";
import { createFigure, poseFigure } from "./world/figure";
import { TIERS, type TierId } from "./types";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

for (const ability of ABILITIES) {
  const slot = ABILITIES.indexOf(ability);
  const far = castAbility(slot, null, 200);
  const near = castAbility(slot, 10, 10);
  assert(far.effect !== "none" && near.effect !== "none", `${ability.name} does nothing`);
}
const miss = castAbility(1, null, 80);
assert(miss.effect === "cue" && miss.speak === "Get closer!", "Spark says get closer when nothing is near");
assert(castAbility(0, 12, 40).effect === "spark", "Strike Spark hits when something is close");
assert(castAbility(6, null, 200).effect === "emote", "Wave plays an emote");
const cheer = castAbility(2, null, 200);
assert(cheer.effect === "emote" && cheer.speak === "Yay!", "Cheer says Yay");

for (const emote of EMOTES) {
  const figure = createFigure("#f3b6d0", "#a15c2e", "#f0c9a0", "#e07ad4");
  poseFigure(figure, { locomotion: "idle", emote: emote.id, time: 0.4, phase: 0 });
  const bones = figure.userData.bones as { armR: { rotation: { x: number; z: number } }; armL: { rotation: { x: number } }; hips: { position: { y: number } } };
  const moved = Math.abs(bones.armR.rotation.x) + Math.abs(bones.armR.rotation.z) + Math.abs(bones.armL.rotation.x) + Math.abs(bones.hips.position.y - 0.78);
  assert(moved > 0.2, `${emote.label} has no animation`);
}
const waving = createFigure("#fff", "#000", "#f0c9a0", "#e2b143");
poseFigure(waving, { locomotion: "idle", emote: "wave", time: 0.2, phase: 0 });
const waveBones = waving.userData.bones as { armR: { rotation: { x: number; z: number } } };
assert(waveBones.armR.rotation.x < -2, "Wave lifts a hand");
const firstSwing = waveBones.armR.rotation.z;
poseFigure(waving, { locomotion: "idle", emote: "wave", time: 0.55, phase: 0 });
assert(waveBones.armR.rotation.z !== firstSwing, "Wave moves the hand side to side");

let pictured = 0;
for (const quest of QUESTS) {
  for (const tier of TIERS) {
    for (const question of questionsFor(quest, tier as TierId)) {
      assert(iconFor(question.prompt) && iconIsNeutral(iconFor(question.prompt)), `${question.id} has no picture`);
      const choices = question.type === "mc" ? question.choices : question.answers;
      for (const choice of choices) assert(iconFor(choice) && iconIsNeutral(iconFor(choice)), `${question.id} answer icon gives away the answer`);
      pictured += 1;
    }
  }
}
assert(pictured > 100, "quiz pictures were not checked");
assert(iconFor("We cannot have everything we want") === "🧺", "scarcity's real answer is a limited basket, not an X");
assert(iconFor("Everything is free") === "🎁", "free is a gift, not a check mark");
assert(iconFor("No one chooses") === "🤷", "nobody choosing is a shrug, not an X");

console.log("play tests passed");
