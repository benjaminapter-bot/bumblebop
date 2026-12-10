import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { QUEST_BY_ID } from "../data/quests";
import { ZONES } from "../data/zones";
import { useGame } from "../game/context";
import { playSound, startAmbience, stopAmbience } from "../game/audio";
import { questStatus } from "../game/logic";
import { hazardsAt } from "../sim/hazards";
import { loseHeart, SLEEPY_LINE } from "../sim/hearts";
import { replay3, step3, yawFromFacing, type MoveCmd, type Pose3 } from "../sim/move3d";
import { RIDES, rideSpeed, rideUnlocked } from "../sim/rides";
import { groupPress, plateWait } from "../sim/plates";
import { FairMenu, FishingGame, Speedway, TomatoCatch } from "./Fair";
import { HiveStory } from "./HiveStory";
import { HIVE_GOAL, HELPER_WISPS, beeFlag, buzzCount, buzzId, freedHelpers, guideLines, wispFor } from "../sim/hive";
import { createHive, createMeadowFlowers, createWisp, poseBlooms, poseHive } from "../world/hive";
import { genericFogLine, lineById, openingFor, type Line } from "../story/lines";
import { labelFor, loadSettings, saveSettings, type ControlSettings } from "../world/bindings";
import { ACTORS, MAP_H, MAP_W, REGIONS, SPAWN, TILE, TILES, blockedPixel, type ActorSpot } from "../world/map";
import { WORLD_SCALE, mountScene, paintPerson, person } from "../world/scene3d";
import { groundAt } from "../world/terrain";
import { locomotionOf, poseFigure } from "../world/figure";
import { createGuide, poseGuide } from "../world/guide";
import { syncOutfit, tickOutfit } from "../world/outfit";
import { CABIN_DOOR, townShops } from "../world/town";
import { updateTownChunks } from "../world/footprints";
import { TownMap } from "./TownMap";
import { useWallet } from "../game/wallet";
import { GiftShop, HomeRoom } from "./TownPanels";
import { BagGrid, PiggyBank, giveItem } from "./BagBank";
import { PracticeGame } from "./Practice";
import { addToBag } from "../sim/bag";
import { getWallet, rememberBag } from "../game/wallet";
import { DialogueBox } from "./DialogueBox";
import { GATHER_NODES, GATHER_QUESTS, type GatherQuest } from "../data/gathers";
import { afterPickup, tryGather, turnInGather } from "../sim/gather";
import { actorMark, coinsForQuest, nearestMarked } from "../sim/turnin";
import { speak } from "../speech";
import { ABILITIES, castAbility } from "../sim/abilities";
import { grantGuestTurnIn, turnInQuest } from "../game/wallet";
import { reportBadge, useBadges } from "../game/badgeBook";
import { BADGE_BY_ID } from "../sim/badges";
import { EMOTE_BY_ID, EMOTES, QUICK_PHRASES, canonicalPhrase } from "../sim/emotes";

interface Peer {
  id: string;
  name: string;
  x: number;
  y: number;
  h?: number;
  yaw?: number;
  appearance: { robe: string; hair: string; skin: string; accent: string };
  emote?: string | null;
}

interface FloatText { id: number; text: string; x: number; y: number }

export function WorldView() {
  const game = useGame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const character = game.character;
  const [line, setLine] = useState<Line | null>(null);
  const [actor, setActor] = useState<ActorSpot | null>(null);
  const [puzzle, setPuzzle] = useState(false);
  const [lamps, setLamps] = useState([false, false, false, false, false]);
  const [chat, setChat] = useState<{ from: string; fromId?: string; text: string }[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;
  const [chatAllowed, setChatAllowed] = useState(true);
  const [blocked, setBlocked] = useState<string[]>([]);
  const bubbles = useRef<Record<string, { text: string; until: number }>>({});
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const [peers, setPeers] = useState<Peer[]>([]);
  const [target, setTarget] = useState<{ id: string; name: string; kind: string } | null>(null);
  const [menu, setMenu] = useState<"none" | "menu" | "keys">("none");
  const [settings, setSettings] = useState<ControlSettings>(() => loadSettings(game.save.account?.username));
  const [rebind, setRebind] = useState<string | null>(null);
  const [charges, setCharges] = useState(0);
  const [dodgeCd, setDodgeCd] = useState(0);
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [plates, setPlates] = useState<{ id: string; name: string; x: number; y: number; bubble?: string; mark?: string; fade?: number }[]>([]);
  const [doneJobs, setDoneJobs] = useState<string[]>([]);
  const [shopOpen, setShopOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [practice, setPractice] = useState<"gardener" | "baker" | null>(null);
  const [fair, setFair] = useState<"menu" | "tomato" | "fish" | "race" | null>(null);
  const groupLatch = useRef(false);
  const [ride, setRide] = useState<string | null>(null);
  const rideRef = useRef<string | null>(null);
  rideRef.current = ride;
  const flagsRef = useRef<string[]>([]);
  flagsRef.current = character?.storyFlags ?? [];
  const seenLevel = useRef(character?.level ?? 1);
  const [held, setHeld] = useState<string | null>(null);
  const bagToggle = useRef<() => void>(() => {});
  bagToggle.current = () => setBagOpen((open) => !open);
  const [homeOpen, setHomeOpen] = useState(false);
  const [visitId, setVisitId] = useState<string | undefined>(undefined);
  const wallet = useWallet();
  const outfitRef = useRef(wallet.equipped);
  outfitRef.current = wallet.equipped;
  const seenPlaces = useRef(new Set<string>());
  const markerRef = useRef<Record<string, "!" | "?">>({});
  const trailRef = useRef<{ x: number; y: number } | null>(null);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const stick = useRef({ x: 0, y: 0, id: -1, ox: 0, oy: 0 });
  const panelRef = useRef({ busy: false, targeted: false });
  const emoteRef = useRef<{ id: string; until: number } | null>(null);
  const [sleepy, setSleepy] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [spark, setSpark] = useState(false);
  const [sparkBurst, setSparkBurst] = useState(false);
  const [cue, setCue] = useState<string | null>(null);
  const [finale, setFinale] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [atCabin, setAtCabin] = useState(false);
  const cabinLatch = useRef(false);
  const lookRef = useRef(character?.appearance);
  lookRef.current = character?.appearance;
  const [hint, setHint] = useState("Hi! I am Bumble. Use W A S D to move. Hold the right mouse button to look around.");
  panelRef.current = {
    busy: menu !== "none" || emoteOpen || shopOpen || bagOpen || bankOpen || homeOpen || mapOpen || Boolean(fair) || Boolean(practice) || storyOpen || sleepy || puzzle || Boolean(actor) || finale || levelUp !== null,
    targeted: Boolean(target),
  };
  const [job, setJob] = useState<GatherQuest | null>(null);
  const [jobHave, setJobHave] = useState(0);
  const [jobReady, setJobReady] = useState(false);
  const [jobNote, setJobNote] = useState("");
  const jobRef = useRef<GatherQuest | null>(null);
  const gatherRef = useRef<(id: string) => void>(() => {});
  const nodeReady = useRef<Record<string, number>>({});
  const gatherGroup = useRef<THREE.Group | null>(null);
  jobRef.current = job;
  const heartsRef = useRef(character?.hearts ?? 4);
  heartsRef.current = character?.hearts ?? 4;
  const hitRings = useRef<Set<number>>(new Set());
  const calmMs = useRef(0);
  const [party, setParty] = useState<string[]>([]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const peersRef = useRef(peers);
  peersRef.current = peers;
  const uiLock = useRef(false);
  const quizRef = useRef(character?.quiz);
  quizRef.current = character?.quiz;
  const eliteLive = Boolean(character?.quiz && character.quiz.phase !== "done" && QUEST_BY_ID[character.quiz.questId]?.elite);
  uiLock.current = Boolean(line || puzzle || storyOpen || finale || emoteOpen || shopOpen || homeOpen || mapOpen || bagOpen || bankOpen || levelUp || practice || fair || menu !== "none" || chatOpen || (game.screen.name !== "world" && !eliteLive));
  const pose = useRef<Pose3>({
    x: character?.x ?? 0,
    z: character?.y ?? 0,
    h: 0,
    vy: 0,
    yaw: yawFromFacing(character?.facing ?? "down"),
    iframe: 0,
    dodgeCd: 0,
    dodgeT: 0,
  });
  const cam = useRef({ yaw: pose.current.yaw, pitch: 0.42, dist: settings.distance });
  const keys = useRef<Record<string, boolean>>({});
  const buttons = useRef({ left: false, right: false });
  const look = useRef(false);
  const seq = useRef(1);
  const pending = useRef<{ seq: number; dt: number; cmd: MoveCmd }[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const lastTap = useRef<Record<string, number>>({});
  const dodgeEdge = useRef(0);
  const dodgeLatch = useRef(false);
  const talkActor = useRef<ActorSpot | null>(null);
  const talkRef = useRef<() => void>(() => {});
  const cycleRef = useRef<() => void>(() => {});
  const slotRef = useRef<(slot: number) => void>(() => {});
  const cdUntil = useRef<number[]>(Array(9).fill(0));
  const [cds, setCds] = useState<number[]>(() => Array(9).fill(0));
  const lastQuiz = useRef("");
  const plateStamp = useRef(0);

  useEffect(() => {
    if (!character) return;
    startAmbience(character.soundOn);
    return () => stopAmbience();
  }, [character?.soundOn, character]);

  useEffect(() => {
    const token = game.save.account?.token;
    if (!token || !character) return;
    const ping = () => {
      void fetch("/api/play/pulse", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    };
    ping();
    const timer = window.setInterval(ping, 60000);
    return () => window.clearInterval(timer);
  }, [character?.id, game.save.account?.token]);

  useEffect(() => {
    if (!character) return;
    if (character.level > seenLevel.current) {
      setLevelUp(character.level);
      speak(`Level ${character.level}! You grew.`, "Bumble");
    }
    seenLevel.current = character.level;
  }, [character?.level, character?.id]);

  useEffect(() => {
    if (!character) return;
    if (buzzCount(character.storyFlags) >= HIVE_GOAL && !character.storyFlags.includes("hive-celebrated")) setFinale(true);
  }, [character?.storyFlags, character?.id]);

  useEffect(() => {
    if (!character) return;
    if (!character.storyFlags.includes("heard-bumble-story")) setStoryOpen(true);
    const token = game.save.account?.token;
    if (!token) return;
    void fetch("/api/safety", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((body) => { if (typeof body.chatBubbles === "boolean") setChatAllowed(body.chatBubbles); })
      .catch(() => undefined);
  }, [character?.id]);

  useEffect(() => {
    if (!character?.storyFlags || character.storyFlags.includes("met-ivo")) return;
    const first = lineById("ivo-1");
    if (first) setLine(first);
  }, [character?.id]);

  useEffect(() => {
    const quiz = character?.quiz;
    if (!quiz?.feedback) return;
    const key = `${quiz.questionIndex}:${quiz.feedback.title}:${quiz.phase}`;
    if (key === lastQuiz.current) return;
    lastQuiz.current = key;
    if (quiz.feedback.correct) {
      setCharges((n) => Math.min(9, n + 1));
      setFloats((rows) => [...rows, { id: Date.now(), text: "Answer strikes", x: 48, y: 42 }].slice(-6));
    }
  }, [character?.quiz]);

  useEffect(() => {
    if (!character || !game.save.account) return;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${proto}://${location.host}/ws?token=${game.save.account.token}&character=${character.id}`);
    wsRef.current = socket;
    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.t === "snap") setPeers(msg.players.filter((player: Peer) => player.id !== character.id));
      if (msg.t === "ack") {
        const fixed = applyAck(pose.current, pending.current, msg, (x, z) => blockedPixel(x, z));
        const error = Math.hypot(fixed.pose.x - pose.current.x, fixed.pose.z - pose.current.z);
        if (error > 28) pose.current = fixed.pose;
        pending.current = fixed.pending;
      }
      if (msg.t === "chat") {
        bubbles.current[msg.from] = { text: msg.text, until: performance.now() + 4500 };
        if (!blockedRef.current.includes(msg.from) && !blockedRef.current.includes(msg.fromId)) {
          setChat((rows) => [...rows, { from: msg.from, fromId: msg.fromId, text: msg.text }].slice(-8));
        }
      }
      if (msg.t === "emote" && msg.from === character.id) {
        const def = EMOTE_BY_ID[String(msg.id)];
        if (def) emoteRef.current = { id: def.id, until: performance.now() + (def.loop ? 8000 : def.ms) };
      }
      if (msg.t === "note") setChat((rows) => [...rows, { from: "Realm", text: msg.text }].slice(-8));
      if (msg.t === "party") setParty(msg.ids ?? []);
      if (msg.t === "invite") setChat((rows) => [...rows, { from: "Party", text: `${msg.from} invites you. Type /party accept ${msg.from}` }].slice(-8));
    };
    return () => {
      socket.close();
      wsRef.current = null;
    };
  }, [character?.id, game.save.account?.token]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !character) return;
    const view = mountScene(canvas);
    paintPerson(view.player, character.appearance.robe, character.appearance.hair, character.appearance.skin, character.appearance.accent);
    const npcs = new Map<string, THREE.Group>();
    for (const actor of ACTORS) {
      const hue = actor.kind === "boss" ? "#8a3030" : actor.kind === "wisp" ? "#d7e7ff" : "#6e3142";
      const mesh = person(hue, "#1c1a19", "#f0c9a0", "#e3c27a");
      if (actor.kind === "boss") mesh.scale.setScalar(1.45);
      mesh.position.set(actor.x * WORLD_SCALE, groundAt(actor.x, actor.y), actor.y * WORLD_SCALE);
      mesh.userData.actor = actor;
      view.scene.add(mesh);
      npcs.set(actor.id, mesh);
    }
    const markMeshes = new Map<string, { bang: THREE.Mesh; ask: THREE.Mesh; dot: THREE.Mesh }>();
    for (const [id, mesh] of npcs) {
      const bang = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.12), new THREE.MeshBasicMaterial({ color: "#ffe14a" }));
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: "#ffe14a" }));
      const ask = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 14), new THREE.MeshBasicMaterial({ color: "#ffd24a" }));
      bang.position.y = 2.2;
      dot.position.y = 1.86;
      ask.position.y = 2.15;
      bang.visible = false;
      dot.visible = false;
      ask.visible = false;
      mesh.add(bang, dot, ask);
      markMeshes.set(id, { bang, ask, dot });
    }
    const trailDots: THREE.Mesh[] = [];
    for (let index = 0; index < 8; index += 1) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffe38a", transparent: true, opacity: 0.92 }));
      dot.visible = false;
      view.scene.add(dot);
      trailDots.push(dot);
    }
    const PLATES = [
      { x: SPAWN.x - 36, y: SPAWN.y + 130 },
      { x: SPAWN.x + 12, y: SPAWN.y + 130 },
      { x: SPAWN.x + 60, y: SPAWN.y + 130 },
    ];
    const plateMeshes = PLATES.map((plate) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 16), new THREE.MeshLambertMaterial({ color: "#5a4632" }));
      mesh.position.set(plate.x * WORLD_SCALE, groundAt(plate.x, plate.y) + 0.08, plate.y * WORLD_SCALE);
      view.scene.add(mesh);
      return mesh;
    });
    const buddies = [person("#d07a3a", "#1c1a19", "#f0c9a0", "#e2b143"), person("#3d6fbf", "#1c1a19", "#f0c9a0", "#e2b143")];
    buddies.forEach((buddy) => {
      buddy.scale.setScalar(0.72);
      buddy.visible = false;
      view.scene.add(buddy);
    });
    let plateHold = 0;
    const gate = new THREE.Group();
    const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.16), new THREE.MeshLambertMaterial({ color: "#8a5a32" }));
    gateDoor.position.y = 0.85;
    const gatePostL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2, 0.18), new THREE.MeshLambertMaterial({ color: "#5a3a24" }));
    gatePostL.position.set(-0.85, 1, 0);
    const gatePostR = gatePostL.clone();
    gatePostR.position.x = 0.85;
    gate.add(gateDoor, gatePostL, gatePostR);
    gate.position.set(PLATES[1].x * WORLD_SCALE, groundAt(PLATES[1].x, PLATES[1].y + 36), (PLATES[1].y + 36) * WORLD_SCALE);
    view.scene.add(gate);
    const hive = createHive();
    hive.position.set(SPAWN.x * WORLD_SCALE, groundAt(SPAWN.x, SPAWN.y + 120), (SPAWN.y + 120) * WORLD_SCALE);
    view.scene.add(hive);
    const meadow = createMeadowFlowers();
    meadow.position.copy(hive.position);
    view.scene.add(meadow);
    const helpers = HELPER_WISPS.map((wisp, index) => {
      const blob = createWisp();
      const bee = createGuide("bee");
      bee.scale.setScalar(0.38);
      blob.visible = false;
      bee.visible = false;
      view.scene.add(blob, bee);
      return { wisp, blob, bee, index };
    });
    const turtle = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshLambertMaterial({ color: "#3f8f62" }));
    turtle.scale.set(1.35, 0.42, 1.1);
    turtle.visible = false;
    view.scene.add(turtle);
    const guide = createGuide("bee");
    guide.position.set(pose.current.x * WORLD_SCALE + 1.1, groundAt(pose.current.x, pose.current.z), pose.current.z * WORLD_SCALE + 0.4);
    view.scene.add(guide);
    let walkPhase = 0;
    let hintAt = 0;
    const gathers = new THREE.Group();
    for (const node of GATHER_NODES) {
      const color = node.color === "green" ? "#7dcea0" : node.color === "red" ? "#d24b3a" : "#e2b143";
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 7), new THREE.MeshLambertMaterial({ color }));
      mesh.position.set(node.x * WORLD_SCALE, groundAt(node.x, node.y) + 0.7, node.y * WORLD_SCALE);
      mesh.userData.gather = node.id;
      mesh.userData.questId = node.questId;
      gathers.add(mesh);
    }
    view.scene.add(gathers);
    gatherGroup.current = gathers;
    let raf = 0;
    let last = performance.now();
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.tagName === "INPUT" || (event.target as HTMLElement | null)?.tagName === "TEXTAREA" || chatOpenRef.current;
      if (event.type === "keydown" && event.code === "Escape") {
        if (chatOpenRef.current) {
          setChatOpen(false);
          return;
        }
        if (document.pointerLockElement) document.exitPointerLock();
        if (panelRef.current.busy) {
          setEmoteOpen(false);
          setMenu("none");
          setShopOpen(false);
          setBagOpen(false);
          setBankOpen(false);
          setHomeOpen(false);
          setMapOpen(false);
          setFair(null);
          setPractice(null);
          setStoryOpen(false);
          setSleepy(false);
          setPuzzle(false);
          setActor(null);
          setFinale(false);
          setLevelUp(null);
          if (game.screen.name !== "world") game.setScreen({ name: "world" });
          return;
        }
        if (panelRef.current.targeted) {
          setTarget(null);
          return;
        }
        setMenu("menu");
        return;
      }
      if (event.type === "keydown" && event.code === "KeyG" && !event.repeat && !typing) {
        event.preventDefault();
        setEmoteOpen((open) => !open);
        return;
      }
      if (typing && event.code !== "Escape") return;
      if (event.type === "keydown" && !event.repeat && rebind) return;
      keys.current[event.code] = event.type === "keydown";
      if (event.type !== "keydown" || event.repeat || uiLock.current) return;
      const bind = settingsRef.current.bindings;
      const now = performance.now();
      if ([bind.forward, bind.back, bind.strafeLeft, bind.strafeRight].includes(event.code)) {
        const prev = lastTap.current[event.code] ?? 0;
        if (now - prev < 280) dodgeEdge.current += 1;
        lastTap.current[event.code] = now;
      }
      if (event.code === bind.dodge) dodgeEdge.current += 1;
      if (event.code === bind.talk || event.code === bind.interact) talkRef.current();
      if (event.code === bind.jump) event.preventDefault();
      if (event.code === bind.target) {
        event.preventDefault();
        cycleRef.current();
      }
      if (event.code === bind.chat) {
        event.preventDefault();
        setChatOpen(true);
      }
      if (event.code === bind.map) setMenu("menu");
      if (event.code === bind.sheet) game.setScreen({ name: "sheet" });
      if (event.code === bind.talents || event.code === bind.talentsAlt) game.setScreen({ name: "sheet" });
      if (event.code === bind.log) game.setScreen({ name: "log" });
      if (event.type === "keydown" && (event.code === "KeyR" || event.code === "NumLock") && !event.repeat && !typing) {
        event.preventDefault();
        autorun = !autorun;
        return;
      }
      if (event.type === "keydown" && event.code === "Slash" && !event.repeat && !typing) {
        event.preventDefault();
        walking = !walking;
        return;
      }
      if (event.type === "keydown" && event.code === "KeyY" && !event.repeat && !typing) {
        event.preventDefault();
        const turtleRide = RIDES[0];
        const flags = flagsRef.current;
        if (!rideRef.current && !rideUnlocked(turtleRide, character?.level ?? 1, flags)) {
          speak("Visit Sunny at the fair, then press Y to ride the turtle.", "Bumble");
          return;
        }
        setRide((current) => (current ? null : "turtle"));
        return;
      }
      if (event.code === bind.bags) {
        event.preventDefault();
        bagToggle.current();
      }
      const slot = bind.action.indexOf(event.code);
      if (slot >= 0) slotRef.current(slot);
    };
    const down = (event: KeyboardEvent) => onKey(event);
    const up = (event: KeyboardEvent) => onKey(event);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let drag = 0;
    let lastX = 0;
    let lastY = 0;
    let camReady = false;
    const camPos = { x: 0, y: 0, z: 0 };
    let autorun = false;
    let walking = false;
    const aim = (dx: number, dy: number) => {
      const sens = settingsRef.current.sensitivity;
      const invert = settingsRef.current.invertY ? -1 : 1;
      cam.current.yaw -= dx * sens;
      cam.current.pitch = Math.max(0.12, Math.min(1.15, cam.current.pitch + dy * sens * invert));
    };
    const pick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointer, view.camera);
      const hits = raycaster.intersectObjects([...npcs.values(), ...view.remotes.values(), ...(gatherGroup.current?.children ?? [])], true);
      let group: THREE.Object3D | null = hits[0]?.object ?? null;
      while (group && !group.userData.actor && !group.userData.peerId && !group.userData.gather) group = group.parent;
      return group;
    };
    const onMouse = (event: MouseEvent) => {
      if (document.pointerLockElement === canvas) {
        drag += Math.abs(event.movementX) + Math.abs(event.movementY);
        aim(event.movementX, event.movementY);
      } else if (buttons.current.left && !buttons.current.right) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        drag += Math.abs(dx) + Math.abs(dy);
        aim(dx, dy);
      }
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onDown = (event: MouseEvent) => {
      drag = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      if (event.button === 2) {
        const hit = pick(event);
        const actor = hit?.userData.actor as ActorSpot | undefined;
        if (actor && Math.hypot(actor.x - pose.current.x, actor.y - pose.current.z) < 36) talkActor.current = actor;
        canvas.requestPointerLock();
        buttons.current.right = true;
      }
      if (event.button === 0) buttons.current.left = true;
      if (settingsRef.current.mouseLook) canvas.requestPointerLock();
    };
    const onUp = (event: MouseEvent) => {
      if (event.button === 0) {
        buttons.current.left = false;
        if (drag < 8) {
          const hit = pick(event);
          const actor = hit?.userData.actor as ActorSpot | undefined;
          if (hit?.userData.gather) gatherRef.current(String(hit.userData.gather));
          else if (actor) setTarget({ id: actor.id, name: actor.name, kind: actor.kind });
          else if (hit?.userData.peerId) {
            const peer = peersRef.current.find((item) => item.id === hit.userData.peerId);
            if (peer) setTarget({ id: peer.id, name: peer.name, kind: "player" });
          }
        }
      }
      if (event.button === 2) {
        buttons.current.right = false;
        if (drag < 12 && talkActor.current) talkRef.current();
        talkActor.current = null;
        if (!settingsRef.current.mouseLook && document.pointerLockElement === canvas) document.exitPointerLock();
      }
    };
    const onWheel = (event: WheelEvent) => {
      cam.current.dist = Math.max(3.2, Math.min(16, cam.current.dist + Math.sign(event.deltaY) * 0.6));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("mousemove", onMouse);
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: true });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const bind = settingsRef.current.bindings;
      const steer = buttons.current.right || settingsRef.current.mouseLook || look.current;
      const turnKeys = !settingsRef.current.strafeDefault && !steer;
      let forward = (keys.current[bind.forward] ? 1 : 0) - (keys.current[bind.back] ? 1 : 0);
      if (autorun && forward === 0) forward = 1;
      let strafe = (keys.current[bind.strafeRight] || keys.current[bind.strafeRightAlt] ? 1 : 0) - (keys.current[bind.strafeLeft] || keys.current[bind.strafeLeftAlt] ? 1 : 0);
      if (buttons.current.left && buttons.current.right) forward = 1;
      if (stick.current.y < -0.2) forward = Math.max(forward, -stick.current.y);
      if (stick.current.y > 0.2) forward = Math.min(forward, -stick.current.y);
      if (turnKeys) {
        if (keys.current[bind.strafeLeft] || stick.current.x < -0.25) pose.current.yaw += 2.1 * dt * (stick.current.x < -0.25 ? Math.abs(stick.current.x) : 1);
        if (keys.current[bind.strafeRight] || stick.current.x > 0.25) pose.current.yaw -= 2.1 * dt * (stick.current.x > 0.25 ? Math.abs(stick.current.x) : 1);
        strafe = (keys.current[bind.strafeRightAlt] ? 1 : 0) - (keys.current[bind.strafeLeftAlt] ? 1 : 0);
      } else if (Math.abs(stick.current.x) > 0.25) strafe += stick.current.x;
      const closeTalk = nearest(pose.current.x, pose.current.z);
      if (closeTalk && bind.talk === bind.strafeRightAlt && keys.current[bind.talk]) strafe = Math.max(-1, strafe - 1);
      const orbiting = buttons.current.left && !buttons.current.right;
      if (steer) pose.current.yaw = cam.current.yaw;
      else if (!orbiting) cam.current.yaw = approachAngle(cam.current.yaw, pose.current.yaw, 1 - Math.exp(-2.4 * dt));
      const dodge = dodgeEdge.current > 0;
      if (dodge) dodgeLatch.current = true;
      dodgeEdge.current = 0;
      const cmd: MoveCmd = {
        forward: uiLock.current ? 0 : forward,
        strafe: uiLock.current ? 0 : strafe,
        jump: !uiLock.current && Boolean(keys.current[bind.jump]),
        sprint: !walking,
        dodge: !uiLock.current && dodge,
        yaw: pose.current.yaw,
      };
      pose.current = step3(pose.current, cmd, dt, (x, z) => blockedPixel(x, z), rideSpeed(rideRef.current));
      const sentSeq = seq.current;
      pending.current.push({ seq: sentSeq, dt, cmd });
      seq.current += 1;
      if (pending.current.length > 90) pending.current.splice(0, pending.current.length - 90);
      const socket = wsRef.current;
      if (socket && socket.readyState === WebSocket.OPEN && Math.floor(now / 50) !== Math.floor((now - dt * 1000) / 50)) {
        socket.send(JSON.stringify({ t: "input", seq: sentSeq, forward: cmd.forward, strafe: cmd.strafe, jump: cmd.jump, sprint: cmd.sprint, dodge: dodgeLatch.current, yaw: cmd.yaw, ride: rideRef.current }));
        dodgeLatch.current = false;
      }
      const liveQuiz = quizRef.current;
      const elite = Boolean(liveQuiz && liveQuiz.phase !== "done" && QUEST_BY_ID[liveQuiz.questId]?.elite);
      const rings = elite ? hazardsAt(now, 11) : [];
      while (view.rings.children.length) {
        const old = view.rings.children[0] as THREE.Mesh;
        old.geometry.dispose();
        (old.material as THREE.Material).dispose();
        view.rings.remove(old);
      }
      for (const ring of rings) {
        const radius = Math.max(0.7, ring.r * WORLD_SCALE * 1.7);
        const mesh = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.72, radius, 28),
          new THREE.MeshBasicMaterial({ color: ring.phase === "warn" ? "#e4c78a" : "#d45448", side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set((pose.current.x + (ring.x - 220) * 0.55) * WORLD_SCALE, groundAt(pose.current.x, pose.current.z) + 0.08, (pose.current.z + (ring.y - 160) * 0.55) * WORLD_SCALE);
        view.rings.add(mesh);
        if (ring.phase === "hit" && pose.current.iframe <= 0 && !hitRings.current.has(ring.id)) {
          const centerX = pose.current.x + (ring.x - 220) * 0.55;
          const centerZ = pose.current.z + (ring.y - 160) * 0.55;
          if (Math.hypot(pose.current.x - centerX, pose.current.z - centerZ) < ring.r * 0.9) {
            hitRings.current.add(ring.id);
            const hit = loseHeart(heartsRef.current, false);
            calmMs.current = 0;
            if (hit.sleepy) {
              heartsRef.current = 4;
              pose.current = { ...pose.current, x: SPAWN.x, z: SPAWN.y, h: 0, vy: 0 };
              game.applyHearts(4, true);
              setSleepy(true);
            } else {
              heartsRef.current = hit.hearts;
              game.applyHearts(hit.hearts, false);
            }
          }
        }
      }
      calmMs.current += dt * 1000;
      if (calmMs.current >= 8000 && heartsRef.current < 4) {
        heartsRef.current += 1;
        calmMs.current = 0;
        game.restHearts();
      }
      for (const mesh of gatherGroup.current?.children ?? []) {
        const active = mesh.userData.questId === jobRef.current?.id;
        mesh.scale.setScalar(active ? 1 + Math.sin(now / 180) * 0.12 : 1);
      }
      const feet = pose.current.h + groundAt(pose.current.x, pose.current.z);
      const wornLook = lookRef.current;
      if (wornLook) paintPerson(view.player, wornLook.robe, wornLook.hair, wornLook.skin, wornLook.accent, wornLook.body);
      view.player.position.set(pose.current.x * WORLD_SCALE, feet + (rideRef.current ? 0.55 : 0), pose.current.z * WORLD_SCALE);
      turtle.visible = Boolean(rideRef.current);
      turtle.position.set(pose.current.x * WORLD_SCALE, groundAt(pose.current.x, pose.current.z) + 0.28, pose.current.z * WORLD_SCALE);
      const stood = PLATES.map((plate) => ({
        self: Math.hypot(pose.current.x - plate.x, pose.current.z - plate.y) < 26,
        pal: peersRef.current.some((peer) => Math.hypot(peer.x - plate.x, peer.y - plate.y) < 26),
      }));
      const playerOn = stood.some((spot) => spot.self);
      const friendsOn = stood.filter((spot) => spot.pal && !spot.self).length;
      const press = groupPress({ playerOn, friendsOn, plates: PLATES.length });
      let buddyIndex = 0;
      stood.forEach((spot, index) => {
        const material = plateMeshes[index].material as THREE.MeshLambertMaterial;
        const buddyHere = !spot.self && !spot.pal && playerOn && buddyIndex < press.buddies;
        material.color.set(spot.self || spot.pal || buddyHere ? "#7dcea0" : "#5a4632");
        if (buddyHere) {
          const buddy = buddies[buddyIndex];
          buddy.visible = true;
          buddy.position.set(PLATES[index].x * WORLD_SCALE, groundAt(PLATES[index].x, PLATES[index].y), PLATES[index].y * WORLD_SCALE);
          poseFigure(buddy, { locomotion: "idle", time: now / 1000, phase: 0 });
          buddyIndex += 1;
        }
      });
      for (let index = buddyIndex; index < buddies.length; index += 1) buddies[index].visible = false;
      const notes = buzzCount(flagsRef.current);
      poseHive(hive, now / 1000, notes);
      poseBlooms(meadow, notes);
      const freedIds = new Set(flagsRef.current.filter((flag) => flag.startsWith("bee:")).map((flag) => flag.slice(4)));
      const hiveFull = notes >= HIVE_GOAL;
      helpers.forEach((helper) => {
        const quest = GATHER_QUESTS.find((entry) => entry.id === helper.wisp.questId);
        const giver = quest ? npcs.get(quest.giverId) : undefined;
        const base = giver ? giver.position : hive.position;
        const sameGiver = helpers.filter((other) => {
          const otherQuest = GATHER_QUESTS.find((entry) => entry.id === other.wisp.questId);
          return otherQuest?.giverId === quest?.giverId;
        });
        const slot = Math.max(0, sameGiver.indexOf(helper));
        const angle = now / 900 + helper.index;
        if (freedIds.has(helper.wisp.questId)) {
          helper.blob.visible = false;
          helper.bee.visible = true;
          const home = hiveFull ? hive.position : base;
          const radius = hiveFull ? 2.1 + (helper.index % 4) * 0.35 : 0.85;
          const height = hiveFull ? 1.7 : 1.85;
          helper.bee.position.set(
            home.x + Math.cos(angle) * radius + (hiveFull ? 0 : (slot - 1) * 0.15),
            home.y + height + Math.sin(angle * 2) * 0.2,
            home.z + Math.sin(angle) * radius,
          );
        } else if (giver) {
          helper.bee.visible = false;
          helper.blob.visible = true;
          helper.blob.position.set(base.x + (slot - 1) * 0.45, base.y + 2.15 + Math.sin(angle * 2) * 0.08, base.z + 0.2);
        }
      });
      plateHold = press.ready ? plateHold + dt : 0;
      if (plateHold > plateWait(friendsOn) && !groupLatch.current) {
        groupLatch.current = true;
        setSpark(true);
        playSound("fanfare", true);
        grantGuestTurnIn(6);
        game.addFlag("group-quest");
        void reportBadge(character.id, { type: "group" });
        window.setTimeout(() => setSpark(false), 900);
      }
      if (groupLatch.current) gateDoor.position.y = 2.3;
      view.player.rotation.y = pose.current.yaw;
      view.player.rotation.z = 0;
      const moving = Math.abs(cmd.forward) + Math.abs(cmd.strafe) > 0.05 && !uiLock.current;
      const loco = locomotionOf({
        moving,
        sprint: cmd.sprint,
        airborne: pose.current.h > 0.2,
        dodging: pose.current.dodgeT > 0,
      });
      if (loco === "walk" || loco === "run") walkPhase += dt * (loco === "run" ? 13 : 8);
      if (emoteRef.current && emoteRef.current.until < now) emoteRef.current = null;
      if ((loco === "walk" || loco === "run") && emoteRef.current && EMOTE_BY_ID[emoteRef.current.id]?.loop) emoteRef.current = null;
      const showing = emoteRef.current?.id ?? null;
      poseFigure(view.player, { locomotion: loco, emote: showing, time: now / 1000, phase: walkPhase });
      syncOutfit(view.player, outfitRef.current);
      tickOutfit(view.player, now / 1000, showing);
      for (const mesh of npcs.values()) {
        const actor = mesh.userData.actor as { x: number; y: number } | undefined;
        const close = actor && showing && Math.hypot(actor.x - pose.current.x, actor.y - pose.current.z) < 48;
        poseFigure(mesh, { locomotion: "idle", emote: close ? showing : null, time: now / 1000, phase: 0 });
      }
      const focusX = pose.current.x * WORLD_SCALE;
      const focusZ = pose.current.z * WORLD_SCALE;
      const behindX = -Math.sin(pose.current.yaw);
      const behindZ = -Math.cos(pose.current.yaw);
      guide.position.x += (focusX + behindX * 1.35 + Math.cos(pose.current.yaw) * 0.85 - guide.position.x) * Math.min(1, dt * 5);
      guide.position.z += (focusZ + behindZ * 1.35 - Math.sin(pose.current.yaw) * 0.85 - guide.position.z) * Math.min(1, dt * 5);
      const guideGround = groundAt(guide.position.x / WORLD_SCALE, guide.position.z / WORLD_SCALE);
      guide.lookAt(focusX, guideGround + 0.5, focusZ);
      poseGuide(guide, now / 1000, loco === "jump" || loco === "dodge", guideGround);
      for (const [id, pair] of markMeshes) {
        const kind = markerRef.current[id] ?? "";
        pair.bang.visible = kind === "!";
        pair.dot.visible = kind === "!";
        pair.ask.visible = kind === "?";
        pair.bang.position.y = 2.2 + Math.sin(now / 220) * 0.08;
        pair.ask.rotation.z = now / 500;
      }
      const goal = trailRef.current;
      trailDots.forEach((dot, index) => {
        if (!goal) {
          dot.visible = false;
          return;
        }
        const t = (index + 1) / (trailDots.length + 1);
        dot.visible = true;
        dot.position.set(
          pose.current.x * WORLD_SCALE + (goal.x * WORLD_SCALE - pose.current.x * WORLD_SCALE) * t,
          groundAt(pose.current.x, pose.current.z) + 0.32 + Math.sin(now / 160 + index) * 0.1,
          pose.current.z * WORLD_SCALE + (goal.y * WORLD_SCALE - pose.current.z * WORLD_SCALE) * t,
        );
      });
      const dist = cam.current.dist;
      const pitch = cam.current.pitch;
      const desired = {
        x: focusX - Math.sin(cam.current.yaw) * dist * Math.cos(pitch),
        y: feet + 1.35 + Math.sin(pitch) * dist,
        z: focusZ - Math.cos(cam.current.yaw) * dist * Math.cos(pitch),
      };
      if (!camReady) {
        camPos.x = desired.x;
        camPos.y = desired.y;
        camPos.z = desired.z;
        camReady = true;
      } else {
        const glide = 1 - Math.exp(-8 * dt);
        camPos.x += (desired.x - camPos.x) * glide;
        camPos.y += (desired.y - camPos.y) * glide;
        camPos.z += (desired.z - camPos.z) * glide;
      }
      view.camera.position.set(camPos.x, camPos.y, camPos.z);
      keepCameraClear(camPos, focusX, feet + 1.05, focusZ);
      view.camera.position.set(camPos.x, camPos.y, camPos.z);
      view.camera.lookAt(focusX, feet + 1.05, focusZ);
      const seen = new Set<string>();
      for (const peer of peersRef.current) {
        seen.add(peer.id);
        let mesh = view.remotes.get(peer.id);
        if (!mesh) {
          mesh = person(peer.appearance.robe, peer.appearance.hair, peer.appearance.skin, peer.appearance.accent);
          mesh.userData.peerId = peer.id;
          view.scene.add(mesh);
          view.remotes.set(peer.id, mesh);
        }
        const prev = mesh.userData.prev as { x: number; z: number } | undefined;
        const moved = prev ? Math.hypot(peer.x - prev.x, peer.y - prev.z) : 0;
        mesh.userData.prev = { x: peer.x, z: peer.y };
        const speed = moved / Math.max(dt, 0.016);
        const peerLoco = locomotionOf({ moving: speed > 8, sprint: speed > 90, airborne: (peer.h ?? 0) > 0.2, dodging: false });
        let phase = Number(mesh.userData.phase ?? 0);
        if (peerLoco === "walk" || peerLoco === "run") phase += dt * (peerLoco === "run" ? 13 : 8);
        mesh.userData.phase = phase;
        poseFigure(mesh, { locomotion: peerLoco, emote: peer.emote, time: now / 1000, phase });
        mesh.position.lerp(new THREE.Vector3(peer.x * WORLD_SCALE, (peer.h ?? 0) + groundAt(peer.x, peer.y), peer.y * WORLD_SCALE), 0.22);
        if (peer.yaw !== undefined) mesh.rotation.y = peer.yaw;
      }
      for (const [id, mesh] of view.remotes) {
        if (!seen.has(id)) {
          view.scene.remove(mesh);
          view.remotes.delete(id);
        }
      }
      updateTownChunks(view.camera.position.x, view.camera.position.z);
      view.renderer.render(view.scene, view.camera);
      const nextPlates: { id: string; name: string; x: number; y: number; bubble?: string; mark?: string; fade?: number }[] = [];
      const project = (id: string, name: string, x: number, y: number, z: number, bubble?: string, mark?: string, fade = 1) => {
        const v = new THREE.Vector3(x, y, z).project(view.camera);
        if (v.z < 1) nextPlates.push({ id, name, x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, bubble, mark, fade });
      };
      const said = (name: string, emoteBubble?: string) => {
        const row = bubbles.current[name];
        if (row && row.until > now && !blockedRef.current.includes(name)) return row.text;
        return emoteBubble;
      };
      const mine = emoteRef.current && emoteRef.current.until > now ? EMOTE_BY_ID[emoteRef.current.id]?.bubble : undefined;
      project("self", character.name, focusX, feet + 1.85, focusZ, said(character.name, mine));
      for (const peer of peersRef.current) {
        const emoteBubble = peer.emote ? EMOTE_BY_ID[peer.emote]?.bubble : undefined;
        project(peer.id, peer.name, peer.x * WORLD_SCALE, (peer.h ?? 0) + groundAt(peer.x, peer.y) + 1.85, peer.y * WORLD_SCALE, blockedRef.current.includes(peer.id) ? undefined : said(peer.name, emoteBubble));
      }
      const nearActors = ACTORS
        .map((spot) => ({ spot, distance: Math.hypot(spot.x - pose.current.x, spot.y - pose.current.z) }))
        .filter((row) => row.distance < 28)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2);
      for (const { spot, distance } of nearActors) {
        const mesh = npcs.get(spot.id);
        if (mesh) project(spot.id, spot.name, mesh.position.x, mesh.position.y + 1.85, mesh.position.z, undefined, markerRef.current[spot.id], Math.max(0.45, 1 - distance / 36));
      }
      const nearbyShops = townShops()
        .map((shop) => ({ shop, distance: Math.hypot(shop.x * TILE - pose.current.x, shop.y * TILE - pose.current.z) }))
        .filter((row) => row.distance < 18)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 1);
      for (const { shop, distance } of nearbyShops) {
        project(`shop-${shop.n}-${shop.x}`, shop.n, shop.x * TILE * WORLD_SCALE, groundAt(shop.x * TILE, shop.y * TILE) + 2.3, shop.y * TILE * WORLD_SCALE, undefined, undefined, Math.max(0.55, 1 - distance / 22));
      }
      if (Math.hypot(pose.current.x - CABIN_DOOR.x, pose.current.z - CABIN_DOOR.y) < 70) {
        project("cabin-mail", `${character.name}'s cabin`, CABIN_DOOR.x * WORLD_SCALE, groundAt(CABIN_DOOR.x, CABIN_DOOR.y) + 1.3, CABIN_DOOR.y * WORLD_SCALE);
      }
      for (const helper of helpers) {
        const mesh = helper.bee.visible ? helper.bee : helper.blob.visible ? helper.blob : null;
        if (!mesh) continue;
        const gap = Math.hypot(mesh.position.x - focusX, mesh.position.z - focusZ);
        if (gap > 6) continue;
        const label = helper.bee.visible ? `${helper.wisp.name} the bee` : `${helper.wisp.name} the wisp`;
        project(`helper-${helper.wisp.questId}`, label, mesh.position.x, mesh.position.y + 0.45, mesh.position.z);
      }
      if (now - plateStamp.current > 120) {
        plateStamp.current = now;
        if (now - hintAt > 9000) {
          hintAt = now;
          const spot = nearest(pose.current.x, pose.current.z);
          const lines = guideLines(buzzCount(flagsRef.current));
          setHint(spot ? `Press F to talk to ${spot.name}. A finished job brings a buzz-note home.` : lines[Math.floor(now / 9000) % lines.length]);
        }
        for (const region of REGIONS) {
          const inside = pose.current.x >= region.x * TILE && pose.current.x <= (region.x + region.w) * TILE
            && pose.current.z >= region.y * TILE && pose.current.z <= (region.y + region.h) * TILE;
          if (inside && !seenPlaces.current.has(region.id)) {
            seenPlaces.current.add(region.id);
            void reportBadge(character.id, { type: "place", id: region.id });
          }
        }
        const doorGap = Math.hypot(pose.current.x - CABIN_DOOR.x, pose.current.z - CABIN_DOOR.y);
        if (doorGap < 18 && !cabinLatch.current) {
          cabinLatch.current = true;
          setHomeOpen(true);
        }
        if (doorGap > 42) cabinLatch.current = false;
        setAtCabin(doorGap < 40);
        setPlates(settleLabels(nextPlates, canvas.clientWidth, canvas.clientHeight));
        setDodgeCd(pose.current.dodgeCd);
        const stamp = performance.now();
        setCds(cdUntil.current.map((until) => Math.max(0, (until - stamp) / 800)));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const savePose = window.setInterval(() => {
      game.setWorldPose({ x: pose.current.x, y: pose.current.z, facing: facingFromYaw(pose.current.yaw) });
      setDodgeCd(pose.current.dodgeCd);
    }, 400);
    const onResize = () => view.resize();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(savePose);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousemove", onMouse);
      canvas.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("resize", onResize);
      view.dispose();
    };
  }, [character?.id]);

  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      for (let y = 0; y < MAP_H; y += 2) {
        for (let x = 0; x < MAP_W; x += 2) {
          const tile = TILES[y * MAP_W + x];
          ctx.fillStyle = tile === "water" ? "#2a7f9a" : tile === "road" ? "#8d929a" : tile === "path" || tile === "bridge" ? "#c4a06a" : tile === "park" || tile === "yard" ? "#7fbf6a" : tile === "tree" ? "#1d5a32" : tile === "rock" ? "#8d8a84" : "#3e8a4c";
          ctx.fillRect((x / MAP_W) * canvas.width, (y / MAP_H) * canvas.height, (2 / MAP_W) * canvas.width + 1, (2 / MAP_H) * canvas.height + 1);
        }
      }
      ctx.fillStyle = "#e4c78a";
      ctx.fillRect((pose.current.x / (MAP_W * TILE)) * canvas.width - 2, (pose.current.z / (MAP_H * TILE)) * canvas.height - 2, 4, 4);
      ctx.fillStyle = "#f0d056";
      if (jobRef.current) {
        const node = GATHER_NODES.find((entry) => entry.questId === jobRef.current?.id);
        if (node) {
          ctx.beginPath();
          ctx.strokeStyle = "#e2b143";
          ctx.arc((node.x / (MAP_W * TILE)) * canvas.width, (node.y / (MAP_H * TILE)) * canvas.height, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const spot of ACTORS) {
        if (spot.kind === "npc" || spot.kind === "boss") ctx.fillRect((spot.x / (MAP_W * TILE)) * canvas.width, (spot.y / (MAP_H * TILE)) * canvas.height, 3, 3);
      }
      const houseX = (CABIN_DOOR.x / (MAP_W * TILE)) * canvas.width;
      const houseY = (CABIN_DOOR.y / (MAP_H * TILE)) * canvas.height;
      ctx.fillStyle = "#e07a8a";
      ctx.beginPath();
      ctx.moveTo(houseX, houseY - 5);
      ctx.lineTo(houseX + 4, houseY);
      ctx.lineTo(houseX - 4, houseY);
      ctx.fill();
      ctx.fillStyle = "#f6ecd7";
      ctx.font = "8px sans-serif";
      ctx.fillText(character?.name ?? "Cabin", houseX + 6, houseY);
    };
    draw();
    const timer = window.setInterval(draw, 200);
    return () => window.clearInterval(timer);
  }, [character?.id]);

  if (!character) return null;
  const marksNow: Record<string, "!" | "?"> = {};
  const markPoints: { id: string; x: number; y: number; kind: "!" | "?" }[] = [];
  for (const spot of ACTORS) {
    if (spot.kind !== "npc" && spot.kind !== "boss") continue;
    const readyLesson = (character.readyQuestIds ?? []).some((id) => {
      const quest = QUEST_BY_ID[id];
      return Boolean(quest && (quest.giverId === spot.id || spot.questId === id));
    });
    const gatherReady = Boolean(job && jobReady && job.giverId === spot.id);
    const zone = ZONES.find((entry) => entry.id === spot.zoneId);
    const npc = zone?.npcs.find((entry) => entry.id === spot.id);
    const lessonIds = spot.questId ? [spot.questId] : (npc?.quests ?? []);
    const lessonOffer = lessonIds.some((id) => {
      const quest = QUEST_BY_ID[id];
      return Boolean(quest && questStatus(character, quest) === "available");
    });
    const gatherOffer = !job && GATHER_QUESTS.some((quest) => quest.giverId === spot.id && !doneJobs.includes(quest.id));
    const kind = actorMark({ ready: readyLesson || gatherReady, offer: lessonOffer || gatherOffer });
    if (!kind) continue;
    marksNow[spot.id] = kind;
    markPoints.push({ id: spot.id, x: spot.x, y: spot.y, kind });
  }
  markerRef.current = marksNow;
  const trailPick = nearestMarked(pose.current.x, pose.current.z, markPoints);
  trailRef.current = trailPick ? { x: trailPick.x, y: trailPick.y } : null;
  const near = nearest(pose.current.x, pose.current.z);
  const active = character.activeQuestIds.map((id) => QUEST_BY_ID[id]?.title).filter(Boolean).slice(0, 4);

  function talk() {
    const spot = talkActor.current ?? nearest(pose.current.x, pose.current.z);
    talkActor.current = null;
    if (!spot || !character) return;
    if (spot.kind === "breath" || spot.kind === "journal") {
      game.restHearts();
      playSound("spell", character.soundOn);
      setSpark(true);
      window.setTimeout(() => setSpark(false), 900);
      return;
    }
    if (spot.kind === "wisp") {
      const lost = HELPER_WISPS.find((wisp) => !character.storyFlags.includes(beeFlag(wisp.questId)));
      setJobNote(lost ? lost.lost : "The sprites are buzzing.");
      return;
    }
    if (spot.kind === "sign") return game.setScreen({ name: "parents" });
    if (spot.kind === "puzzle") return setPuzzle(true);
    if (spot.id === "gift-shop") return setShopOpen(true);
    if (spot.id === "banker-penny") return setBankOpen(true);
    if (spot.id === "sunny-fair") {
      game.addFlag("fair-visit");
      return setFair("menu");
    }
    if (spot.kind === "npc" || spot.kind === "boss") {
      setActor(spot);
      setLine(null);
      setTarget({ id: spot.id, name: spot.name, kind: spot.kind });
      return;
    }
    const node = GATHER_NODES.find((entry) => Math.hypot(entry.x - pose.current.x, entry.y - pose.current.z) < 42 && entry.questId === jobRef.current?.id);
    if (node) {
      gatherRef.current(node.id);
      return;
    }
    const opening = openingFor(spot.id, character.storyFlags);
    setActor(spot);
    setTarget({ id: spot.id, name: spot.name, kind: spot.kind });
    setLine(opening ? lineById(opening) ?? genericFogLine(spot.name) : genericFogLine(spot.name));
  }
  gatherRef.current = (id: string) => {
    const quest = jobRef.current;
    const node = GATHER_NODES.find((entry) => entry.id === id);
    if (!quest || !node || node.questId !== quest.id) return;
    if (Math.hypot(node.x - pose.current.x, node.y - pose.current.z) > 48) {
      setJobNote("Walk closer to shake it.");
      return;
    }
    const result = tryGather(node, quest, performance.now(), nodeReady.current[id] ?? 0);
    nodeReady.current[id] = result.readyAt;
    if (!result.ok) {
      setJobNote(result.note);
      speak(result.note);
      return;
    }
    const packed = addToBag(getWallet().bag, node.itemId);
    if (packed.ok) rememberBag(packed.items);
    const next = afterPickup(jobHave, quest);
    setJobHave(next.have);
    setJobReady(next.ready);
    setJobNote(next.halfway ?? next.speak);
    speak(next.halfway ?? next.speak);
    playSound("spell", character.soundOn);
  };
  talkRef.current = talk;
  cycleRef.current = cycleTarget;
  slotRef.current = useSlot;

  function cycleTarget() {
    const options = [
      ...ACTORS.filter((spot) => spot.kind === "npc" || spot.kind === "boss").map((spot) => ({ id: spot.id, name: spot.name, kind: spot.kind, d: Math.hypot(spot.x - pose.current.x, spot.y - pose.current.z) })),
      ...peersRef.current.map((peer) => ({ id: peer.id, name: peer.name, kind: "player", d: Math.hypot(peer.x - pose.current.x, peer.y - pose.current.z) })),
    ].filter((item) => item.d < 80).sort((a, b) => a.d - b.d);
    if (!options.length) return;
    const index = options.findIndex((item) => item.id === target?.id);
    const next = options[(index + 1) % options.length];
    setTarget({ id: next.id, name: next.name, kind: next.kind });
  }

  function nearestFoe() {
    let best = 999;
    let name = "";
    for (const spot of ACTORS) {
      if (spot.kind !== "npc" && spot.kind !== "boss") continue;
      const dist = Math.hypot(spot.x - pose.current.x, spot.y - pose.current.z);
      if (dist < best) {
        best = dist;
        name = spot.name;
      }
    }
    return { name, dist: best };
  }

  function useSlot(slot: number) {
    const foe = nearestFoe();
    const targetDist = target ? Math.hypot((ACTORS.find((spot) => spot.id === target.id)?.x ?? pose.current.x) - pose.current.x, (ACTORS.find((spot) => spot.id === target.id)?.y ?? pose.current.z) - pose.current.z) : null;
    const result = castAbility(slot, target ? targetDist : null, foe.dist < 900 ? foe.dist : null);
    if (result.effect === "none") return;
    cdUntil.current[slot] = performance.now() + result.cooldown;
    if (result.effect === "spark") {
      setSparkBurst(true);
      window.setTimeout(() => setSparkBurst(false), 900);
      playSound("spell", character?.soundOn !== false);
      speak(result.speak);
      setFloats((rows) => [...rows, { id: Date.now(), text: `✨ ${result.amount}`, x: 48, y: 42 }].slice(-6));
      return;
    }
    if (result.effect === "cue") {
      setCue(result.icon + " " + result.speak);
      speak(result.speak);
      window.setTimeout(() => setCue(null), 1600);
      return;
    }
    if (result.effect === "emote") {
      playEmote(result.emote);
      if (result.speak) {
        speak(result.speak);
        setSparkBurst(true);
        window.setTimeout(() => setSparkBurst(false), 900);
      }
      return;
    }
    if (result.effect === "talk") {
      talkRef.current();
      return;
    }
    if (result.effect === "dodge") {
      dodgeEdge.current += 1;
      return;
    }
    if (result.effect === "open-map") setMapOpen(true);
    if (result.effect === "open-sheet") game.setScreen({ name: "sheet" });
  }

  function bringNote(id: string) {
    if (!character || character.storyFlags.includes(buzzId(id))) return;
    game.addFlag(buzzId(id));
    setSpark(true);
    playSound("hum", character.soundOn);
    window.setTimeout(() => setSpark(false), 1600);
    if (buzzCount([...character.storyFlags, buzzId(id)]) >= HIVE_GOAL) setFinale(true);
  }

  function sendPhrase(text: string) {
    const phrase = canonicalPhrase(text);
    if (!phrase || !character || !chatAllowed) return;
    setChatOpen(false);
    bubbles.current[character.name] = { text: phrase, until: performance.now() + 4500 };
    const socket = wsRef.current;
    if (phrase === "Want to play?" && target?.kind === "player" && socket) socket.send(JSON.stringify({ t: "invite", id: target.id }));
    if (phrase === "Hello!") void reportBadge(character.id, { type: "phrase", id: "hi" });
    if (phrase === "Thank you!") void reportBadge(character.id, { type: "phrase", id: "thanks" });
    if (phrase === "Nice try!") void reportBadge(character.id, { type: "phrase", id: "nice-job" });
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "chat", text: phrase }));
    else setChat((rows) => [...rows, { from: character.name, text: phrase }].slice(-8));
  }

  function playEmote(id: string) {
    const def = EMOTE_BY_ID[id];
    if (!def || !character) return;
    emoteRef.current = { id, until: performance.now() + (def.loop ? 8000 : def.ms) };
    setEmoteOpen(false);
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "emote", id }));
  }

  function patchSettings(next: ControlSettings) {
    setSettings(next);
    cam.current.dist = next.distance;
    saveSettings(next, game.save.account?.username, game.save.account?.token);
  }

  const badges = useBadges();
  const favorite = badges.progress.favorite ? BADGE_BY_ID[badges.progress.favorite] : undefined;
  const heartCount = character.hearts ?? 4;
  const red = lamps.filter(Boolean).length;
  const blue = lamps.length - red;
  const actions = ABILITIES;

  return (
    <div className="world3d" data-testid="world-3d">
      <canvas ref={canvasRef} className="view3d" data-testid="view3d" />
      <div
        className="joystick"
        data-testid="move-stick"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          stick.current = { x: 0, y: 0, id: event.pointerId, ox: event.clientX, oy: event.clientY };
        }}
        onPointerMove={(event) => {
          if (stick.current.id !== event.pointerId) return;
          stick.current.x = Math.max(-1, Math.min(1, (event.clientX - stick.current.ox) / 42));
          stick.current.y = Math.max(-1, Math.min(1, (event.clientY - stick.current.oy) / 42));
        }}
        onPointerUp={() => {
          stick.current = { x: 0, y: 0, id: -1, ox: 0, oy: 0 };
        }}
      />
      {plates.map((plate) => (
        <div key={plate.id} className="nameplate" style={{ left: plate.x, top: plate.y, opacity: plate.fade ?? 1 }}>
          {plate.mark && <b className={plate.mark === "?" ? "mark-q" : "mark-bang"}>{plate.mark}</b>}
          {plate.bubble && <span className="speech-bubble">{plate.bubble}</span>}
          {plate.name}
          {plate.id === "self" && favorite && <small className="fav-badge">{favorite.emoji} {favorite.name}</small>}
        </div>
      ))}
      {floats.map((item) => (
        <div key={item.id} className="ftext" style={{ left: `${item.x}%`, top: `${item.y}%` }}>{item.text}</div>
      ))}
      <div className="unit-frame player-frame" data-testid="unit-frames">
        <strong>{character.name}</strong>
        <div className="heart-meter" data-testid="heart-meter" aria-label={`${heartCount} hearts`}>
          {Array.from({ length: 4 }, (_, index) => <span key={index} className={index < heartCount ? "on" : ""}>♥</span>)}
        </div>
        <small>Level {character.level}</small>
      </div>
      {target && (
        <div className="unit-frame target-frame" data-testid="target-frame">
          <strong>{target.name}</strong>
          <small>{target.kind}</small>
          {target.kind === "player" && (
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => {
                setBlocked((list) => [...list, target.id, target.name]);
                wsRef.current?.send(JSON.stringify({ t: "block", id: target.id }));
              }}>Block</button>
              <button className="btn" type="button" onClick={() => wsRef.current?.send(JSON.stringify({ t: "report", id: target.id }))}>Report</button>
              <button className="btn" type="button" onClick={() => { setVisitId(target.id); setHomeOpen(true); }}>Visit home</button>
            </div>
          )}
          {held && (
            <button className="btn primary" type="button" data-testid="give-item" onClick={() => {
              const result = giveItem(getWallet().bag, held, target.kind === "player" ? null : target.id);
              if (!result || !character) return;
              rememberBag(result.items);
              game.grantXp(result.xp);
              playSound("spell", character.soundOn);
              setSpark(true);
              window.setTimeout(() => setSpark(false), 900);
              if (job && target.id === job.giverId && (held === job.itemId || result.xp >= 8)) {
                const next = afterPickup(jobHave, job);
                setJobHave(next.have);
                setJobReady(next.ready);
                if (result.xp >= 8) grantGuestTurnIn(4);
              }
              void reportBadge(character.id, { type: "gift" });
              if (target.kind === "player") wsRef.current?.send(JSON.stringify({ t: "gift", id: target.id }));
              setHeld(null);
            }}>Give {held.replace(/-/g, " ")}</button>
          )}
          <div className="hp-bar foe"><div style={{ width: "100%" }} /></div>
        </div>
      )}
      {party.length > 1 && (
        <div className="party-frames">
          {party.filter((id) => id !== character.id).map((id) => <div key={id} className="unit-frame">{peers.find((peer) => peer.id === id)?.name ?? "Ally"}</div>)}
        </div>
      )}
      <aside className="tracker" data-testid="quest-tracker">
        <p data-testid="hive-meter">{buzzCount(character.storyFlags)}/{HIVE_GOAL} buzz-notes</p>
        <p data-testid="helper-bees">Helper bees freed: {freedHelpers(character.storyFlags).length} / {HELPER_WISPS.length}</p>
        {job && <p>{jobHave} of {job.need} {job.itemLabel}</p>}
        {jobNote && <p>{jobNote}</p>}
        {active.length ? active.map((title) => <p key={title}>{title}</p>) : !job && <p>Look for a yellow star. That is a job.</p>}
      </aside>
      <canvas ref={miniRef} className="minimap" width={140} height={100} data-testid="minimap" onClick={() => setMapOpen(true)} />
      {atCabin && !homeOpen && <button className="btn talk-btn" type="button" onClick={() => setHomeOpen(true)}>Go inside</button>}
      {mapOpen && <TownMap name={character.name} onClose={() => setMapOpen(false)} />}
      <div className="action-bar" data-testid="action-bar">
        {actions.map((label, index) => (
          <button key={label.id} className="slot" type="button" title={`${label.name} (${index + 1})`} aria-label={label.name} onClick={() => useSlot(index)}>
            <b>{label.icon}</b>
            <span>{index + 1}</span>
            {(index === 4 ? dodgeCd > 0 : cds[index] > 0) && <i style={{ ["--cd" as string]: `${Math.min(100, (index === 4 ? dodgeCd / 1.15 : cds[index]) * 100)}%` }} />}
            {index === 0 && charges > 0 && <em>{charges}</em>}
          </button>
        ))}
      </div>
      {spark && <div className="buzz-spark" data-testid="buzz-spark">♪ A buzz-note hums home!</div>}
      {sparkBurst && <div className="spark-burst" data-testid="spark-burst">✨ Spark!</div>}
      {cue && <div className="spark-burst" data-testid="ability-cue">{cue}</div>}
      {storyOpen && <HiveStory onClose={() => {
        const first = !flagsRef.current.includes("heard-bumble-story");
        game.addFlag("heard-bumble-story");
        setStoryOpen(false);
        if (first) playSound("hum", character.soundOn);
      }} />}
      {finale && (
        <div className="panel calm-card hive-finale" data-testid="hive-finale">
          <div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ background: ["#f2c14b", "#e07a8a", "#d7e7ff", "#7dcea0", "#fff"][index % 5], left: `${(index * 17) % 100}%`, animationDelay: `${index * 0.08}s` }} />)}</div>
          <h2>Bumble-BOP!</h2>
          <p>{freedHelpers(character.storyFlags).length} helper bees fly in.</p>
          <p>{freedHelpers(character.storyFlags).map((wisp) => wisp.name).join(", ") || "Free a side-quest wisp and it will fly in too."}</p>
          <p>Badge: Hive Hero</p>
          <button className="btn" type="button" onClick={() => speak("Bumble-BOP! The meadow is humming. The wisps came back as helper bees.", "Bumble")}>Read to me</button>
          <button className="btn primary" type="button" onClick={() => {
            game.addFlag("hive-celebrated");
            void reportBadge(character.id, { type: "hive" });
            setFinale(false);
          }}>Hum along</button>
        </div>
      )}
      {!chatOpen && <div className="guide-hint" data-testid="guide-hint">
        <strong>Bumble</strong>
        <p>{hint}</p>
        <button className="btn" type="button" onClick={() => speak(hint, "Bumble")}>Read to me</button>
      </div>}
      {emoteOpen && (
        <div className="emote-wheel" data-testid="emote-wheel">
          {EMOTES.map((emote) => (
            <button key={emote.id} className="emote-pic" type="button" title={emote.label} aria-label={emote.label} data-testid={`emote-${emote.id}`} onMouseEnter={() => speak(emote.label)} onFocus={() => speak(emote.label)} onClick={() => { speak(emote.label); playEmote(emote.id); }}>
              <span>{emote.bubble}</span>
            </button>
          ))}
        </div>
      )}
      {near && <button className="btn talk-btn" type="button" onClick={talk}>Talk (F / right-click)</button>}
      <div className="chat-box" data-testid="safe-chat">
        {chat.filter((row) => !blocked.includes(row.from) && !blocked.includes(row.fromId ?? "")).map((row, index) => <p key={`${row.from}-${index}`}><b>{row.from}:</b> {row.text}</p>)}
        {chatOpen && chatAllowed && (
          <div className="phrase-menu">
            {QUICK_PHRASES.map((phrase) => (
              <button key={phrase} className="btn" type="button" onClick={() => sendPhrase(phrase)}>{phrase}</button>
            ))}
          </div>
        )}
        {chatOpen && !chatAllowed && <p>Chat is resting. A grown-up turned it off.</p>}
        {chatOpen && <button className="btn ghost" type="button" onClick={() => setChatOpen(false)}>Close</button>}
      </div>
      {line && (
        <DialogueBox
          line={line}
          onAdvance={(next) => setLine(next ? lineById(next) ?? null : null)}
          onChoice={(choice) => {
            if (choice.flag) game.addFlag(choice.flag);
            setLine(lineById(choice.next) ?? null);
          }}
        />
      )}
      {actor && (actor.kind === "npc" || actor.kind === "boss") && (
        <div className="panel quest-pop" data-testid="npc-talk">
          <h2>{actor.name}</h2>
          {HELPER_WISPS.filter((wisp) => GATHER_QUESTS.find((quest) => quest.id === wisp.questId)?.giverId === actor.id).map((wisp) => (
            <p key={wisp.questId}>{character.storyFlags.includes(beeFlag(wisp.questId)) ? `${wisp.name} the bee` : wisp.lost}</p>
          ))}
          {job && jobReady && actor.id === job.giverId && (
            <button className="btn primary" type="button" data-testid="gather-turnin" onClick={() => {
              const result = turnInGather(jobHave, job, true);
              if (!result.ok) return;
              grantGuestTurnIn(result.coins);
              playSound("fanfare", character.soundOn);
              const wisp = wispFor(job.id);
              const freedLine = wisp && !character.storyFlags.includes(beeFlag(job.id)) ? ` ${wisp.name} buzzes.` : "";
              if (wisp) {
                game.addFlag(beeFlag(job.id));
                void reportBadge(character.id, { type: "wisp", id: job.id });
              }
              speak(`${job.giverName} says thank you. ${result.coins} coins. A buzz-note hums home.${freedLine}`, job.giverName);
              bringNote(job.id);
              setDoneJobs((ids) => [...ids, job.id]);
              setJob(null);
              setJobReady(false);
              setActor(null);
            }}>{job.baked} Take {job.coins} coins</button>
          )}
          {(character.readyQuestIds ?? []).map((id) => QUEST_BY_ID[id]).filter((quest) => quest && (quest.giverId === actor.id || actor.questId === quest.id)).map((quest) => (
            <button key={quest.id} className="btn primary" type="button" data-testid="quest-turnin" onClick={() => {
              void (async () => {
                if (game.save.account) {
                  const result = await turnInQuest(character.id, quest.id);
                  if (!result.ok) {
                    setJobNote(result.error ?? "Finish the lesson, then walk back.");
                    return;
                  }
                  game.claimTurnIn(quest.id);
                  speak(`${actor.name} gives you ${result.gained} coins. A buzz-note hums home.`, actor.name);
                  bringNote(quest.id);
                } else {
                  const coins = game.claimTurnIn(quest.id);
                  if (!coins) return;
                  grantGuestTurnIn(coins);
                  speak(`${actor.name} gives you ${coins} coins. A buzz-note hums home.`, actor.name);
                  bringNote(quest.id);
                }
                playSound("fanfare", character.soundOn);
                setActor(null);
              })();
            }}>Turn in {quest.title}. {coinsForQuest(quest)} coins</button>
          ))}
          {!job && GATHER_QUESTS.filter((quest) => quest.giverId === actor.id && !doneJobs.includes(quest.id)).map((quest) => (
            <button key={quest.id} className="btn" type="button" data-testid="gather-offer" onClick={() => {
              setJob(quest);
              setJobHave(0);
              setJobReady(false);
              setJobNote(quest.fact);
              speak(`${quest.ask} ${quest.fact}`, actor.name);
              setActor(null);
            }}>{quest.ask}</button>
          ))}
          {actor.id === "farmer-nia" && <button className="btn" type="button" onClick={() => { setActor(null); setPractice("gardener"); }}>Practice gardening</button>}
          {actor.id === "baker-oto" && <button className="btn" type="button" onClick={() => { setActor(null); setPractice("baker"); }}>Practice cooking</button>}
          <button className="btn" type="button" onClick={() => openQuest(actor, game)}>Let's learn</button>
          <button className="btn ghost" type="button" onClick={() => setActor(null)}>Walk on</button>
        </div>
      )}
      {shopOpen && <GiftShop onClose={() => setShopOpen(false)} />}
      {bagOpen && <BagGrid selected={held} onSelect={setHeld} onClose={() => setBagOpen(false)} />}
      {bankOpen && <PiggyBank onClose={() => setBankOpen(false)} />}
      {levelUp && (
        <div className="panel calm-card level-up" data-testid="level-up">
          <h2>Level {levelUp}!</h2>
          <p>You grew. Bumble is doing a little hop.</p>
          <button className="btn primary" type="button" onClick={() => setLevelUp(null)}>Yay!</button>
        </div>
      )}
      {practice && <PracticeGame professionId={practice} onClose={() => setPractice(null)} />}
      {fair === "menu" && <FairMenu onClose={() => setFair(null)} onPick={setFair} />}
      {fair === "tomato" && <TomatoCatch onClose={() => setFair(null)} />}
      {fair === "fish" && <FishingGame onClose={() => setFair(null)} />}
      {fair === "race" && <Speedway onClose={() => setFair(null)} />}
      {ride && <p className="ride-note" data-testid="turtle-ride">Riding the turtle. Press R to hop off.</p>}
      {homeOpen && <HomeRoom visitId={visitId} onClose={() => { setHomeOpen(false); setVisitId(undefined); }} />}
      {sleepy && (
        <div className="panel sleepy-card" data-testid="sleepy-respawn">
          <h2>Nap spot</h2>
          <p>{SLEEPY_LINE}</p>
          <button className="btn primary" type="button" onClick={() => setSleepy(false)}>Ready</button>
        </div>
      )}
      {puzzle && (
        <div className="panel calm-card">
          <h2>Ratio lanterns</h2>
          <p>Make red:blue simplify to 2:3.</p>
          <div className="mote-row">
            {lamps.map((on, index) => (
              <button key={index} className={on ? "mote on" : "mote"} type="button" onClick={() => setLamps((row) => row.map((value, i) => (i === index ? !value : value)))}>{on ? "Red" : "Blue"}</button>
            ))}
          </div>
          <button className="btn primary" type="button" disabled={!(red * 3 === blue * 2 && red > 0)} onClick={() => { game.addFlag("ratio-puzzle"); setPuzzle(false); }}>The bridge agrees</button>
        </div>
      )}
      {menu !== "none" && (
        <div className="panel key-panel" data-testid="keybinds">
          <h2>{menu === "keys" ? "Key bindings" : "Menu"}</h2>
          {menu === "menu" && (
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => { setMenu("none"); setStoryOpen(true); }}>Bumble's story</button>
              <button className="btn" type="button" onClick={() => setMenu("keys")}>Buttons</button>
              <button className="btn" type="button" onClick={() => game.setScreen({ name: "sheet" })}>Character</button>
              <button className="btn" type="button" onClick={() => setMenu("none")}>Resume</button>
              <button className="btn ghost" type="button" onClick={() => { setMenu("none"); game.backToTitle(); }}>Leave world</button>
            </div>
          )}
          {menu === "keys" && (
            <>
              <label>Mouse sensitivity <input type="range" min={0.0008} max={0.006} step={0.0001} value={settings.sensitivity} onChange={(event) => patchSettings({ ...settings, sensitivity: Number(event.target.value) })} /></label>
              <label><input type="checkbox" checked={settings.invertY} onChange={(event) => patchSettings({ ...settings, invertY: event.target.checked })} /> Invert Y</label>
              <label>Camera distance <input type="range" min={3.2} max={16} step={0.2} value={settings.distance} onChange={(event) => patchSettings({ ...settings, distance: Number(event.target.value) })} /></label>
              <label><input type="checkbox" checked={settings.strafeDefault} onChange={(event) => patchSettings({ ...settings, strafeDefault: event.target.checked })} /> A and D slide sideways. Off means A and D turn.</label>
              <label><input type="checkbox" checked={settings.mouseLook} onChange={(event) => patchSettings({ ...settings, mouseLook: event.target.checked })} /> Mouse-look always on (Esc releases)</label>
              <div className="bind-grid">
                {(["forward", "back", "strafeLeft", "strafeRight", "strafeLeftAlt", "strafeRightAlt", "jump", "sprint", "dodge", "interact", "talk"] as const).map((name) => (
                  <button key={name} className="btn" type="button" onClick={() => setRebind(name)} onKeyDown={(event) => {
                    if (rebind !== name) return;
                    event.preventDefault();
                    patchSettings({ ...settings, bindings: { ...settings.bindings, [name]: event.code } });
                    setRebind(null);
                  }}>
                    {name.replace(/([A-Z])/g, " $1")}: {rebind === name ? "Press a key" : labelFor(settings.bindings[name])}
                  </button>
                ))}
              </div>
              <button className="btn primary" type="button" onClick={() => setMenu("none")}>Done</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function nearest(x: number, z: number): ActorSpot | null {
  let best: ActorSpot | null = null;
  let dist = 36;
  for (const spot of ACTORS) {
    const gap = Math.hypot(spot.x - x, spot.y - z);
    if (gap < dist) {
      dist = gap;
      best = spot;
    }
  }
  return best;
}

function openQuest(spot: ActorSpot, game: ReturnType<typeof useGame>) {
  const zone = ZONES.find((entry) => entry.npcs.some((npc) => npc.id === spot.id));
  const npc = zone?.npcs.find((entry) => entry.id === spot.id);
  const scholar = game.character;
  if (!npc || !scholar) return;
  const quests = npc.quests.map((id) => QUEST_BY_ID[id]).filter((quest) => Boolean(quest));
  const next = quests.find((quest) => questStatus(scholar, quest) === "active")
    ?? quests.find((quest) => questStatus(scholar, quest) === "available")
    ?? quests.find((quest) => questStatus(scholar, quest) === "complete");
  if (next) game.beginStudy(next.id);
}

function keepCameraClear(pos: { x: number; y: number; z: number }, focusX: number, focusY: number, focusZ: number) {
  for (let step = 1; step <= 8; step += 1) {
    const t = step / 8;
    const x = pos.x + (focusX - pos.x) * t;
    const y = pos.y + (focusY - pos.y) * t;
    const z = pos.z + (focusZ - pos.z) * t;
    const ground = groundAt(x / WORLD_SCALE, z / WORLD_SCALE) + 0.75;
    if (y < ground) pos.y += (ground - y) / Math.max(0.25, t);
  }
}

function approachAngle(current: number, target: number, amount: number) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * amount;
}

function settleLabels(
  plates: { id: string; name: string; x: number; y: number; bubble?: string; mark?: string; fade?: number }[],
  width: number,
  height: number,
) {
  const rows = plates.map((plate) => ({ ...plate }));
  const floor = Math.max(36, height - 86);
  for (const plate of rows) {
    plate.x = Math.max(56, Math.min(Math.max(56, width - 56), plate.x));
    plate.y = Math.max(8, Math.min(floor, plate.y));
  }
  for (let pass = 0; pass < 8; pass += 1) {
    for (let i = 0; i < rows.length; i += 1) {
      for (let j = i + 1; j < rows.length; j += 1) {
        const a = rows[i];
        const b = rows[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        if (Math.abs(dx) < 120 && Math.abs(dy) < 36) {
          const pushY = (36 - Math.abs(dy)) / 2 + 6;
          const pushX = (120 - Math.abs(dx)) / 5;
          if (a.y <= b.y) {
            a.y -= pushY;
            b.y += pushY;
          } else {
            b.y -= pushY;
            a.y += pushY;
          }
          if (dx <= 0) {
            a.x -= pushX;
            b.x += pushX;
          } else {
            b.x -= pushX;
            a.x += pushX;
          }
          a.x = Math.max(56, Math.min(Math.max(56, width - 56), a.x));
          b.x = Math.max(56, Math.min(Math.max(56, width - 56), b.x));
          a.y = Math.max(8, Math.min(floor, a.y));
          b.y = Math.max(8, Math.min(floor, b.y));
        }
      }
    }
  }
  return rows.filter((plate) => {
    if (plate.id === "self") return true;
    const phone = width < 700;
    const hint = phone ? { x: 0, y: height - 290, w: 190, h: 170 } : { x: 0, y: 96, w: 230, h: 150 };
    const notes = phone ? { x: width - 168, y: 70, w: 168, h: 130 } : { x: width - 250, y: 0, w: 250, h: 150 };
    const covered = (box: { x: number; y: number; w: number; h: number }) => plate.x > box.x && plate.x < box.x + box.w && plate.y > box.y && plate.y < box.y + box.h;
    return !covered(hint) && !covered(notes);
  });
}

function facingFromYaw(yaw: number): "up" | "down" | "left" | "right" {
  const deg = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (deg > Math.PI * 0.25 && deg < Math.PI * 0.75) return "left";
  if (deg >= Math.PI * 0.75 && deg < Math.PI * 1.25) return "up";
  if (deg >= Math.PI * 1.25 && deg < Math.PI * 1.75) return "right";
  return "down";
}

export function applyAck(
  pose: Pose3,
  pending: { seq: number; dt: number; cmd: MoveCmd }[],
  ack: { seq: number; x: number; y: number; h: number; yaw: number },
  blocked: (x: number, z: number) => boolean,
): { pose: Pose3; pending: { seq: number; dt: number; cmd: MoveCmd }[] } {
  const rest = pending.filter((frame) => frame.seq > ack.seq);
  let next: Pose3 = { ...pose, x: ack.x, z: ack.y, h: ack.h, yaw: ack.yaw, vy: 0 };
  next = replay3(next, rest, blocked);
  return { pose: next, pending: rest };
}
