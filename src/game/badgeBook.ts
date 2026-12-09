import { useSyncExternalStore } from "react";
import { applyBadgeEvent, chooseFavorite, emptyBadgeProgress, type BadgeEvent, type BadgeProgress } from "../sim/badges";

let progress = emptyBadgeProgress();
let fresh: string[] = [];
let token: string | null = null;
let snapshot = { progress, fresh };
const listeners = new Set<() => void>();

function emit() {
  snapshot = { progress, fresh };
  for (const listener of listeners) listener();
}

function loadGuest(): BadgeProgress {
  try {
    const raw = JSON.parse(localStorage.getItem("scholars-realm-badges") || "");
    return { ...emptyBadgeProgress(), ...raw, earned: raw.earned ?? [] };
  } catch {
    return emptyBadgeProgress();
  }
}

function saveGuest() {
  if (token) return;
  localStorage.setItem("scholars-realm-badges", JSON.stringify(progress));
}

export function badgeSnapshot() {
  return snapshot;
}

export function subscribeBadges(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBadges() {
  return useSyncExternalStore(subscribeBadges, badgeSnapshot, badgeSnapshot);
}

export function setBadgeAccount(next: string | null, characterId?: string) {
  token = next;
  if (!next) {
    progress = loadGuest();
    fresh = [];
    emit();
    return;
  }
  if (characterId) void refreshBadges(characterId);
}

export async function refreshBadges(characterId: string) {
  if (!token) return;
  const res = await fetch(`/api/badges/${characterId}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return;
  const body = await res.json();
  progress = { ...progress, earned: body.earned ?? [], favorite: body.favorite ?? undefined };
  emit();
}

export async function reportBadge(characterId: string, event: BadgeEvent) {
  if (!token) {
    const result = applyBadgeEvent(progress, event);
    progress = result.progress;
    fresh = result.earned;
    saveGuest();
    emit();
    return result.earned;
  }
  const res = await fetch("/api/badges/event", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ characterId, event }),
  });
  const body = await res.json();
  if (!res.ok) return [];
  progress = { ...progress, earned: body.all ?? progress.earned, favorite: body.favorite ?? progress.favorite };
  fresh = body.earned ?? [];
  emit();
  return fresh;
}

export async function pinBadge(characterId: string, badgeId: string | null) {
  if (!token) {
    progress = chooseFavorite(progress, badgeId);
    saveGuest();
    emit();
    return;
  }
  const res = await fetch("/api/badges/favorite", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ characterId, badgeId }),
  });
  const body = await res.json();
  if (res.ok) {
    progress = { ...progress, favorite: body.favorite ?? undefined };
    emit();
  }
}

export function clearFreshBadges() {
  fresh = [];
  emit();
}
