import { useRef, useState } from "react";
import { CONFIG, PAWN_COLOURS } from "../engine/data";
import type { Seat } from "../engine/game";
import type { GameState } from "../engine/types";
import { loadSave } from "./useGame";

const DEFAULT_NAMES = ["Joueur 1", "Joueur 2", "Joueur 3", "Joueur 4", "Joueur 5", "Joueur 6"];

export function Setup({
  onStart,
  onResume,
  error,
}: {
  onStart: (seats: Seat[]) => void;
  onResume: (state: GameState) => void;
  error: string | null;
}) {
  const [seats, setSeats] = useState<Seat[]>(() => [
    { name: "", colour: PAWN_COLOURS[0].hex },
    { name: "", colour: PAWN_COLOURS[1].hex },
  ]);
  const [importError, setImportError] = useState<string | null>(null);
  const save = loadSave();
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (index: number, patch: Partial<Seat>) => setSeats((all) => all.map((seat, i) => (i === index ? { ...seat, ...patch } : seat)));

  const add = () => {
    if (seats.length >= CONFIG.maxPlayers) return;
    const free = PAWN_COLOURS.find((colour) => !seats.some((seat) => seat.colour === colour.hex));
    setSeats([...seats, { name: "", colour: free?.hex ?? PAWN_COLOURS[0].hex }]);
  };

  const names = seats.map((seat, index) => seat.name.trim() || DEFAULT_NAMES[index]);
  const duplicate = new Set(names.map((name) => name.toLowerCase())).size !== names.length;

  const importFile = async (file: File) => {
    try {
      const state = JSON.parse(await file.text()) as GameState;
      if (state.version !== 2 || !Array.isArray(state.players) || !Array.isArray(state.holdings)) throw new Error();
      onResume(state);
    } catch {
      setImportError("Ce fichier n'est pas une partie FootPoloy.");
    }
  };

  return (
    <div className="grass min-h-full">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-5 py-10">
        <div className="text-center">
          <p className="display text-lg uppercase tracking-[0.35em] text-mist">Le jeu des présidents de club</p>
          <h1 className="logo text-[clamp(4rem,12vw,8rem)] leading-none">FOOTPOLOY</h1>
          <p className="mx-auto mt-3 max-w-xl text-mist">
            De 2 à 6 présidents sur le même écran. Achetez des clubs des huit grands championnats, construisez des centres d'entraînement, prêtez, vendez
            des parts… et ne finissez pas relégué.
          </p>
        </div>

        {save && save.phase.t !== "over" && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4">
            <div>
              <p className="font-semibold text-gold">Une partie est en cours</p>
              <p className="text-sm text-mist">
                {save.players.map((player) => player.name).join(", ")} · tour {save.turn}
              </p>
            </div>
            <button type="button" className="btn btn-gold" onClick={() => onResume(save)}>
              Reprendre la partie
            </button>
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-edge bg-panel/90 p-5 shadow-2xl backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="display text-2xl font-semibold uppercase">Nouvelle partie</h2>
            <span className="text-sm text-mist">{seats.length} joueurs</span>
          </div>
          <ol className="space-y-3">
            {seats.map((seat, index) => (
              <li key={index} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/5 p-3">
                <span className="display w-6 text-xl text-mist">{index + 1}</span>
                <input
                  className="field min-w-40 flex-1"
                  placeholder={DEFAULT_NAMES[index]}
                  value={seat.name}
                  maxLength={16}
                  aria-label={`Nom du joueur ${index + 1}`}
                  onChange={(event) => update(index, { name: event.target.value })}
                />
                <div className="flex gap-1.5" role="radiogroup" aria-label={`Couleur du joueur ${index + 1}`}>
                  {PAWN_COLOURS.map((colour) => {
                    const taken = seats.some((other, i) => i !== index && other.colour === colour.hex);
                    const selected = seat.colour === colour.hex;
                    return (
                      <button
                        key={colour.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={colour.label}
                        title={taken ? `${colour.label} (déjà pris)` : colour.label}
                        disabled={taken}
                        onClick={() => update(index, { colour: colour.hex })}
                        className={`h-7 w-7 rounded-full border-2 transition ${selected ? "scale-110 border-gold ring-2 ring-gold/50" : "border-white/40"}`}
                        style={{ background: colour.hex }}
                      />
                    );
                  })}
                </div>
                {seats.length > CONFIG.minPlayers && (
                  <button type="button" className="text-mist hover:text-loss" aria-label="Retirer ce joueur" onClick={() => setSeats(seats.filter((_, i) => i !== index))}>
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="btn btn-ghost" onClick={add} disabled={seats.length >= CONFIG.maxPlayers}>
              + Ajouter un joueur
            </button>
            <button
              type="button"
              className="btn btn-gold px-6 py-3 text-base"
              disabled={duplicate}
              onClick={() => onStart(seats.map((seat, index) => ({ ...seat, name: names[index] })))}
            >
              ⚽ Coup d'envoi
            </button>
          </div>
          {duplicate && <p className="mt-3 text-sm text-loss">Deux joueurs ont le même nom.</p>}
          {error && <p className="mt-3 text-sm text-loss">{error}</p>}
          <p className="mt-4 text-xs text-dim">
            Chaque joueur lance les dés : le plus haut total commence. Chacun reçoit {CONFIG.startingCash} M€.
          </p>
        </section>

        <div className="mt-4 text-center text-sm text-mist">
          <button type="button" className="underline decoration-dotted hover:text-chalk" onClick={() => fileRef.current?.click()}>
            Importer une partie (fichier JSON)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importFile(file);
              event.target.value = "";
            }}
          />
          {importError && <p className="mt-2 text-loss">{importError}</p>}
        </div>
      </div>
    </div>
  );
}
