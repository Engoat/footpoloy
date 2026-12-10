import { useEffect, useRef, useState } from "react";
import { BOARD, CONFIG, isProperty } from "../engine/data";
import { minimumBid, money } from "../engine/game";
import { activePlayers, actor, amountPaid, loansDueSoon, manager, netWorth, propertiesOf, sharesStatus } from "../engine/rules";
import type { Assets, GameState, Offer, Player, PlayerId } from "../engine/types";
import { Board, Dice } from "./Board";
import { Chip, PlayerChip, SpaceTag, groupSpaces } from "./kit";
import { CardModal, LoanModal, ManageModal, SharesModal, SpaceSheet, TradeModal, Victory } from "./Modals";
import type { GameApi } from "./useGame";

type Panel = "manage" | "trade" | "loan" | "shares" | null;

export function Game({ api }: { api: GameApi }) {
  const state = api.state!;
  const [sheet, setSheet] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const who = manager(state);

  // Keyboard: Space rolls, Enter ends the turn (§6.2).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, select, textarea, [role=dialog]") || panel || sheet !== null || api.card) return;
      if (event.code === "Space" && state.phase.t === "roll" && !state.offer) {
        event.preventDefault();
        void api.dispatch({ t: "roll" });
      } else if (event.key === "Enter" && state.phase.t === "end" && !state.offer) {
        event.preventDefault();
        void api.dispatch({ t: "endTurn" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [api, state, panel, sheet]);

  const exportGame = () => {
    const blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `footpoloy-tour-${state.turn}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const close = () => setPanel(null);
  const dispatch = (action: Parameters<GameApi["dispatch"]>[0]) => void api.dispatch(action);

  return (
    <div className="flex min-h-full flex-col gap-4 p-3 lg:h-full lg:flex-row lg:overflow-hidden">
      <main className="flex min-w-0 flex-1 items-center justify-center">
        <div className="w-full max-w-[min(100%,calc(100vh-1.5rem))]">
          <Board state={state} view={api.view} onSpace={setSheet} centre={<Centre state={state} api={api} />} />
        </div>
      </main>

      <aside className="scroll-thin flex w-full shrink-0 flex-col gap-3 lg:w-[25rem] lg:overflow-y-auto">
        <header className="flex items-center justify-between rounded-2xl border border-edge bg-panel px-4 py-2.5">
          <div>
            <p className="logo text-2xl leading-none">FOOTPOLOY</p>
            <p className="text-xs text-mist">Tour {state.turn}</p>
          </div>
          <div className="flex items-center gap-1">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-mist hover:bg-white/5" title="Coupe les animations">
              <input type="checkbox" className="accent-[#f2c14e]" checked={api.fast} onChange={(event) => api.setFast(event.target.checked)} />
              Vitesse rapide
            </label>
            <button type="button" className="rounded-lg px-2 py-1 text-xs text-mist hover:bg-white/5 hover:text-chalk" onClick={exportGame} title="Exporter la partie en JSON">
              Exporter
            </button>
            <button type="button" className="rounded-lg px-2 py-1 text-xs text-mist hover:bg-white/5 hover:text-chalk" onClick={() => setConfirmQuit(true)}>
              Menu
            </button>
          </div>
        </header>

        {confirmQuit && (
          <div className="rounded-2xl border border-edge bg-panel p-4 text-sm">
            <p>La partie est sauvegardée : tu pourras la reprendre depuis l'accueil.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn btn-gold" onClick={api.quit}>
                Retour à l'accueil
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmQuit(false)}>
                Rester
              </button>
            </div>
          </div>
        )}

        <ActionPanel state={state} api={api} onOpen={setPanel} />
        {who !== null && <ManageBar state={state} who={who} onOpen={setPanel} busy={api.busy} />}
        <PlayerCard state={state} player={state.players[who ?? state.active]} highlight />
        <Others state={state} except={who ?? state.active} />
        <Journal state={state} />
      </aside>

      {api.error && (
        <div role="alert" className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-loss/50 bg-[#3a0d0d] px-5 py-3 text-sm shadow-2xl">
          {api.error}
        </div>
      )}
      {sheet !== null && <SpaceSheet state={state} space={sheet} onClose={() => setSheet(null)} />}
      {who !== null && panel === "manage" && <ManageModal state={state} who={who} dispatch={dispatch} onClose={close} />}
      {who !== null && panel === "trade" && <TradeModal state={state} who={who} dispatch={dispatch} onClose={close} />}
      {who !== null && panel === "loan" && <LoanModal state={state} who={who} dispatch={dispatch} onClose={close} />}
      {who !== null && panel === "shares" && <SharesModal state={state} who={who} dispatch={dispatch} onClose={close} />}
      {api.card && <CardModal state={state} card={api.card.id} player={api.card.player} onClose={api.closeCard} />}
      {state.phase.t === "over" && !api.card && <Victory state={state} onNew={api.forget} />}
    </div>
  );
}

// ----------------------------------------------------------------------------- centre of the board

function Centre({ state, api }: { state: GameState; api: GameApi }) {
  const deck = (label: string, className: string) => (
    <div className={`grid h-[11cqw] w-[8cqw] place-items-center rounded-[1cqw] border-[0.3cqw] border-white/70 shadow-xl ${className}`}>
      <span className="display rotate-[-12deg] text-[1.7cqw] font-extrabold uppercase text-night">{label}</span>
    </div>
  );
  return (
    <div className="relative z-10 flex h-full flex-col items-center justify-center gap-[2.4cqw]">
      <div className="text-center">
        <p className="logo text-[8.5cqw] leading-none">FOOTPOLOY</p>
        <p className="display text-[1.5cqw] uppercase tracking-[0.4em] text-mist">nuit de championnat</p>
      </div>
      <div className="flex items-center gap-[4cqw]">
        {deck("Mercato", "bg-gradient-to-br from-sky-200 to-sky-500 -rotate-6")}
        <div className="flex flex-col items-center gap-[1cqw]">
          <Dice dice={api.view.dice} rolling={api.view.rolling} />
          {state.lastDice && !api.view.rolling && <span className="text-[1.4cqw] text-mist">{state.lastDice[0] + state.lastDice[1]}</span>}
        </div>
        {deck("FIFA", "bg-gradient-to-br from-amber-100 to-amber-400 rotate-6")}
      </div>
      <div className="rounded-[1.2cqw] border border-gold/40 bg-night/70 px-[2.4cqw] py-[1cqw] text-center backdrop-blur">
        <p className="text-[1.2cqw] uppercase tracking-widest text-mist">Cagnotte de la Trêve</p>
        <p className="display text-[3.6cqw] font-extrabold leading-none text-gold">{money(state.pot)}</p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- actions

function Box({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return <section className={`rounded-2xl border p-4 ${accent ? "border-gold/50 bg-gradient-to-b from-panel-2 to-panel shadow-[0_0_30px_rgb(242_193_78_/_0.08)]" : "border-edge bg-panel"}`}>{children}</section>;
}

function ActionPanel({ state, api, onOpen }: { state: GameState; api: GameApi; onOpen: (panel: Panel) => void }) {
  const phase = state.phase;
  const me = state.players[state.active];
  const busy = api.busy;
  const dispatch = (action: Parameters<GameApi["dispatch"]>[0]) => void api.dispatch(action);

  if (state.offer) return <OfferBox state={state} offer={state.offer} dispatch={dispatch} />;

  if (phase.t === "over") return null;

  if (phase.t === "auction") {
    const bidder = phase.bidders[phase.turn];
    return <AuctionBox key={`${phase.space}-${bidder}-${phase.high}`} state={state} dispatch={dispatch} />;
  }

  if (phase.t === "debt") {
    const owed = state.obligations[0];
    const debtor = state.players[owed.from];
    const total = amountPaid(owed.splits);
    return (
      <Box accent>
        <p className="text-xs font-semibold uppercase tracking-widest text-loss">Mode dette</p>
        <p className="mt-1 text-lg">
          <Chip colour={debtor.colour} name={debtor.name} /> doit <b>{money(total)}</b>
        </p>
        <p className="text-sm text-mist">({owed.reason})</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm">
          <div className="rounded-lg bg-white/5 p-2">
            <p className="text-xs text-mist">Liquide</p>
            <p className="font-bold">{money(debtor.cash)}</p>
          </div>
          <div className="rounded-lg bg-loss/10 p-2">
            <p className="text-xs text-mist">Il manque</p>
            <p className="font-bold text-loss">{money(total - debtor.cash)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-mist">
          Revends des constructions, hypothèque, vends des parts ou emprunte. La dette se paie toute seule dès que le liquide suffit.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-gold" onClick={() => onOpen("manage")}>
            Mes propriétés
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => onOpen("loan")}>
            Emprunter
          </button>
          <BankruptButton onConfirm={() => dispatch({ t: "bankrupt" })} creditor={typeof owed.creditor === "number" ? state.players[owed.creditor].name : "la banque"} />
        </div>
      </Box>
    );
  }

  if (phase.t === "buy") {
    const space = BOARD[phase.space];
    if (!isProperty(space)) return null;
    return (
      <Box accent>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">À vendre</p>
        <p className="display mt-1 text-3xl font-semibold uppercase">
          <SpaceTag space={phase.space} />
        </p>
        <p className="text-sm text-mist">
          {me.name} a {money(me.cash)}. S'il refuse, tout le monde peut enchérir, lui compris.
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-gold flex-1" disabled={busy || me.cash < space.price} onClick={() => dispatch({ t: "buy" })}>
            Acheter {money(space.price)}
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => dispatch({ t: "decline" })}>
            Enchères
          </button>
        </div>
      </Box>
    );
  }

  const loansSoon = loansDueSoon(state, me.id);
  return (
    <Box accent>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">À toi de jouer</p>
        {me.inJail && <span className="rounded-full bg-loss/20 px-2 py-0.5 text-xs font-semibold text-loss">Relégué · tour {me.jailTurns + 1}/3</span>}
      </div>
      <p className="mt-1 text-2xl">
        <Chip colour={me.colour} name={me.name} />
      </p>
      {loansSoon.length > 0 && phase.t === "end" && (
        <p className="mt-2 rounded-lg bg-loss/15 px-3 py-2 text-sm text-loss">
          ⚠ Échéance au prochain tour : {money(loansSoon.reduce((sum, loan) => sum + loan.due, 0))} à rembourser.
        </p>
      )}
      {phase.t === "roll" && (
        <div className="mt-3 space-y-2">
          <button type="button" className="btn btn-gold w-full py-3 text-base" disabled={busy} onClick={() => dispatch({ t: "roll" })}>
            🎲 {state.rollAgain || state.doubles > 0 ? "Double ! Relancer" : "Lancer les dés"} <kbd className="ml-1 rounded bg-black/15 px-1.5 text-xs">Espace</kbd>
          </button>
          {me.inJail && (
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost flex-1" disabled={busy || me.cash < CONFIG.jailFine} onClick={() => dispatch({ t: "payJail" })}>
                Payer {money(CONFIG.jailFine)}
              </button>
              <button type="button" className="btn btn-ghost flex-1" disabled={busy || me.keepCards.length === 0} onClick={() => dispatch({ t: "useCard" })}>
                Remontée directe
              </button>
            </div>
          )}
          {me.inJail && <p className="text-xs text-mist">Un double te libère (sans rejouer). Au 3e tour sans double, tu paies {CONFIG.jailFine} M€ et tu avances.</p>}
        </div>
      )}
      {phase.t === "end" && (
        <button type="button" className="btn btn-gold mt-3 w-full py-3 text-base" disabled={busy} onClick={() => dispatch({ t: "endTurn" })}>
          Fin de tour <kbd className="ml-1 rounded bg-black/15 px-1.5 text-xs">Entrée</kbd>
        </button>
      )}
    </Box>
  );
}

function BankruptButton({ onConfirm, creditor }: { onConfirm: () => void; creditor: string }) {
  const [sure, setSure] = useState(false);
  if (!sure)
    return (
      <button type="button" className="btn btn-ghost text-loss" onClick={() => setSure(true)}>
        Déclarer faillite
      </button>
    );
  return (
    <div className="w-full rounded-xl border border-loss/40 bg-loss/10 p-3 text-sm">
      Tout part à {creditor} et le joueur est éliminé. Sûr ?
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn btn-danger" onClick={onConfirm}>
          Oui, faillite
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setSure(false)}>
          Non
        </button>
      </div>
    </div>
  );
}

function AuctionBox({ state, dispatch }: { state: GameState; dispatch: (action: Parameters<GameApi["dispatch"]>[0]) => void }) {
  const phase = state.phase as Extract<GameState["phase"], { t: "auction" }>;
  const bidder = state.players[phase.bidders[phase.turn]];
  const min = minimumBid(phase.high, phase.leader);
  const [amount, setAmount] = useState(Math.min(min, bidder.cash));
  const space = BOARD[phase.space];
  return (
    <Box accent>
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">Enchères{phase.queue.length ? ` · encore ${phase.queue.length} après` : ""}</p>
      <p className="display mt-1 text-3xl font-semibold uppercase">
        <SpaceTag space={phase.space} />
      </p>
      <p className="text-sm text-mist">
        Valeur : {isProperty(space) ? money(space.price) : "—"} · Meilleure offre :{" "}
        {phase.leader === null ? "aucune" : (
          <>
            <b className="text-chalk">{money(phase.high)}</b> par {state.players[phase.leader].name}
          </>
        )}
      </p>
      <div className="mt-3 rounded-xl bg-white/5 p-3">
        <p className="text-sm">
          Au tour de <Chip colour={bidder.colour} name={bidder.name} /> <span className="text-mist">({money(bidder.cash)})</span>
        </p>
        <div className="mt-2 flex gap-2">
          <input
            type="number"
            className="field"
            value={amount}
            min={min}
            step={10}
            aria-label="Mise"
            onChange={(event) => setAmount(Math.floor(Number(event.target.value) || 0))}
          />
          <button type="button" className="btn btn-gold" disabled={amount < min || amount > bidder.cash} onClick={() => dispatch({ t: "bid", player: bidder.id, amount })}>
            Miser
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => dispatch({ t: "pass", player: bidder.id })}>
            Passer
          </button>
        </div>
        <div className="mt-2 flex gap-1.5">
          {[0, 20, 50, 100].map((extra) => (
            <button
              key={extra}
              type="button"
              className="rounded-md bg-white/10 px-2 py-1 text-xs hover:bg-white/20 disabled:opacity-30"
              disabled={min + extra > bidder.cash}
              onClick={() => setAmount(min + extra)}
            >
              {money(min + extra)}
            </button>
          ))}
        </div>
        {bidder.cash < min && <p className="mt-2 text-xs text-loss">Pas assez de liquide pour la mise minimale : il ne reste qu'à passer.</p>}
      </div>
      <p className="mt-2 text-xs text-mist">
        Encore en lice : {phase.bidders.map((id) => state.players[id].name).join(", ")}. Qui passe ne revient plus.
      </p>
    </Box>
  );
}

function describeAssets(state: GameState, assets: Assets): string {
  const parts = [
    assets.cash ? money(assets.cash) : "",
    ...assets.spaces.map((space) => BOARD[space].name + (state.holdings[space].mortgaged ? " (hyp.)" : "")),
    ...assets.keepCards.map(() => "carte Remontée directe"),
    ...assets.shares.map((share) => `${share.pct} % de ${BOARD[share.space].name}`),
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "rien";
}

function describeOffer(state: GameState, offer: Offer): React.ReactNode {
  const name = (id: PlayerId) => state.players[id].name;
  switch (offer.t) {
    case "trade":
      return (
        <ul className="space-y-1">
          <li>
            <b>{name(offer.from)}</b> donne : {describeAssets(state, offer.give)}
          </li>
          <li>
            <b>{name(offer.to)}</b> donne : {describeAssets(state, offer.get)}
          </li>
        </ul>
      );
    case "loan": {
      const due = Math.ceil((offer.amount * (100 + offer.rate)) / 100);
      return (
        <p>
          <b>{name(offer.lender)}</b> prête {money(offer.amount)} à <b>{name(offer.borrower)}</b>, à {offer.rate} % sur {offer.turns} tour(s) : {money(due)} à
          rembourser.
        </p>
      );
    }
    case "repay": {
      const loan = state.loans.find((l) => l.id === offer.loanId);
      return (
        <p>
          Solder le prêt n° {offer.loanId} pour {money(offer.amount)} au lieu de {money(loan?.due ?? 0)}.
        </p>
      );
    }
    case "renegotiate":
      return (
        <p>
          Prêt n° {offer.loanId} : {money(offer.due)} dus dans {offer.turnsLeft} tour(s).
        </p>
      );
    case "shares":
      return (
        <p>
          <b>{name(offer.buyer)}</b> achète {offer.pct} % de {BOARD[offer.space].name} à <b>{name(offer.seller)}</b> pour {money(offer.price)}.
        </p>
      );
  }
}

function OfferBox({ state, offer, dispatch }: { state: GameState; offer: Offer; dispatch: (action: Parameters<GameApi["dispatch"]>[0]) => void }) {
  const to = state.players[offer.to];
  const titles = { trade: "Proposition d'échange", loan: "Proposition de prêt", repay: "Demande de remise", renegotiate: "Renégociation", shares: "Vente de parts" };
  return (
    <Box accent>
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">{titles[offer.t]}</p>
      <p className="mt-1 text-sm">
        De <PlayerChip state={state} id={offer.from} /> à <PlayerChip state={state} id={offer.to} />
      </p>
      <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm">{describeOffer(state, offer)}</div>
      <p className="mt-3 text-sm text-mist">Passe l'écran à {to.name} pour qu'il réponde.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn btn-gold" onClick={() => dispatch({ t: "accept" })}>
          {to.name} accepte
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ t: "refuse" })}>
          {to.name} refuse
        </button>
        <button type="button" className="btn btn-ghost text-mist" onClick={() => dispatch({ t: "cancelOffer" })}>
          Retirer
        </button>
      </div>
    </Box>
  );
}

function ManageBar({ state, who, onOpen, busy }: { state: GameState; who: PlayerId; onOpen: (panel: Panel) => void; busy: boolean }) {
  const others = activePlayers(state).length > 1;
  const items: { id: Exclude<Panel, null>; label: string; icon: string }[] = [
    { id: "manage", label: "Propriétés", icon: "🏗️" },
    { id: "trade", label: "Échange", icon: "🔁" },
    { id: "loan", label: "Prêts", icon: "🤝" },
    { id: "shares", label: "Parts", icon: "📈" },
  ];
  return (
    <nav className="grid grid-cols-4 gap-2" aria-label={`Gestion de ${state.players[who].name}`}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={busy || (item.id !== "manage" && !others)}
          onClick={() => onOpen(item.id)}
          className="flex flex-col items-center gap-1 rounded-xl border border-edge bg-panel py-2.5 text-xs font-semibold hover:border-gold/50 hover:bg-panel-2"
        >
          <span className="text-lg">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}

// ----------------------------------------------------------------------------- players

function Money({ value }: { value: number }) {
  const previous = useRef(value);
  const [flash, setFlash] = useState("");
  useEffect(() => {
    if (value === previous.current) return;
    setFlash(value > previous.current ? "flash-gain" : "flash-loss");
    previous.current = value;
    const timer = setTimeout(() => setFlash(""), 900);
    return () => clearTimeout(timer);
  }, [value]);
  return <span className={flash}>{money(value)}</span>;
}

function PlayerCard({ state, player, highlight = false }: { state: GameState; player: Player; highlight?: boolean }) {
  const spaces = propertiesOf(state, player.id);
  const shares = state.holdings.flatMap((holding, space) => (holding.shares[player.id] ? [{ space, pct: holding.shares[player.id] }] : []));
  const lent = state.loans.filter((loan) => loan.lender === player.id);
  const borrowed = state.loans.filter((loan) => loan.borrower === player.id);
  return (
    <section className={`rounded-2xl border bg-panel p-4 ${highlight ? "border-edge" : "border-edge/60"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <Chip colour={player.colour} name={player.name} />
          <p className="text-xs text-mist">
            Valeur nette {money(netWorth(state, player.id))}
            {player.inJail && <span className="text-loss"> · relégué</span>}
          </p>
        </div>
        <p className="display text-3xl font-extrabold text-gold">
          <Money value={player.cash} />
        </p>
      </div>

      {spaces.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {groupSpaces(spaces).map((group) => (
            <div key={group.label} className="flex items-start gap-2 text-xs">
              <span className="mt-0.5 h-3 w-1.5 shrink-0 rounded-sm" style={{ background: group.colour }} />
              <span className="flex flex-wrap gap-x-2 gap-y-0.5">
                {group.spaces.map((space) => {
                  const holding = state.holdings[space];
                  return (
                    <span key={space} className={holding.mortgaged ? "text-loss line-through" : ""}>
                      {BOARD[space].name}
                      {holding.level > 0 && <span className="text-gain"> {holding.level === 5 ? "★" : "▪".repeat(holding.level)}</span>}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
        </div>
      )}
      {spaces.length === 0 && <p className="mt-2 text-xs text-dim">Aucune propriété.</p>}

      {(shares.length > 0 || lent.length > 0 || borrowed.length > 0 || player.keepCards.length > 0) && (
        <ul className="mt-3 space-y-1 border-t border-edge pt-2 text-xs">
          {shares.map(({ space, pct }) => {
            const status = sharesStatus(state, space);
            return (
              <li key={`s${space}`} className="flex justify-between">
                <span>
                  📈 {pct} % de {BOARD[space].name}
                </span>
                <span className={status === "active" ? "text-gain" : "text-dim"}>{status === "active" ? "active" : status === "inactive" ? "inactive" : "suspendue"}</span>
              </li>
            );
          })}
          {lent.map((loan) => (
            <li key={`l${loan.id}`} className="flex justify-between">
              <span>
                🤝 Prêté à {state.players[loan.borrower].name} : {money(loan.principal)}
              </span>
              <span className="text-mist">
                {money(loan.due)} · {loan.turnsLeft} t.
              </span>
            </li>
          ))}
          {borrowed.map((loan) => (
            <li key={`b${loan.id}`} className={`flex justify-between ${loan.turnsLeft <= 1 ? "font-semibold text-loss" : ""}`}>
              <span>
                💳 Dû à {state.players[loan.lender].name} {loan.turnsLeft <= 1 && "⚠"}
              </span>
              <span>
                {money(loan.due)} · {loan.turnsLeft} t.
              </span>
            </li>
          ))}
          {player.keepCards.length > 0 && <li>🎟️ {player.keepCards.length} carte(s) Remontée directe</li>}
        </ul>
      )}
    </section>
  );
}

function Others({ state, except }: { state: GameState; except: PlayerId }) {
  const waiting = actor(state);
  return (
    <section className="rounded-2xl border border-edge bg-panel p-2">
      {state.players
        .filter((player) => player.id !== except)
        .map((player) => (
          <div key={player.id} className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-sm ${player.bankrupt ? "opacity-40" : ""}`}>
            <span className="flex items-center gap-2">
              <Chip colour={player.colour} name={player.name} />
              {player.id === state.active && <span className="text-xs text-gold">joue</span>}
              {player.id === waiting && player.id !== state.active && <span className="text-xs text-gold">doit répondre</span>}
              {player.inJail && !player.bankrupt && <span className="text-xs text-loss">relégué</span>}
              {player.bankrupt && <span className="text-xs text-loss">faillite</span>}
            </span>
            <span className="flex items-center gap-3 text-xs text-mist">
              <span>{propertiesOf(state, player.id).length} prop.</span>
              <b className="text-chalk">
                <Money value={player.cash} />
              </b>
            </span>
          </div>
        ))}
    </section>
  );
}

const LOG_ICON: Record<string, string> = {
  dice: "🎲",
  move: "➜",
  money: "€",
  property: "🏷️",
  card: "🃏",
  jail: "⬇",
  build: "🏗️",
  loan: "🤝",
  shares: "📈",
  trade: "🔁",
  bankrupt: "💥",
  info: "•",
};

function Journal({ state }: { state: GameState }) {
  const entries = state.log.slice(-80).reverse();
  return (
    <section className="flex min-h-48 flex-1 flex-col rounded-2xl border border-edge bg-panel">
      <h3 className="border-b border-edge px-4 py-2 text-xs font-semibold uppercase tracking-widest text-mist">Journal</h3>
      <ol className="scroll-thin max-h-72 flex-1 space-y-1 overflow-y-auto px-4 py-2 text-xs lg:max-h-none" aria-live="polite">
        {entries.map((entry, index) => (
          <li key={state.log.length - index} className={`flex gap-2 ${index === 0 ? "text-chalk" : "text-mist"}`}>
            <span className="w-7 shrink-0 text-dim">T{entry.turn}</span>
            <span className="w-4 shrink-0 text-center">{LOG_ICON[entry.kind]}</span>
            <span>{entry.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
