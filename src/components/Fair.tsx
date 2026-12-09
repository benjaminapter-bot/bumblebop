import { useEffect, useRef, useState } from "react";
import { useGame } from "../game/context";
import { fishCaught, fishingBite, tomatoCatch } from "../sim/minigames";
import { retryCatch } from "../sim/plates";
import { playSound } from "../game/audio";
import { fillRace, podium, stepRace, type Racer } from "../sim/race";
import { speak } from "../speech";

export function FairMenu({ onClose, onPick }: { onClose: () => void; onPick: (mode: "tomato" | "fish" | "race") => void }) {
  return (
    <div className="panel calm-card" data-testid="fair-menu">
      <h2>Sunny's fair</h2>
      <p>Press R to ride the turtle. Or play a game.</p>
      <button className="btn" type="button" onClick={() => onPick("tomato")}>Tomato catch</button>
      <button className="btn" type="button" onClick={() => onPick("fish")}>Fishing</button>
      <button className="btn" type="button" onClick={() => onPick("race")}>Sunny Speedway</button>
      <button className="btn ghost" type="button" onClick={onClose}>Walk on</button>
    </div>
  );
}

export function TomatoCatch({ onClose }: { onClose: () => void }) {
  const { grantXp } = useGame();
  const [basket, setBasket] = useState(0.5);
  const [tomato, setTomato] = useState(0.2);
  const [rotten, setRotten] = useState(false);
  const [score, setScore] = useState(0);
  const [note, setNote] = useState("Move the basket under the tomato.");
  const basketRef = useRef(basket);
  const won = useRef(false);
  const missed = useRef(false);
  basketRef.current = basket;
  useEffect(() => {
    const timer = window.setInterval(() => {
      const spot = Math.random();
      const bad = Math.random() < 0.25;
      setTomato(spot);
      setRotten(bad);
      const raw = tomatoCatch(basketRef.current, spot, bad);
      const got = retryCatch(missed.current, raw);
      if (raw > 0 && missed.current) playSound("spell", true);
      missed.current = raw <= 0;
      setScore((value) => {
        const next = Math.max(0, value + got);
        if (got > 1) setNote("★");
        else if (got > 0) setNote("Pop!");
        else setNote("");
        if (next >= 5 && !won.current) {
          won.current = true;
          grantXp(12);
          speak("Tomatoes grow on vines. You caught five!");
        }
        return next;
      });
    }, 1400);
    return () => window.clearInterval(timer);
  }, [grantXp]);
  return (
    <div className="panel calm-card" data-testid="tomato-catch">
      <h2>Tomato catch</h2>
      <p>{note} Score {Math.min(score, 5)} of 5.</p>
      <div className="race-track">
        <i style={{ left: `${tomato * 100}%` }}>{rotten ? "🤎" : "🍅"}</i>
        <b style={{ left: `${basket * 100}%` }}>🧺</b>
      </div>
      <div className="row-actions">
        <button className="btn" type="button" onClick={() => setBasket((value) => Math.max(0.05, value - 0.16))}>Left</button>
        <button className="btn" type="button" onClick={() => setBasket((value) => Math.min(0.95, value + 0.16))}>Right</button>
      </div>
      {score >= 5 && <p>Five tomatoes! Vines hold them up to the sun.</p>}
      <button className="btn ghost" type="button" onClick={onClose}>Done</button>
    </div>
  );
}

export function FishingGame({ onClose }: { onClose: () => void }) {
  const { addFlag, grantXp } = useGame();
  const [meter, setMeter] = useState(0);
  const [note, setNote] = useState("Press Catch when the bobber is in the middle.");
  const meterRef = useRef(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      meterRef.current = (meterRef.current + 0.04) % 1;
      setMeter(meterRef.current);
    }, 50);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="panel calm-card" data-testid="fishing">
      <h2>Fishing</h2>
      <p>{note}</p>
      <div className="race-track">
        <em className="fish-zone" />
        <b style={{ left: `${meter * 100}%` }}>🎣</b>
      </div>
      <button className="btn primary" type="button" onClick={() => {
        if (!fishingBite(meterRef.current)) {
          setNote("Not yet. Wait for the middle.");
          return;
        }
        const fish = fishCaught(Math.floor(Math.random() * 3));
        addFlag("caught-fish");
        grantXp(12);
        setNote(`${fish.name}. ${fish.fact}`);
        speak(fish.fact);
      }}>Catch</button>
      <button className="btn ghost" type="button" onClick={onClose}>Done</button>
    </div>
  );
}

export function Speedway({ onClose }: { onClose: () => void }) {
  const { character, grantXp } = useGame();
  const [racers, setRacers] = useState<Racer[]>(() => fillRace({ id: character?.id ?? "you", name: character?.name ?? "You" }));
  const [gas, setGas] = useState(false);
  const [done, setDone] = useState(false);
  const gasRef = useRef(false);
  gasRef.current = gas;
  useEffect(() => {
    const id = character?.id ?? "you";
    const timer = window.setInterval(() => {
      setRacers((current) => {
        const next = stepRace(current, 0.25, { [id]: { gas: gasRef.current, answer: "3" } }, "3");
        if (next.find((racer) => racer.id === id)?.finished) setDone(true);
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [character?.id]);
  const order = podium(racers);
  return (
    <div className="panel calm-card" data-testid="speedway">
      <h2>Sunny Speedway</h2>
      <p>Hold Go. The learning gate likes the answer 3.</p>
      {order.map((racer) => (
        <div key={racer.id} className="race-row">
          <span>{racer.bot ? "🤖" : "⭐"} {racer.name}</span>
          <div className="race-bar"><i style={{ width: `${Math.min(100, (racer.lap - 1 + racer.progress) * 50)}%` }} /></div>
        </div>
      ))}
      <button className="btn primary" type="button" onMouseDown={() => setGas(true)} onMouseUp={() => setGas(false)} onMouseLeave={() => setGas(false)}>Go</button>
      {done && <p>You finished! {order[0]?.name} is first. A sticker for everyone.</p>}
      <button className="btn ghost" type="button" onClick={() => { if (done) grantXp(12); onClose(); }}>Leave the track</button>
    </div>
  );
}
