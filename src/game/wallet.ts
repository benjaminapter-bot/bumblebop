import { useSyncExternalStore } from "react";
import { cleanHouseStyle, DEFAULT_HOUSE, equipOwned, sanitizeHome, tryPurchase, type HouseStyle, type Outfit, type PlacedItem, type WearSlot } from "../shop/catalog";
import { chooseGoal, depositJar, emptyJar, type Jar } from "../sim/bag";

export interface WalletState {
  coins: number;
  owned: string[];
  equipped: Outfit;
  home: PlacedItem[];
  houseStyle: HouseStyle;
  bag: string[];
  jar: Jar;
  pop: number;
}

const GUEST_KEY = "scholars-realm-wallet";

let state: WalletState = readGuest();
let token: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function readGuest(): WalletState {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_KEY) || "") as Partial<WalletState>;
    return { coins: Number(raw.coins) || 0, owned: raw.owned ?? [], equipped: raw.equipped ?? {}, home: raw.home ?? [], houseStyle: cleanHouseStyle(raw.houseStyle), bag: raw.bag ?? [], jar: raw.jar ?? { goal: 0, saved: 0 }, pop: 0 };
  } catch {
    return { coins: 0, owned: [], equipped: {}, home: [], houseStyle: { ...DEFAULT_HOUSE }, bag: [], jar: { goal: 0, saved: 0 }, pop: 0 };
  }
}

function saveGuest() {
  if (token) return;
  localStorage.setItem(GUEST_KEY, JSON.stringify({ coins: state.coins, owned: state.owned, equipped: state.equipped, home: state.home, houseStyle: state.houseStyle, bag: state.bag, jar: state.jar }));
}

function pop(gained: number, coins = state.coins) {
  state = { ...state, coins, pop: gained };
  saveGuest();
  emit();
  window.setTimeout(() => {
    state = { ...state, pop: 0 };
    emit();
  }, 1300);
}

function headers(): Record<string, string> {
  return token
    ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
    : { "Content-Type": "application/json" };
}

export function getWallet(): WalletState {
  return state;
}

export function subscribeWallet(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useWallet(): WalletState {
  return useSyncExternalStore(subscribeWallet, getWallet, getWallet);
}

export async function uploadGuestWallet(authToken: string) {
  let guest: WalletState;
  try {
    guest = readGuest();
  } catch {
    return;
  }
  await fetch("/api/wallet/import", {
    method: "POST",
    headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      coins: guest.coins,
      owned: guest.owned,
      equipped: guest.equipped,
      home: guest.home,
      houseStyle: guest.houseStyle,
      bag: guest.bag,
      jar: guest.jar,
    }),
  });
}

export function setWalletAccount(next: string | null) {
  token = next;
  if (!next) {
    state = readGuest();
    emit();
    return;
  }
  void refreshWallet();
}

export async function refreshWallet() {
  if (!token) return;
  const res = await fetch("/api/wallet", { headers: headers() });
  if (!res.ok) return;
  const body = await res.json();
  state = { coins: body.coins ?? 0, owned: body.owned ?? [], equipped: body.equipped ?? {}, home: body.home ?? [], houseStyle: cleanHouseStyle(body.houseStyle ?? state.houseStyle), bag: body.bag ?? state.bag, jar: body.jar ?? state.jar, pop: state.pop };
  emit();
}

export async function reportProgress(characterId: string, questId: string, questionId: string, choice: number, finish: boolean) {
  if (!token) return;
  await fetch("/api/quests/progress", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ characterId, questId, questionId, choice, finish }),
  });
}

export async function turnInQuest(characterId: string, questId: string): Promise<{ ok: boolean; gained: number; coins: number; error?: string }> {
  if (!token) return { ok: false, gained: 0, coins: state.coins, error: "Log in to keep coins on your account." };
  const res = await fetch("/api/quests/turnin", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ characterId, questId }),
  });
  const body = await res.json();
  if (body.ok && body.gained > 0) pop(body.gained, body.coins);
  else if (body.coins !== undefined) {
    state = { ...state, coins: body.coins };
    emit();
  }
  return body;
}

export function grantGuestTurnIn(amount: number) {
  pop(amount, state.coins + amount);
}

export async function buyItem(itemId: string): Promise<{ ok: boolean; error?: string }> {
  if (!token) {
    const result = tryPurchase(state.coins, state.owned, itemId);
    if (!result.ok) return result;
    state = { ...state, coins: result.coins, owned: [...state.owned, itemId] };
    saveGuest();
    emit();
    return { ok: true };
  }
  const res = await fetch("/api/shop/buy", { method: "POST", headers: headers(), body: JSON.stringify({ itemId }) });
  const body = await res.json();
  if (body.ok) {
    state = { ...state, coins: body.coins, owned: body.owned };
    emit();
  }
  return body;
}

export async function wearItem(slot: WearSlot, itemId: string | null): Promise<void> {
  if (!token) {
    state = { ...state, equipped: equipOwned(state.equipped, state.owned, slot, itemId) };
    saveGuest();
    emit();
    return;
  }
  const res = await fetch("/api/wardrobe", { method: "POST", headers: headers(), body: JSON.stringify({ slot, itemId }) });
  const body = await res.json();
  if (body.ok) {
    state = { ...state, equipped: body.equipped };
    emit();
  }
}

export async function saveHomeLayout(items: PlacedItem[], style: HouseStyle = state.houseStyle) {
  const houseStyle = cleanHouseStyle(style);
  if (!token) {
    state = { ...state, home: sanitizeHome(items, state.owned), houseStyle };
    saveGuest();
    emit();
    return;
  }
  const res = await fetch("/api/home", { method: "PUT", headers: headers(), body: JSON.stringify({ items, wall: houseStyle.wall, floor: houseStyle.floor }) });
  const body = await res.json();
  if (body.ok) {
    state = { ...state, home: body.home, houseStyle: cleanHouseStyle(body.houseStyle ?? houseStyle) };
    emit();
  }
}

export function grantCraft(itemId: string) {
  if (state.owned.includes(itemId)) return;
  state = { ...state, owned: [...state.owned, itemId] };
  saveGuest();
  emit();
  if (token) {
    void fetch("/api/craft", { method: "POST", headers: headers(), body: JSON.stringify({ itemId }) }).then(async (res) => {
      const body = await res.json();
      if (body.owned) {
        state = { ...state, owned: body.owned };
        emit();
      }
    });
  }
}

export function rememberBag(items: string[]) {
  state = { ...state, bag: items };
  saveGuest();
  emit();
  if (token) {
    void fetch("/api/bag", { method: "PUT", headers: headers(), body: JSON.stringify({ bag: items }) });
  }
}

export function rememberJar(coins: number, jar: Jar) {
  state = { ...state, coins, jar };
  saveGuest();
  emit();
}

export async function setJarGoal(goal: number): Promise<string | null> {
  const next = chooseGoal(goal);
  if (!next) return "Pick 5, 10, or 20.";
  if (token) {
    const res = await fetch("/api/bank", { method: "POST", headers: headers(), body: JSON.stringify({ goal }) });
    const body = await res.json();
    if (!res.ok) return body.error ?? "The jar stayed shut.";
    rememberJar(body.coins, body.jar);
    return null;
  }
  rememberJar(state.coins, next);
  return null;
}

export async function dropInJar(): Promise<{ filled: boolean; error?: string }> {
  if (token) {
    const res = await fetch("/api/bank", { method: "POST", headers: headers(), body: JSON.stringify({ deposit: 1 }) });
    const body = await res.json();
    if (!res.ok) return { filled: false, error: body.error ?? "Not this coin." };
    rememberJar(body.coins, body.jar);
    return { filled: Boolean(body.filled) };
  }
  const result = depositJar(state.coins, state.jar, 1);
  if (!result.ok) return { filled: result.filled, error: result.error };
  rememberJar(result.coins, result.jar);
  return { filled: result.filled };
}

export async function crackJar() {
  if (token) {
    const res = await fetch("/api/bank", { method: "POST", headers: headers(), body: JSON.stringify({ empty: true }) });
    const body = await res.json();
    if (res.ok) rememberJar(body.coins, body.jar);
    return;
  }
  const result = emptyJar(state.coins, state.jar);
  rememberJar(result.coins, result.jar);
}

export async function loadHome(characterId: string): Promise<{ ownerName: string; home: PlacedItem[]; badges?: string[] } | null> {
  if (!token) return null;
  const res = await fetch(`/api/home/${characterId}`, { headers: headers() });
  if (!res.ok) return null;
  return res.json();
}
