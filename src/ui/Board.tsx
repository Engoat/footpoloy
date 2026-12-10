import { BOARD, GROUPS, type Space } from "../engine/data";
import { money } from "../engine/game";
import { sharesStatus } from "../engine/rules";
import type { GameState } from "../engine/types";
import type { View } from "./useGame";

/** Grid row and column (1-based) of each space, clockwise from Droits TV in the bottom-right corner. */
export function place(index: number): { row: number; col: number; side: "bottom" | "left" | "top" | "right" | "corner" } {
  if (index === 0) return { row: 11, col: 11, side: "corner" };
  if (index < 10) return { row: 11, col: 11 - index, side: "bottom" };
  if (index === 10) return { row: 11, col: 1, side: "corner" };
  if (index < 20) return { row: 21 - index, col: 1, side: "left" };
  if (index === 20) return { row: 1, col: 1, side: "corner" };
  if (index < 30) return { row: 1, col: index - 19, side: "top" };
  if (index === 30) return { row: 1, col: 11, side: "corner" };
  return { row: index - 29, col: 11, side: "right" };
}

const CORNER_ICON: Record<number, string> = { 0: "📺", 10: "⬇️", 20: "🌍", 30: "🟥" };
const KIND_ICON: Partial<Record<Space["kind"], string>> = { stadium: "🏟️", supplier: "👟", tax: "💸" };

function Pips({ value }: { value: number }) {
  const layout: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} style={{ visibility: layout[value]?.includes(i) ? "visible" : "hidden" }} />
      ))}
    </>
  );
}

export function Dice({ dice, rolling }: { dice: [number, number] | null; rolling: boolean }) {
  const faces = dice ?? [5, 6];
  return (
    <div className={`flex gap-[1.6cqw] ${dice ? "" : "opacity-50"}`} aria-label={dice ? `Dés : ${faces[0]} et ${faces[1]}` : "Dés"}>
      {faces.map((face, i) => (
        <div key={`${i}-${rolling}-${face}`} className={`die ${rolling ? "die-rolling" : ""}`}>
          <Pips value={face} />
        </div>
      ))}
    </div>
  );
}

function Buildings({ level }: { level: number }) {
  if (level === 0) return null;
  if (level === 5)
    return (
      <span title="Stade nouvelle génération" className="rounded-[0.3cqw] bg-gold px-[0.3cqw] text-[0.9cqw] font-bold text-night">
        SNG
      </span>
    );
  return (
    <span className="flex gap-[0.2cqw]" title={`${level} Centre(s) d'entraînement`}>
      {Array.from({ length: level }, (_, i) => (
        <span key={i} className="h-[0.9cqw] w-[0.9cqw] rounded-[0.15cqw] bg-gain shadow" />
      ))}
    </span>
  );
}

export function Board({
  state,
  view,
  onSpace,
  centre,
}: {
  state: GameState;
  view: View;
  onSpace: (space: number) => void;
  centre: React.ReactNode;
}) {
  const positions = view.positions ?? state.players.map((player) => player.position);

  return (
    <div className="board aspect-square w-full">
      {BOARD.map((space, index) => {
        const { row, col, side } = place(index);
        const holding = state.holdings[index];
        const owner = holding.owner === null ? null : state.players[holding.owner];
        const band = space.kind === "club" ? GROUPS[space.group].hex : null;
        const here = state.players.filter((player) => !player.bankrupt && positions[player.id] === index);
        const shares = Object.entries(holding.shares);
        const flex =
          side === "bottom" ? "flex-col" : side === "top" ? "flex-col-reverse" : side === "left" ? "flex-row-reverse" : side === "right" ? "flex-row" : "flex-col";
        const price = "price" in space ? space.price : null;

        return (
          <button
            key={index}
            type="button"
            onClick={() => onSpace(index)}
            className={`cell ${flex} text-left`}
            style={{ gridRow: row, gridColumn: col }}
            aria-label={`${space.name}${owner ? `, à ${owner.name}` : ""}`}
          >
            {band && <span className={side === "left" || side === "right" ? "w-[22%] shrink-0" : "h-[22%] shrink-0"} style={{ background: band }} />}
            <span className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-[0.3cqw] p-[0.35cqw] text-center">
              {side === "corner" ? (
                <>
                  <span className="text-[2.4cqw]">{CORNER_ICON[index]}</span>
                  <span className="display text-[1.35cqw] font-semibold uppercase leading-none">{space.name}</span>
                  {index === 0 && <span className="text-[0.95cqw] text-gold">+{money(200)}</span>}
                </>
              ) : (
                <>
                  {KIND_ICON[space.kind] && <span className="text-[1.6cqw] leading-none">{KIND_ICON[space.kind]}</span>}
                  {space.kind === "card" && (
                    <span className={`rounded-[0.3cqw] px-[0.4cqw] text-[0.95cqw] font-bold ${space.deck === "mercato" ? "bg-sky-300 text-sky-950" : "bg-amber-300 text-amber-950"}`}>
                      {space.deck === "mercato" ? "M" : "F"}
                    </span>
                  )}
                  <span className="display line-clamp-2 font-semibold uppercase leading-[1.05]">{space.name}</span>
                  {price !== null && !owner && <span className="text-[0.95cqw] text-mist">{price}</span>}
                  {space.kind === "tax" && <span className="text-[0.95cqw] text-loss">−{space.amount}</span>}
                  <Buildings level={holding.level} />
                  {shares.length > 0 && (
                    <span className={`text-[0.8cqw] ${sharesStatus(state, index) === "active" ? "text-gold" : "text-dim"}`}>
                      {shares.map(([id, pct]) => `${pct}% ${state.players[Number(id)].name.slice(0, 1)}`).join(" · ")}
                    </span>
                  )}
                </>
              )}
              {here.length > 0 && (
                <span className="absolute inset-x-0 bottom-[0.3cqw] flex flex-wrap justify-center gap-[0.2cqw]">
                  {here.map((player) => (
                    <span
                      key={player.id}
                      className={`pawn ${player.id === state.active ? "pawn-active" : ""}`}
                      style={{ background: player.colour }}
                      title={player.name}
                    />
                  ))}
                </span>
              )}
            </span>
            {owner && (
              <span
                className="absolute right-0 top-0 h-[1.4cqw] w-[1.4cqw] rounded-bl-[0.5cqw]"
                style={{ background: owner.colour }}
                title={`Propriétaire : ${owner.name}`}
              />
            )}
            {holding.mortgaged && (
              <span className="absolute inset-0 grid place-items-center bg-black/55 text-[1cqw] font-bold uppercase tracking-wide text-loss">
                Hypothéqué
              </span>
            )}
          </button>
        );
      })}
      <div className="board-centre grass">{centre}</div>
    </div>
  );
}
