import { useState } from "react";
import { ACCENTS, AVATAR_STYLES, DEFAULT_APPEARANCE, HAIRS, ROBES, SKINS } from "../data/appearance";
import { CLASSES } from "../data/classes";
import { useGame } from "../game/context";
import { getStats, statBlurb, validName } from "../game/logic";
import type { Appearance, AvatarStyle, ClassId, TierId } from "../types";
import { REALMS } from "../types";
import { Avatar } from "./Avatar";
import { CallingIcon } from "./CallingIcon";

export function CreateCharacter({ realm }: { realm: TierId }) {
  const { createCharacter, setScreen } = useGame();
  const [name, setName] = useState("");
  const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [classId, setClassId] = useState<ClassId>("arcanist");
  const error = name.trim().length === 0 ? null : validName(name);
  const chosen = CLASSES.find((study) => study.id === classId) ?? CLASSES[0];
  const stats = getStats(1, chosen.bonus);
  const blurbs = statBlurb(stats);

  function patch(partial: Partial<Appearance>) {
    setAppearance((prev) => ({ ...prev, ...partial }));
  }

  function surprise() {
    const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
    setAppearance({
      style: pick(AVATAR_STYLES).id,
      body: appearance.body,
      skin: pick(SKINS),
      hair: pick(HAIRS),
      robe: pick(ROBES),
      accent: pick(ACCENTS),
      worn: appearance.worn,
    });
  }

  function submit() {
    const problem = validName(name);
    if (problem) return;
    createCharacter({ name: name.trim(), classId, appearance, realmId: realm });
  }

  return (
    <div className="create-screen">
      <button className="btn ghost slim" type="button" onClick={() => setScreen({ name: "title" })}>
        Back
      </button>
      <div className="create-grid">
        <section className="panel preview-col">
          <div className="avatar-frame">
            <Avatar appearance={appearance} size={200} />
          </div>
          <h2>{name.trim() || "Unnamed scholar"}</h2>
          <p className="muted">{chosen.name}</p>
          <div className="stat-list">
            {(Object.keys(stats) as (keyof typeof stats)[]).map((key) => (
              <div key={key} className="stat" title={blurbs[key]}>
                <span>{label(key)}</span>
                <strong>{stats[key]}</strong>
                <small>{blurbs[key]}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel form-col">
          <h1>Create a scholar</h1>
          <p className="muted">This life is bound to the {REALMS.find((item) => item.id === realm)?.name} realm — {REALMS.find((item) => item.id === realm)?.band}. The road is chosen here, not toggled later.</p>
          <label className="field">
            Name
            <input
              data-testid="name-input"
              value={name}
              maxLength={18}
              placeholder="For example, Mira Quill"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <p className="section-label">Girl or boy</p>
          <div className="style-row" data-testid="body-picker">
            <button className={appearance.body === "girl" ? "chip on" : "chip"} type="button" data-testid="body-girl" onClick={() => patch({ body: "girl", style: appearance.style === "windswept" ? "long" : appearance.style })}>Girl</button>
            <button className={appearance.body === "boy" ? "chip on" : "chip"} type="button" data-testid="body-boy" onClick={() => patch({ body: "boy", style: appearance.style === "long" ? "windswept" : appearance.style })}>Boy</button>
          </div>
          <p className="section-label">Hair</p>
          <div className="style-row">
            {AVATAR_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className={appearance.style === style.id ? "chip on" : "chip"}
                onClick={() => patch({ style: style.id as AvatarStyle })}
              >
                {style.name}
              </button>
            ))}
          </div>
          <Swatches label="Skin" values={SKINS} selected={appearance.skin} onPick={(skin) => patch({ skin })} />
          <Swatches label="Hair" values={HAIRS} selected={appearance.hair} onPick={(hair) => patch({ hair })} />
          <Swatches label="Robe" values={ROBES} selected={appearance.robe} onPick={(robe) => patch({ robe })} />
          <Swatches label="Trim" values={ACCENTS} selected={appearance.accent} onPick={(accent) => patch({ accent })} />
          <button className="btn ghost slim" type="button" onClick={surprise}>
            Surprise me
          </button>
          <p className="section-label">Calling</p>
          <div className="class-grid" data-testid="calling-picker">
            {CLASSES.map((study) => (
              <button
                key={study.id}
                type="button"
                data-testid={`class-${study.id}`}
                className={classId === study.id ? "class-card on" : "class-card"}
                title={study.name}
                aria-label={study.name}
                onClick={() => setClassId(study.id)}
              >
                <CallingIcon id={study.id} size={72} />
              </button>
            ))}
          </div>
          <p className="class-blurb">{chosen.name}. {chosen.description}</p>
          <button className="btn primary" type="button" data-testid="create-submit" disabled={Boolean(validName(name))} onClick={submit}>
            Enter the Realm
          </button>
        </section>
      </div>
    </div>
  );
}

function Swatches({ label, values, selected, onPick }: { label: string; values: readonly string[]; selected: string; onPick: (value: string) => void }) {
  return (
    <div className="swatch-line">
      <span>{label}</span>
      <div>
        {values.map((value) => (
          <button
            key={value}
            type="button"
            className={value === selected ? "swatch on" : "swatch"}
            style={{ background: value }}
            aria-label={`${label} ${value}`}
            onClick={() => onPick(value)}
          />
        ))}
      </div>
    </div>
  );
}

function label(key: string): string {
  return key.slice(0, 1).toUpperCase() + key.slice(1);
}
