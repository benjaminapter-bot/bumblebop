import { validateContent } from "../src/dev/validate";
import { questionsFor } from "../src/data/quests/access";
import { QUESTS } from "../src/data/quests";
import { ZONES } from "../src/data/zones";
import { TIERS } from "../src/types";

const errors = validateContent();
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
const questions = QUESTS.reduce((sum, quest) => sum + TIERS.reduce((inner, tier) => inner + questionsFor(quest, tier).length, 0), 0);
console.log(`Content OK: ${ZONES.length} zones, ${QUESTS.length} quests, ${questions} questions across ${TIERS.length} realms.`);
