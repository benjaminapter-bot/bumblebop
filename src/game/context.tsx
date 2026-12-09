import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  CLASS_BY_ID,
  evaluateAchievements,
  getQuest,
  ITEM_BY_ID,
  QUEST_BY_ID,
  QUESTS,
  TALENTS,
  ZONE_BY_ID,
} from "../data";
import type { Appearance, Character, ClassId, EquipSlot, SaveData, Screen, SubjectId, TierId } from "../types";
import { playSound, type SoundName } from "./audio";
import {
  addMastery,
  addXp,
  beginQuestions,
  canLearnTalent,
  continueQuiz as advanceQuiz,
  createSession,
  eliminateOne,
  getPerks,
  getStats,
  learnTalent,
  completeAtNpc,
  makeCharacter,
  markReady,
  questStatus,
  sessionQuestions,
  respecCost,
  resolveAnswer,
  revealHint,
} from "./logic";
import { SPAWN } from "../world/map";
import { emptySave, loadSave, writeSave } from "./storage";
import { reportProgress, setWalletAccount } from "./wallet";
import { reportBadge } from "./badgeBook";

interface GameApi {
  save: SaveData;
  character: Character | null;
  screen: Screen;
  toast: string | null;
  helpOpen: boolean;
  setScreen: (screen: Screen) => void;
  backToTitle: () => void;
  createCharacter: (input: { name: string; classId: ClassId; appearance: Appearance; realmId: TierId }) => void;
  deleteCharacter: (id: string) => void;
  playCharacter: (id: string) => void;
  setAccount: (account: { token: string; username: string } | null) => void;
  setWorldPose: (pose: { x: number; y: number; facing: Character["facing"] }) => void;
  addFlag: (flag: string) => void;
  changeCalm: (delta: number) => void;
  grantXp: (amount: number) => void;
  applyHearts: (hearts: number, sleep: boolean) => void;
  restHearts: () => void;
  meetPart: (partId: string, quality?: string) => void;
  addJournal: (feeling: string, note: string) => void;
  rememberCharacters: (characters: Character[]) => void;
  resetAll: () => void;
  acceptQuest: (questId: string) => void;
  abandonQuest: (questId: string) => void;
  beginStudy: (questId: string) => void;
  claimTurnIn: (questId: string) => number;
  startQuestions: () => void;
  submitAnswer: (input: { choice?: number; text?: string }) => void;
  continueAfterFeedback: () => void;
  useEliminate: () => void;
  useHint: () => void;
  retreat: () => void;
  dismissResult: () => void;
  retryQuest: () => void;
  spendTalent: (talentId: string) => void;
  respec: () => void;
  equip: (itemId: string) => void;
  unequip: (slot: EquipSlot) => void;
  dress: (partial: Partial<Character["appearance"]>) => void;
  setTitle: (title?: string) => void;
  toggleSound: () => void;
  dismissIntro: () => void;
  openHelp: () => void;
}

const GameContext = createContext<GameApi | null>(null);

const talentTrees = Object.fromEntries(TALENTS.map((talent) => [talent.id, talent.tree])) as Record<string, SubjectId>;
const bossIds = QUESTS.filter((quest) => quest.elite).map((quest) => quest.id);

function withAchievements(char: Character): Character {
  return {
    ...char,
    achievements: evaluateAchievements(char, {
      trees: talentTrees,
      bossIds,
      classTree: CLASS_BY_ID[char.classId].subject,
    }),
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreenState] = useState<Screen>({ name: "title" });
  const [toast, setToast] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    setWalletAccount(save.account?.token ?? null);
  }, [save.account?.token]);

  useEffect(() => {
    writeSave(save);
    const active = save.characters.find((entry) => entry.id === save.activeId);
    if (!save.account || !active) return;
    const push = () => {
      void fetch(`/api/characters/${active.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${save.account?.token}` },
        body: JSON.stringify({ character: active }),
        keepalive: true,
      });
    };
    const handle = window.setTimeout(push, 400);
    window.addEventListener("pagehide", push);
    return () => {
      window.clearTimeout(handle);
      window.removeEventListener("pagehide", push);
    };
  }, [save]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const character = save.characters.find((entry) => entry.id === save.activeId) ?? null;

  function sound(name: SoundName, enabled = character?.soundOn !== false) {
    playSound(name, enabled);
  }

  function update(mutator: (char: Character) => Character) {
    setSave((prev) => {
      if (!prev.activeId) return prev;
      return {
        ...prev,
        characters: prev.characters.map((entry) => (entry.id === prev.activeId ? mutator(entry) : entry)),
      };
    });
  }

  const api: GameApi = {
    save,
    character,
    screen,
    toast,
    helpOpen,
    setScreen: (next) => {
      sound("click");
      setScreenState(next);
    },
      playCharacter: (id) => {
        const slot = save.characters.find((entry) => entry.id === id);
        if (!slot) return;
        setSave((prev) => ({ ...prev, activeId: id }));
        sound("click", slot.soundOn);
        if (slot.quiz) setScreenState({ name: "quest", questId: slot.quiz.questId });
        else setScreenState({ name: "world" });
      },
      setAccount: (account) => setSave((prev) => ({ ...prev, account })),
      setWorldPose: (pose) => {
        setSave((prev) => ({
          ...prev,
          characters: prev.characters.map((entry) => (entry.id === prev.activeId ? { ...entry, ...pose } : entry)),
        }));
      },
      addFlag: (flag) => {
        update((char) => (char.storyFlags.includes(flag) ? char : { ...char, storyFlags: [...char.storyFlags, flag] }));
      },
      changeCalm: (delta) => {
        update((char) => ({ ...char, calm: Math.max(0, Math.min(100, char.calm + delta)) }));
      },
      grantXp: (amount) => {
        update((char) => {
          const leveled = addXp(char.level, char.xp, amount);
          return { ...char, level: leveled.level, xp: leveled.xp };
        });
      },
      applyHearts: (hearts, sleep) => {
        update((char) => ({
          ...char,
          hearts,
          tries: sleep ? (char.tries ?? 0) + 1 : (char.tries ?? 0),
          x: sleep ? SPAWN.x : char.x,
          y: sleep ? SPAWN.y : char.y,
          quiz: sleep && char.quiz && char.quiz.phase !== "done"
            ? { ...char.quiz, phase: "lesson", questionIndex: 0, feedback: undefined, outcome: undefined, playerHp: char.quiz.playerMaxHp }
            : char.quiz,
        }));
      },
      restHearts: () => {
        update((char) => ({ ...char, hearts: 4 }));
      },
      meetPart: (partId, quality) => {
        update((char) => {
          const flags = new Set(char.storyFlags);
          const key = `part:${partId}`;
          let xp = char.xp;
          let level = char.level;
          if (!flags.has(key)) {
            flags.add(key);
            const leveled = addXp(level, xp, 15);
            xp = leveled.xp;
            level = leveled.level;
          }
          if (quality) flags.add(`c:${quality}`);
          return { ...char, xp, level, storyFlags: [...flags] };
        });
        if (quality) void reportBadge(character?.id ?? "", { type: "quality", id: quality });
      },
      rememberCharacters: (incoming) => {
        setSave((prev) => {
          const incomingIds = new Set(incoming.filter((entry) => entry?.id).map((entry) => entry.id));
          const localOnly = prev.characters.filter((entry) => entry?.id && !incomingIds.has(entry.id));
          return { ...prev, characters: [...incoming, ...localOnly] };
        });
      },
      addJournal: (feeling, note) => {
        update((char) => ({
          ...char,
          calm: Math.min(100, char.calm + 8),
          journal: [...char.journal, { feeling, note, at: Date.now() }].slice(-30),
        }));
      },
    backToTitle: () => {
      sound("click");
      setScreenState({ name: "title" });
    },
      createCharacter: (input) => {
        const char = makeCharacter(input);
        setSave((prev) => ({ ...prev, characters: [...prev.characters, char], activeId: char.id }));
        if (save.account) {
          void fetch("/api/characters", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${save.account.token}` },
            body: JSON.stringify({ character: char }),
          });
        }
        sound("fanfare", true);
        setScreenState({ name: "world" });
      },
      deleteCharacter: (id) => {
        setSave((prev) => ({
          ...prev,
          characters: prev.characters.filter((entry) => entry.id !== id),
          activeId: prev.activeId === id ? null : prev.activeId,
        }));
        if (save.account) {
          void fetch(`/api/characters/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${save.account.token}` } });
        }
        if (save.activeId === id) setScreenState({ name: "title" });
        sound("click");
      },
    resetAll: () => {
      setSave(emptySave());
      setScreenState({ name: "title" });
      setToast("All three journals were cleared from this browser.");
    },
    acceptQuest: (questId) => {
      const quest = getQuest(questId);
      if (!quest || !character) return;
      if (questStatus(character, quest) !== "available") {
        setToast("That quest is not open.");
        return;
      }
      update((char) =>
        char.activeQuestIds.includes(questId) ? char : { ...char, activeQuestIds: [...char.activeQuestIds, questId] },
      );
      sound("spell");
    },
    abandonQuest: (questId) => {
      update((char) => ({
        ...char,
        activeQuestIds: char.activeQuestIds.filter((id) => id !== questId),
        quiz: char.quiz?.questId === questId ? undefined : char.quiz,
      }));
      sound("click");
      setToast("Quest set aside.");
    },
    beginStudy: (questId) => {
      const quest = getQuest(questId);
      if (!quest || !character) return;
      if (questStatus(character, quest) === "locked") {
        setToast("Finish the earlier lesson in this chain first.");
        return;
      }
      if (character.quiz && character.quiz.questId !== questId && character.quiz.phase !== "done") {
        setToast("Finish or retreat from your current trial first.");
        return;
      }
      if (character.quiz?.questId === questId && character.quiz.phase !== "done") {
        setScreenState({ name: "quest", questId });
        return;
      }
      const study = CLASS_BY_ID[character.classId];
      const zone = ZONE_BY_ID[quest.zoneId];
      const session = createSession(
        getStats(character.level, study.bonus),
        getPerks(character, zone.subject, TALENTS, study.subject),
        quest,
        character.realmId,
      );
      update((char) => ({
        ...char,
        activeQuestIds:
          char.completedQuestIds.includes(questId) || char.activeQuestIds.includes(questId)
            ? char.activeQuestIds
            : [...char.activeQuestIds, questId],
        quiz: session,
      }));
      sound("spell");
      setScreenState({ name: "quest", questId });
    },
    claimTurnIn: (questId) => {
      const quest = QUEST_BY_ID[questId];
      const current = save.characters.find((entry) => entry.id === save.activeId);
      if (!quest || !current) return 0;
      const result = completeAtNpc(current, quest);
      if (!result.coins) return 0;
      update(() => result.char);
      return result.coins;
    },
    startQuestions: () => {
      update((char) => (char.quiz ? { ...char, quiz: beginQuestions(char.quiz) } : char));
      sound("click");
    },
    submitAnswer: (input) => {
      if (!character?.quiz) return;
      const snapshot = character.quiz;
      const quest = QUEST_BY_ID[snapshot.questId];
      const zone = ZONE_BY_ID[quest.zoneId];
      const resolved = resolveAnswer(snapshot, quest, input);
      if (resolved.error) {
        setToast(resolved.error);
        return;
      }
      update((char) => {
        if (!char.quiz || char.quiz.questId !== snapshot.questId || char.quiz.phase !== snapshot.phase) return char;
        if (char.quiz.questionIndex !== snapshot.questionIndex) return char;
        let next = addMastery({ ...char, quiz: resolved.session }, zone.subject, resolved.mastery);
        if (resolved.session.outcome === "victory") next = markReady(next, quest.id);
        return withAchievements(next);
      });
      const question = sessionQuestions(quest, snapshot)[snapshot.questionIndex];
      if (question && resolved.session.phase !== "retry" && question.type === "mc" && input.choice !== undefined) {
        void reportProgress(character.id, quest.id, question.id, input.choice, resolved.session.outcome === "victory");
      }
      const topic = zone.subject === "math" ? "count" : zone.subject === "art" ? "shape" : zone.subject === "language" ? "letter" : zone.subject === "history" ? "time" : zone.subject === "computing" ? "pattern" : undefined;
      if (resolved.session.feedback) {
        void reportBadge(character.id, {
          type: "answer",
          topic,
          firstTry: snapshot.phase === "quiz",
          correct: resolved.session.feedback.correct,
          hard: quest.difficulty === "hard" || quest.elite,
          usedHint: Boolean(question && snapshot.hintsRevealed.includes(question.id)),
        });
      }
      if (resolved.session.outcome === "victory" && (character.tries ?? 0) >= 1) void reportBadge(character.id, { type: "retryWin" });
      if (resolved.session.phase === "retry") sound("spell");
      else if (resolved.session.outcome === "victory") sound("fanfare");
      else if (!resolved.session.feedback?.correct) sound(quest.elite ? "hit" : "wrong");
      else sound("correct");
    },
    continueAfterFeedback: () => {
      update((char) => (char.quiz ? { ...char, quiz: advanceQuiz(char.quiz) } : char));
      sound("click");
    },
    useEliminate: () => {
      if (!character?.quiz) return;
      const snapshot = character.quiz;
      const quest = QUEST_BY_ID[snapshot.questId];
      const result = eliminateOne(snapshot, quest);
      if (result.error) {
        setToast(result.error);
        return;
      }
      update((char) => {
        if (!char.quiz || char.quiz.phase !== snapshot.phase || char.quiz.questionIndex !== snapshot.questionIndex) return char;
        return { ...char, quiz: result.session };
      });
      sound("spell");
    },
    useHint: () => {
      if (!character?.quiz) return;
      const snapshot = character.quiz;
      const quest = QUEST_BY_ID[snapshot.questId];
      const result = revealHint(snapshot, quest);
      if (result.error) {
        setToast(result.error);
        return;
      }
      update((char) => {
        if (!char.quiz || char.quiz.phase !== snapshot.phase || char.quiz.questionIndex !== snapshot.questionIndex) return char;
        return { ...char, quiz: result.session };
      });
      sound("spell");
    },
    retreat: () => {
      if (!character?.quiz) return;
      update((char) => ({ ...char, quiz: undefined }));
      sound("click");
      setScreenState({ name: "world" });
    },
    dismissResult: () => {
      update((char) => ({ ...char, quiz: undefined }));
      sound("click");
      setScreenState({ name: "world" });
    },
    retryQuest: () => {
      if (!character?.quiz) return;
      const quest = QUEST_BY_ID[character.quiz.questId];
      const study = CLASS_BY_ID[character.classId];
      const zone = ZONE_BY_ID[quest.zoneId];
        const session = createSession(
          getStats(character.level, study.bonus),
          getPerks(character, zone.subject, TALENTS, study.subject),
          quest,
          character.realmId,
        );
        update((char) => ({ ...char, quiz: session }));
      sound("spell");
    },
    spendTalent: (talentId) => {
      const talent = TALENTS.find((entry) => entry.id === talentId);
      if (!talent || !character) return;
      const check = canLearnTalent(character, talent, TALENTS);
      if (!check.ok) {
        setToast(check.reason ?? "That talent is sealed.");
        return;
      }
      update((char) => {
        const learned = learnTalent(char, talent, TALENTS);
        return learned.error ? char : withAchievements(learned.char);
      });
      sound("spell");
    },
    respec: () => {
      if (!character) return;
      const cost = respecCost(character.level);
      if (character.gold < cost) {
        setToast(`Respec costs ${cost} gold.`);
        return;
      }
      update((char) => ({ ...char, gold: char.gold - respecCost(char.level), talents: {} }));
      sound("spell");
      setToast("Talent points returned.");
    },
    equip: (itemId) => {
      const found = ITEM_BY_ID[itemId];
      if (!found || !character?.inventory.includes(itemId)) return;
      update((char) => ({ ...char, equipment: { ...char.equipment, [found.slot]: found.id } }));
      sound("click");
    },
    unequip: (slot) => {
      update((char) => {
        const equipment = { ...char.equipment };
        delete equipment[slot];
        return { ...char, equipment };
      });
      sound("click");
    },
    dress: (partial) => {
      update((char) => ({ ...char, appearance: { ...char.appearance, ...partial, worn: { ...char.appearance.worn, ...partial.worn } } }));
      sound("click");
    },
    setTitle: (title) => {
      update((char) => ({ ...char, activeTitle: title }));
      sound("click");
    },
    toggleSound: () => {
      if (!character) return;
      const next = !character.soundOn;
      update((char) => ({ ...char, soundOn: next }));
      if (next) playSound("spell", true);
    },
    dismissIntro: () => {
      setHelpOpen(false);
      update((char) => ({ ...char, seenIntro: true }));
    },
    openHelp: () => setHelpOpen(true),
  };

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
