import { GameEvent } from "../types/overlay";

export const CHAMPION_NAME_FIXES: Record<string, string> = {
  masteryi: "MasterYi",
  kaisa: "Kaisa",
  "kai'sa": "Kaisa",
  chogath: "Chogath",
  "cho'gath": "Chogath",
  leblanc: "Leblanc",
  khazix: "Khazix",
  "kha'zix": "Khazix",
  velkoz: "Velkoz",
  "vel'koz": "Velkoz",
  belveth: "Belveth",
  "bel'veth": "Belveth",
  ksante: "KSante",
  "k'sante": "KSante",
  kogmaw: "KogMaw",
  "kog'maw": "KogMaw",
  reksai: "RekSai",
  "rek'sai": "RekSai",
  twistedfate: "TwistedFate",
  xinzhao: "XinZhao",
  missfortune: "MissFortune",
  drmundo: "DrMundo",
  jarvaniv: "JarvanIV",
  leesin: "LeeSin",
  chogat: "Chogath",
  aurelionsol: "AurelionSol",
  tahmkench: "TahmKench",
  wukong: "MonkeyKing",
  monkeyking: "MonkeyKing",
  renata: "Renata",
  renataglasc: "Renata",
  fiddlesticks: "Fiddlesticks",
  nunu: "Nunu",
  nunuwillump: "Nunu",
  "nunu&willump": "Nunu",
};



export const getChampionImage = (championName: string, ddVersion: string) => {
  const normalized = championName.toLowerCase().replace(/['\s&.]/g, "");
  const fixedName = CHAMPION_NAME_FIXES[normalized] || CHAMPION_NAME_FIXES[championName.toLowerCase()] || championName;
  
  // Final safety check: if it still has spaces or apostrophes (unlikely with normalization above but for clarity)
  const finalId = fixedName.replace(/['\s]/g, "");

  return `https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${finalId}.png`;
};


export const translateTier = (tier: string) => {
  const map: Record<string, string> = {
    IRON: "HIERRO",
    BRONZE: "BRONCE",
    SILVER: "PLATA",
    GOLD: "ORO",
    PLATINUM: "PLATINO",
    EMERALD: "ESMERALDA",
    DIAMOND: "DIAMANTE",
    MASTER: "MAESTRO",
    GRANDMASTER: "GRAN MAESTRO",
    CHALLENGER: "RETADOR",
    UNRANKED: "UNRANKED",
  };
  return map[tier?.toUpperCase()] || tier || "";
};

export const getTierValue = (tier: string) => {
  const tiers = [
    "IRON",
    "BRONZE",
    "SILVER",
    "GOLD",
    "PLATINUM",
    "EMERALD",
    "DIAMOND",
    "MASTER",
    "GRANDMASTER",
    "CHALLENGER",
  ];
  return tiers.indexOf(tier?.toUpperCase());
};

export const getRankValue = (tier: string, rank: string) => {
  const tierVal = getTierValue(tier);
  const ranks = ["IV", "III", "II", "I"];
  let rankVal = ranks.indexOf(rank);
  if (rankVal === -1) rankVal = 0;
  return tierVal * 100 + rankVal; 
};

/**
 * Calcula el LP Total absoluto para seguimiento de sesión.
 * Asume:
 *  - Cada Tier (Iron a Diamond) tiene 4 divisiones de 100 LP.
 *  - Master+ se maneja como un bloque continuo desde Diamond I.
 */
export const calculateTotalLP = (tier: string, rank: string, lp: number) => {
  const tierOrder = [
    "IRON",
    "BRONZE",
    "SILVER",
    "GOLD",
    "PLATINUM",
    "EMERALD",
    "DIAMOND",
    "MASTER",
    "GRANDMASTER",
    "CHALLENGER",
  ];
  const tierIndex = tierOrder.indexOf(tier?.toUpperCase());

  if (tierIndex === -1) return 0; // Unranked

  // Master+ (Index 7+) -> Base LP es fijo donde termina Diamond (2800) + LP raw
  // Diamond I termina en: 6 (Diamond) * 400 + 300 (Div I) + 100 = 2800
  if (tierIndex >= 7) {
    return 2800 + lp;
  }

  // Para tiers con divisiones (IV=0, III=100, II=200, I=300)
  const ranks = ["IV", "III", "II", "I"]; // 0, 1, 2, 3
  let rankIndex = ranks.indexOf(rank);
  if (rankIndex === -1) rankIndex = 0; // Default a IV si no encuentra

  // Total = (Tier * 400) + (Rank * 100) + LP
  return tierIndex * 400 + rankIndex * 100 + lp;
};

export const getSpellName = (spellId: number): string => {
  const spellMap: Record<number, string> = {
    1: "Boost",
    3: "Exhaust",
    4: "Flash",
    6: "Haste",
    7: "Heal",
    11: "Smite",
    12: "Teleport",
    13: "Mana",
    14: "Dot",
    21: "Barrier",
    32: "Snowball",
  };
  return spellMap[spellId] || "Flash";
};

export const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const getEventIcon = (event: GameEvent) => {
  switch (event.EventName) {
    case "ChampionKill":
      return "💀";
    case "DragonKill":
      return "🐉";
    case "BaronKill":
      return "👑";
    case "HeraldKill":
      return "👾";
    case "TurretKilled":
      return "🗼";
    case "InhibKilled":
      return "🏛️";
    case "Multikill":
      return "🔥";
    case "Ace":
      return "💯";
    case "FirstBlood":
      return "🩸";
    default:
      return "⚔️";
  }
};

export const getEventText = (event: GameEvent) => {
  switch (event.EventName) {
    case "ChampionKill":
      return `${event.KillerName} eliminó a ${event.VictimName}`;
    case "DragonKill":
      return `${event.DragonType || "Dragón"} eliminado`;
    case "BaronKill":
      return "Barón Nashor eliminado";
    case "HeraldKill":
      return "Heraldo eliminado";
    case "TurretKilled":
      return "Torre destruida";
    case "InhibKilled":
      return "Inhibidor destruido";
    case "Multikill":
      return `${event.KillerName} - ¡Multi-asesinato!`;
    case "Ace":
      return "¡Aniquilados! (Ace)";
    case "FirstBlood":
      return `¡Primera sangre! (${event.KillerName})`;
    default:
      return event.EventName;
  }
};
