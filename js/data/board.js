// board.js — les 40 cases du plateau FootPoloy

// Types de cases
export const CELL_TYPE = {
  GO: 'go',
  CLUB: 'club',
  CARD_FIFA: 'card_fifa',
  CARD_MERCATO: 'card_mercato',
  TAX: 'tax',
  STADIUM: 'stadium',
  EQUIPMENTIER: 'equipmentier',
  JAIL: 'jail',
  GO_TO_JAIL: 'go_to_jail',
  FREE_PARKING: 'free_parking',
};

// Championnats
export const LEAGUE = {
  SAUDI: 'Saudi Pro League',
  EREDIVISIE: 'Eredivisie',
  LIGA_PORTUGAL: 'Liga Portugal',
  LIGUE1: 'Ligue 1',
  BUNDESLIGA: 'Bundesliga',
  SERIE_A: 'Serie A',
  PREMIER_LEAGUE: 'Premier League',
  LA_LIGA: 'La Liga',
};

export const LEAGUE_COLOR = {
  [LEAGUE.SAUDI]: '#8B5A2B',
  [LEAGUE.EREDIVISIE]: '#7EC8E3',
  [LEAGUE.LIGA_PORTUGAL]: '#E75480',
  [LEAGUE.LIGUE1]: '#F28C28',
  [LEAGUE.BUNDESLIGA]: '#D62828',
  [LEAGUE.SERIE_A]: '#F5C518',
  [LEAGUE.PREMIER_LEAGUE]: '#2E8B57',
  [LEAGUE.LA_LIGA]: '#1D3557',
};

// loyers : [nu, 1CE, 2CE, 3CE, 4CE, SNG]
export const BOARD = [
  { id: 0,  name: 'Droits TV',          type: CELL_TYPE.GO },
  { id: 1,  name: 'Al Nassr',           type: CELL_TYPE.CLUB, league: LEAGUE.SAUDI,         price: 60,  rents: [2, 10, 30, 90, 160, 250],          buildCost: 50,  mortgageValue: 30 },
  { id: 2,  name: 'FIFA',               type: CELL_TYPE.CARD_FIFA },
  { id: 3,  name: 'Al Hilal',           type: CELL_TYPE.CLUB, league: LEAGUE.SAUDI,         price: 60,  rents: [4, 20, 60, 180, 320, 450],          buildCost: 50,  mortgageValue: 30 },
  { id: 4,  name: 'Fair-Play Financier',type: CELL_TYPE.TAX,  amount: 200, toCagnotte: true },
  { id: 5,  name: 'Santiago Bernabéu',  type: CELL_TYPE.STADIUM, price: 200, mortgageValue: 100 },
  { id: 6,  name: 'PSV',                type: CELL_TYPE.CLUB, league: LEAGUE.EREDIVISIE,    price: 100, rents: [6, 30, 90, 270, 400, 550],          buildCost: 50,  mortgageValue: 50 },
  { id: 7,  name: 'Mercato',            type: CELL_TYPE.CARD_MERCATO },
  { id: 8,  name: 'Ajax',               type: CELL_TYPE.CLUB, league: LEAGUE.EREDIVISIE,    price: 100, rents: [6, 30, 90, 270, 400, 550],          buildCost: 50,  mortgageValue: 50 },
  { id: 9,  name: 'Feyenoord',          type: CELL_TYPE.CLUB, league: LEAGUE.EREDIVISIE,    price: 120, rents: [8, 40, 100, 300, 450, 600],         buildCost: 50,  mortgageValue: 60 },
  { id: 10, name: 'Relégation',         type: CELL_TYPE.JAIL },
  { id: 11, name: 'Sporting CP',        type: CELL_TYPE.CLUB, league: LEAGUE.LIGA_PORTUGAL, price: 140, rents: [10, 50, 150, 450, 625, 750],        buildCost: 100, mortgageValue: 70 },
  { id: 12, name: 'Nike',               type: CELL_TYPE.EQUIPMENTIER, price: 150, mortgageValue: 75 },
  { id: 13, name: 'Benfica',            type: CELL_TYPE.CLUB, league: LEAGUE.LIGA_PORTUGAL, price: 140, rents: [10, 50, 150, 450, 625, 750],        buildCost: 100, mortgageValue: 70 },
  { id: 14, name: 'Porto',              type: CELL_TYPE.CLUB, league: LEAGUE.LIGA_PORTUGAL, price: 160, rents: [12, 60, 180, 500, 700, 900],        buildCost: 100, mortgageValue: 80 },
  { id: 15, name: 'Wembley',            type: CELL_TYPE.STADIUM, price: 200, mortgageValue: 100 },
  { id: 16, name: 'Lyon',               type: CELL_TYPE.CLUB, league: LEAGUE.LIGUE1,        price: 180, rents: [14, 70, 200, 550, 750, 950],        buildCost: 100, mortgageValue: 90 },
  { id: 17, name: 'FIFA',               type: CELL_TYPE.CARD_FIFA },
  { id: 18, name: 'Marseille',          type: CELL_TYPE.CLUB, league: LEAGUE.LIGUE1,        price: 180, rents: [14, 70, 200, 550, 750, 950],        buildCost: 100, mortgageValue: 90 },
  { id: 19, name: 'PSG',                type: CELL_TYPE.CLUB, league: LEAGUE.LIGUE1,        price: 200, rents: [16, 80, 220, 600, 800, 1000],       buildCost: 100, mortgageValue: 100 },
  { id: 20, name: 'Trêve Internationale', type: CELL_TYPE.FREE_PARKING },
  { id: 21, name: 'Dortmund',           type: CELL_TYPE.CLUB, league: LEAGUE.BUNDESLIGA,    price: 220, rents: [18, 90, 250, 700, 875, 1050],       buildCost: 150, mortgageValue: 110 },
  { id: 22, name: 'Mercato',            type: CELL_TYPE.CARD_MERCATO },
  { id: 23, name: 'Leverkusen',         type: CELL_TYPE.CLUB, league: LEAGUE.BUNDESLIGA,    price: 220, rents: [18, 90, 250, 700, 875, 1050],       buildCost: 150, mortgageValue: 110 },
  { id: 24, name: 'Bayern Munich',      type: CELL_TYPE.CLUB, league: LEAGUE.BUNDESLIGA,    price: 240, rents: [20, 100, 300, 750, 925, 1100],      buildCost: 150, mortgageValue: 120 },
  { id: 25, name: 'San Siro',           type: CELL_TYPE.STADIUM, price: 200, mortgageValue: 100 },
  { id: 26, name: 'AC Milan',           type: CELL_TYPE.CLUB, league: LEAGUE.SERIE_A,       price: 260, rents: [22, 110, 330, 800, 975, 1150],      buildCost: 150, mortgageValue: 130 },
  { id: 27, name: 'Inter',              type: CELL_TYPE.CLUB, league: LEAGUE.SERIE_A,       price: 260, rents: [22, 110, 330, 800, 975, 1150],      buildCost: 150, mortgageValue: 130 },
  { id: 28, name: 'Adidas',             type: CELL_TYPE.EQUIPMENTIER, price: 150, mortgageValue: 75 },
  { id: 29, name: 'Juventus',           type: CELL_TYPE.CLUB, league: LEAGUE.SERIE_A,       price: 280, rents: [24, 120, 360, 850, 1025, 1200],     buildCost: 150, mortgageValue: 140 },
  { id: 30, name: 'Relégué !',          type: CELL_TYPE.GO_TO_JAIL },
  { id: 31, name: 'Liverpool',          type: CELL_TYPE.CLUB, league: LEAGUE.PREMIER_LEAGUE,price: 300, rents: [26, 130, 390, 900, 1100, 1275],     buildCost: 200, mortgageValue: 150 },
  { id: 32, name: 'Manchester United',  type: CELL_TYPE.CLUB, league: LEAGUE.PREMIER_LEAGUE,price: 300, rents: [26, 130, 390, 900, 1100, 1275],     buildCost: 200, mortgageValue: 150 },
  { id: 33, name: 'FIFA',               type: CELL_TYPE.CARD_FIFA },
  { id: 34, name: 'Manchester City',    type: CELL_TYPE.CLUB, league: LEAGUE.PREMIER_LEAGUE,price: 320, rents: [28, 150, 450, 1000, 1200, 1400],    buildCost: 200, mortgageValue: 160 },
  { id: 35, name: 'Parc des Princes',   type: CELL_TYPE.STADIUM, price: 200, mortgageValue: 100 },
  { id: 36, name: 'Mercato',            type: CELL_TYPE.CARD_MERCATO },
  { id: 37, name: 'FC Barcelone',       type: CELL_TYPE.CLUB, league: LEAGUE.LA_LIGA,       price: 350, rents: [35, 175, 500, 1100, 1300, 1500],    buildCost: 200, mortgageValue: 175 },
  { id: 38, name: 'Salary Cap',         type: CELL_TYPE.TAX,  amount: 100, toCagnotte: true },
  { id: 39, name: 'Real Madrid',        type: CELL_TYPE.CLUB, league: LEAGUE.LA_LIGA,       price: 400, rents: [50, 200, 600, 1400, 1700, 2000],    buildCost: 200, mortgageValue: 200 },
];

// Index utiles
export const STADIUM_IDS = BOARD.filter(c => c.type === CELL_TYPE.STADIUM).map(c => c.id);
export const EQUIPMENTIER_IDS = BOARD.filter(c => c.type === CELL_TYPE.EQUIPMENTIER).map(c => c.id);

/** Retourne toutes les cases club d'un championnat */
export function getLeagueClubs(league) {
  return BOARD.filter(c => c.type === CELL_TYPE.CLUB && c.league === league);
}

/** Retourne le prochain stade dans le sens du jeu à partir de position */
export function nextStadiumFrom(position) {
  for (let i = 1; i <= 40; i++) {
    const cell = BOARD[(position + i) % 40];
    if (cell.type === CELL_TYPE.STADIUM) return cell;
  }
  return null;
}

/** Retourne le prochain équipementier dans le sens du jeu à partir de position */
export function nextEquipmentierFrom(position) {
  for (let i = 1; i <= 40; i++) {
    const cell = BOARD[(position + i) % 40];
    if (cell.type === CELL_TYPE.EQUIPMENTIER) return cell;
  }
  return null;
}
