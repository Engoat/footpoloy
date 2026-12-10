import { describe, expect, it } from "vitest";
import { act, landOn, moneyInPlay, own, table } from "./helpers";

describe("mode dette et faillite (§3.9)", () => {
  it("bloque la suite tant que la dette n'est pas payée, puis reprend", () => {
    let s = table();
    own(s, 1, 37, 39);
    s.holdings[39].level = 2; // 600
    own(s, 0, 5);
    s.players[0].cash = 500;
    s = landOn(s, 0, 39);
    expect(s.phase.t).toBe("debt");
    expect(() => act(s, { t: "endTurn" })).toThrow();
    s = act(s, { t: "mortgage", space: 5 });
    expect(s.phase.t).toBe("end");
    expect(s.players[0].cash).toBe(0);
    expect(s.players[1].cash).toBe(2100);
  });

  it("envers un joueur : liquide, propriétés, constructions revendues à 50 %, cartes au créancier", () => {
    let s = table();
    own(s, 1, 37, 39);
    s.holdings[39].level = 5; // 2000
    own(s, 0, 6, 8, 9, 12);
    s.holdings[6].level = 1;
    s.holdings[8].level = 1;
    s.holdings[9].level = 1;
    s.stock.centres = 29;
    s.holdings[12].mortgaged = true;
    s.players[0].keepCards = ["M9"];
    s.players[0].cash = 100;
    s = landOn(s, 0, 39);
    s = act(s, { t: "bankrupt" });
    expect(s.players[0]).toMatchObject({ bankrupt: true, cash: 0, eliminatedRank: 1 });
    expect([6, 8, 9, 12].map((space) => s.holdings[space].owner)).toEqual([1, 1, 1, 1]);
    expect([6, 8, 9].map((space) => s.holdings[space].level)).toEqual([0, 0, 0]);
    expect(s.stock.centres).toBe(32);
    expect(s.players[1].keepCards).toEqual(["M9"]);
    // 100 cash + 3 × 25 from the centres − 8 (10 % of Nike's 75 mortgage)
    expect(s.players[1].cash).toBe(1500 + 175 - 8);
    expect(s.active).toBe(1);
  });

  it("envers la banque : constructions rendues, propriétés aux enchères sans hypothèque, cartes sous le paquet", () => {
    let s = table();
    own(s, 0, 1, 3, 5);
    s.holdings[1].level = 1;
    s.holdings[3].level = 1;
    s.holdings[5].mortgaged = true;
    s.stock.centres = 30;
    s.players[0].keepCards = ["F5"];
    s.decks.fifa = s.decks.fifa.filter((id) => id !== "F5");
    s.players[0].cash = 30;
    s = landOn(s, 0, 4); // Fair-Play Financier: 200 to the pot
    expect(s.phase.t).toBe("debt");
    s = act(s, { t: "bankrupt" });
    expect(s.stock.centres).toBe(32);
    expect(s.decks.fifa.at(-1)).toBe("F5");
    expect(s.pot).toBe(30);
    expect(s.phase).toMatchObject({ t: "auction", space: 1, queue: [3, 5] });
    expect(s.holdings[5]).toMatchObject({ owner: null, mortgaged: false });
    // player 1 wins Al Nassr, nobody wants the others
    s = act(s, { t: "bid", player: 1, amount: 40 });
    s = act(s, { t: "pass", player: 2 });
    expect(s.holdings[1].owner).toBe(1);
    expect(s.phase).toMatchObject({ t: "auction", space: 3 });
    s = act(s, { t: "pass", player: 1 });
    s = act(s, { t: "pass", player: 2 });
    s = act(s, { t: "pass", player: 1 });
    s = act(s, { t: "pass", player: 2 });
    expect(s.holdings[3].owner).toBe(null);
    expect(s.active).toBe(1);
    expect(s.phase.t).toBe("roll");
  });

  it("fin de partie : le dernier joueur actif gagne", () => {
    let s = table(2);
    own(s, 1, 37, 39);
    s.holdings[39].level = 5;
    s.players[0].cash = 10;
    s = landOn(s, 0, 39);
    s = act(s, { t: "bankrupt" });
    expect(s.phase).toEqual({ t: "over", winner: 1, reason: "last" });
    expect(() => act(s, { t: "roll" })).toThrow(/terminée/);
  });

  it("aucun argent ne se crée ni ne disparaît pendant une faillite", () => {
    let s = table();
    own(s, 1, 37, 39);
    s.holdings[39].level = 4;
    own(s, 0, 31, 32, 34);
    s.holdings[31].level = 2;
    s.holdings[32].level = 2;
    s.holdings[34].level = 2;
    s.players[0].cash = 50;
    const before = moneyInPlay(s) - s.bankIssued;
    s = landOn(s, 0, 39);
    s = act(s, { t: "bankrupt" });
    expect(moneyInPlay(s) - s.bankIssued).toBe(before);
  });
});
