import { useState } from "react";
import { GAME_NAME } from "../brand";

export function ParentsPage({ onBack }: { onBack: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState(true);
  const [note, setNote] = useState("");
  const [dash, setDash] = useState<{
    play: { todayMinutes: number; weekMinutes: number };
    skills: { skills: { id: string; label: string; tried: number; firstTryPercent: number; trend: string }[] };
    feelings: { day: string; feeling: string }[];
    children: { id: string; name: string; role?: string }[];
  } | null>(null);

  async function openGate(path: "login" | "setup") {
    const res = await fetch(`/api/parent/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(path === "setup" ? { username, password, pin } : { username, pin }),
    });
    const body = await res.json();
    if (!res.ok) {
      setNote(body.error ?? "The gate stayed shut.");
      return;
    }
    setToken(body.token);
    const dash = await fetch("/api/parent/dashboard", { headers: { Authorization: `Bearer ${body.token}` } });
    const data = await dash.json();
    setBubbles(data.settings?.chatBubbles !== false);
    setDash(data);
    setNote("Hello, grown-up.");
  }

  async function addOwl() {
    if (!token) return;
    const res = await fetch("/api/family/parent-character", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    const body = await res.json();
    if (!res.ok) {
      setNote(body.error ?? "Gentle Owl could not join yet.");
      return;
    }
    setNote("Gentle Owl is on the character list. Log in as the family and choose them.");
    const dashRes = await fetch("/api/parent/dashboard", { headers: { Authorization: `Bearer ${token}` } });
    setDash(await dashRes.json());
  }

  async function saveBubbles(next: boolean) {
    if (!token) return;
    setBubbles(next);
    await fetch("/api/parent/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ chatBubbles: next, multiplayer: true, houseVisits: true, emphasize: [] }),
    });
    setNote(next ? "Phrase chat is on." : "Phrase chat is off.");
  }

  return (
    <div className="parents panel">
      <button className="btn ghost slim" type="button" onClick={onBack}>Back</button>
      <h1>For parents and caregivers</h1>
      <p>{GAME_NAME} is a game about learning and about steadying yourself. It is not therapy, a diagnosis, or a substitute for a counselor, doctor, or other professional care.</p>
      <p>If a young person is in crisis or may be in danger, contact local emergency services. In the United States and Canada, call or text 988 for the suicide and crisis lifeline. A trusted adult should know if distress does not pass.</p>
      <section className="panel" data-testid="parent-chat-toggle">
        <h2>Phrase chat</h2>
        <p>Children pick from a hello menu. They cannot type their own words. Turn the bubbles off if you want a quiet realm.</p>
        {!token ? (
          <>
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Account name" aria-label="Parent account name" />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Account password, first time only" type="password" aria-label="Account password" />
            <input value={pin} onChange={(event) => setPin(event.target.value)} placeholder="4-digit PIN" aria-label="Parent PIN" inputMode="numeric" />
            <button className="btn primary" type="button" onClick={() => void openGate("setup")}>Save PIN and open</button>
            <button className="btn" type="button" onClick={() => void openGate("login")}>I already have a PIN</button>
          </>
        ) : (
          <label><input type="checkbox" checked={bubbles} onChange={(event) => void saveBubbles(event.target.checked)} /> Show phrase bubbles</label>
        )}
        {dash && (
          <div data-testid="parent-dashboard">
            <h2>Play time</h2>
            <p>Today: {dash.play?.todayMinutes ?? 0} minutes. This week: {dash.play?.weekMinutes ?? 0} minutes. This is time in the game, not a report card.</p>
            <h2>Skills</h2>
            {(dash.skills?.skills ?? []).map((skill) => (
              <p key={skill.id}>{skill.label}: {skill.tried ? `${skill.firstTryPercent}% right on the first try. ${skill.trend}` : "Not tried yet."}</p>
            ))}
            <h2>Feelings named</h2>
            {dash.feelings?.length ? dash.feelings.slice(0, 8).map((row, index) => <p key={`${row.day}-${index}`}>{row.day}: {row.feeling}</p>) : <p>None yet.</p>}
            <h2>Family play</h2>
            {dash.children?.some((child) => child.role === "parent" || child.name === "Gentle Owl") ? (
              <p>Gentle Owl is ready. Choose them from the character list to play beside your child.</p>
            ) : (
              <button className="btn primary" type="button" onClick={() => void addOwl()}>Add Gentle Owl</button>
            )}
          </div>
        )}
        {note && <p>{note}</p>}
      </section>
      <h2>Practices inside the game</h2>
      <ul>
        <li>Box breathing: a simple paced breath, in four, hold four, out four, hold four. Players may stop or shorten it.</li>
        <li>5-4-3-2-1 grounding: noticing senses in the present, as a game of tapping, not a test.</li>
        <li>Reframing: choosing a balanced thought instead of an all-or-nothing one. This is a gentle introduction, not a clinical program.</li>
        <li>Feelings vocabulary and a feelings wheel, so emotions can be named without shame.</li>
        <li>Empathy and repair: dialogue choices about listening, apologizing, asking for help, and boundaries.</li>
        <li>Cooperative play: encouragement and helping a friend up. Low calm makes the picture stormy and movement slightly wobbly. It never takes away progress or calls the player a failure.</li>
      </ul>
      <p>The story, the Fog of Forgetting, and every character are original fiction. Question sets are written for this game at four realm difficulties, from elementary ideas through a college introduction.</p>
    </div>
  );
}
