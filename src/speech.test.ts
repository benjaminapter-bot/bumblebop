import { kidSpeakText, pitchFor, voiceScore } from "./speech";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const google = voiceScore("Google US English", "en-US");
const david = voiceScore("Microsoft David", "en-US");
const jenny = voiceScore("Microsoft Jenny", "en-US");
const child = voiceScore("Child English", "en-GB");
const samantha = voiceScore("Samantha", "en-US");
const ana = voiceScore("Microsoft Ana", "en-US");

assert(google > david, "Google US English beats a flat male voice");
assert(jenny > david, "Jenny beats David");
assert(samantha > david, "Samantha beats David");
assert(ana > david, "Ana beats David");
assert(child > google, "a child voice is preferred when the browser has one");
assert(pitchFor("Bumble") > pitchFor("Ivo") && pitchFor("Bumble") <= 1.3, "Bumble is brighter than Ivo, and not squeaky");
assert(pitchFor() >= 1.2 && pitchFor() <= 1.28, "the helper pitch stays in the warm kid range");

const yay = kidSpeakText("Farmer Nia says thank you. 8 coins.");
assert(yay.startsWith("Yay!"), "good news starts with Yay");
assert(yay.includes("!"), "spoken lines use exclamation points");
const ooh = kidSpeakText("Dot lost her apples.");
assert(ooh.startsWith("Ooh!"), "a find starts with Ooh");
assert(!ooh.includes(".."), "periods become cheerful stops");
const plain = kidSpeakText("Hold W to walk");
assert(plain.endsWith("!"), "a short hint ends with a bang");
assert(!kidSpeakText("Yay! We did it!").startsWith("Yay! Yay!"), "cheers are not doubled");

console.log("speech tests passed");
