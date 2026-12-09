import { useEffect, useState } from "react";
import { CLASS_BY_ID } from "../data";
import { useGame } from "../game/context";
import { REALMS, SHIPPED_REALMS, type TierId } from "../types";
import { Avatar } from "./Avatar";
import { GAME_NAME } from "../brand";

function BeeMascot() {
  return (
    <svg className="bee-mascot" viewBox="0 0 80 80" role="img" aria-label="Bumble the bee">
      <ellipse cx="40" cy="46" rx="22" ry="16" fill="#f2c14b" stroke="#2a1a0c" strokeWidth="2" />
      <path d="M28 46h24M32 40h16M32 52h16" stroke="#2a1a0c" strokeWidth="3" />
      <circle cx="58" cy="40" r="8" fill="#f2c14b" stroke="#2a1a0c" strokeWidth="2" />
      <circle cx="61" cy="38" r="1.4" fill="#2a1a0c" />
      <path d="M18 40c-8-10-8 18 0 8" fill="#d7f4ff" stroke="#2a1a0c" opacity="0.9" />
      <path d="M22 34c-10-8 2-16 10-6" fill="#eef8ff" stroke="#2a1a0c" opacity="0.85" />
      <path d="M54 28c2-10 10-8 8 0" stroke="#2a1a0c" fill="none" />
      <path d="M62 28c2-10 10-8 8 0" stroke="#2a1a0c" fill="none" />
    </svg>
  );
}

interface RealmCard { id: TierId; name: string; band: string; blurb: string; reward: number; online?: number }

export function TitleScreen() {
  const { save, playCharacter, deleteCharacter, setScreen, setAccount, rememberCharacters } = useGame();
  const [realm, setRealm] = useState<TierId>("apprentice");
  const [realms, setRealms] = useState<RealmCard[]>(REALMS.filter((card) => SHIPPED_REALMS.includes(card.id)));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/realms")
      .then((res) => res.json())
      .then((rows: RealmCard[]) => {
        if (!Array.isArray(rows)) return;
        const shown = rows.filter((card) => SHIPPED_REALMS.includes(card.id));
        if (shown.length) setRealms(shown);
      })
      .catch(() => setRealms(REALMS.filter((card) => SHIPPED_REALMS.includes(card.id))));
  }, [save.account?.token]);

  async function auth(path: "login" | "register") {
    setError("");
    const res = await fetch(`/api/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? "The gate did not open.");
      return;
    }
    setAccount({ token: body.token, username: body.username });
    const list = await fetch("/api/characters", { headers: { Authorization: `Bearer ${body.token}` } });
    const payload = await list.json();
    if (Array.isArray(payload.characters)) {
      rememberCharacters(payload.characters);
    }
  }

  const mine = save.characters.filter((character) => character.realmId === realm);

  return (
    <div className="title-screen">
      <BeeMascot />
      <p className="eyebrow">Buzz in and play</p>
      <h1 className="logo-bounce">{GAME_NAME}</h1>
      <p className="tagline">Little Meadow is open. Counting, letters, and kind friends.</p>
      <p className="lede">This road is for ages 5 to 7. A guest keeps notes on this device. A signed-in scholar can meet friends.</p>
      <div className="realm-grid" data-testid="realm-picker">
        {realms.map((card) => (
          <button key={card.id} type="button" className={realm === card.id ? "class-card on" : "class-card"} onClick={() => setRealm(card.id)}>
            <strong>{card.name}</strong>
            <em>{card.band}</em>
            <span>{card.blurb}</span>
            <b>{card.online ?? 0} online · {Math.round(card.reward * 100)}% rewards</b>
          </button>
        ))}
      </div>
      <section className="panel auth-box">
        {save.account ? (
          <p>Signed in as {save.account.username}. Characters you create now are kept for your other devices.</p>
        ) : (
          <>
            <h2>Account</h2>
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Name" aria-label="Account name" />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" type="password" aria-label="Password" />
            <button className="btn" type="button" onClick={() => void auth("login")}>Log in</button>
            <button className="btn primary" type="button" onClick={() => void auth("register")}>Create account</button>
          </>
        )}
        {save.account && <button className="btn ghost" type="button" onClick={() => setAccount(null)}>Log out</button>}
        {error && <p className="form-error">{error}</p>}
      </section>
      <div className="slot-row">
        {mine.map((slot) => (
          <article key={slot.id} className="panel slot-card">
            <Avatar appearance={slot.appearance} size={84} />
            <h2>{slot.name}</h2>
            <p>{CLASS_BY_ID[slot.classId].name}</p>
            <p className="muted">Level {slot.level}</p>
            <button className="btn primary" type="button" onClick={() => playCharacter(slot.id)}>Enter</button>
            <button className="btn ghost" type="button" onClick={() => (confirm === slot.id ? deleteCharacter(slot.id) : setConfirm(slot.id))}>
              {confirm === slot.id ? "Confirm delete" : "Delete"}
            </button>
          </article>
        ))}
        {mine.length < 3 && (
          <article className="panel slot-card">
            <div className="empty-portrait">+</div>
            <h2>New scholar</h2>
            <p className="muted">This character will belong to {realm}.</p>
            <button className="btn primary" type="button" data-testid="new-scholar" onClick={() => setScreen({ name: "create", realm })}>Create</button>
          </article>
        )}
      </div>
      <button className="btn ghost slim" type="button" onClick={() => setScreen({ name: "parents" })}>For parents and caregivers</button>
    </div>
  );
}
