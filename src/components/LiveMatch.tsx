import { useEffect, useState, useRef } from "react";

// ============ HELPERS ============

// Mapa de nombres normalizados (Live Client API -> Data Dragon)
const CHAMPION_NAME_FIXES: Record<string, string> = {
  masteryi: "MasterYi",
  kaisa: "Kaisa",
  "kai'sa": "Kaisa",
  chogath: "Chogath",
  "cho'gath": "Chogath",
  kogmaw: "KogMaw",
  "kog'maw": "KogMaw",
  khazix: "Khazix",
  "kha'zix": "Khazix",
  reksai: "RekSai",
  "rek'sai": "RekSai",
  velkoz: "Velkoz",
  "vel'koz": "Velkoz",
  belveth: "Belveth",
  "bel'veth": "Belveth",
  ksante: "KSante",
  "k'sante": "KSante",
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
  renata: "Renata",
  renataglasc: "Renata",
  fiddlesticks: "Fiddlesticks",
  nunu: "Nunu",
  nunuwillump: "Nunu",
  "nunu&willump": "Nunu",
};

const CHAMPION_ID_MAP: Record<number, string> = {
  1: "Annie",
  2: "Olaf",
  3: "Galio",
  4: "TwistedFate",
  5: "XinZhao",
  6: "Urgot",
  7: "LeBlanc",
  8: "Vladimir",
  9: "Fiddlesticks",
  10: "Kayle",
  11: "MasterYi",
  12: "Alistar",
  13: "Ryze",
  14: "Sion",
  15: "Sivir",
  16: "Soraka",
  17: "Teemo",
  18: "Tristana",
  19: "Warwick",
  20: "Nunu",
  21: "MissFortune",
  22: "Ashe",
  23: "Tryndamere",
  24: "Jax",
  25: "Morgana",
  26: "Zilean",
  27: "Singed",
  28: "Evelynn",
  29: "Twitch",
  30: "Karthus",
  31: "Chogath",
  32: "Amumu",
  33: "Rammus",
  34: "Anivia",
  35: "Shaco",
  36: "DrMundo",
  37: "Sona",
  38: "Kassadin",
  39: "Irelia",
  40: "Janna",
  41: "Gangplank",
  42: "Corki",
  43: "Karma",
  44: "Taric",
  45: "Veigar",
  48: "Trundle",
  50: "Swain",
  51: "Caitlyn",
  53: "Blitzcrank",
  54: "Malphite",
  55: "Katarina",
  56: "Nocturne",
  57: "Maokai",
  58: "Renekton",
  59: "JarvanIV",
  60: "Elise",
  61: "Orianna",
  62: "MonkeyKing",
  63: "Brand",
  64: "LeeSin",
  67: "Vayne",
  68: "Rumble",
  69: "Cassiopeia",
  72: "Skarner",
  74: "Heimerdinger",
  75: "Nasus",
  76: "Nidalee",
  77: "Udyr",
  78: "Poppy",
  79: "Gragas",
  80: "Pantheon",
  81: "Ezreal",
  82: "Mordekaiser",
  83: "Yorick",
  84: "Akali",
  85: "Kennen",
  86: "Garen",
  89: "Leona",
  90: "Malzahar",
  91: "Talon",
  92: "Riven",
  96: "KogMaw",
  98: "Shen",
  99: "Lux",
  101: "Xerath",
  102: "Shyvana",
  103: "Ahri",
  104: "Graves",
  105: "Fizz",
  106: "Volibear",
  107: "Rengar",
  110: "Varus",
  111: "Nautilus",
  112: "Viktor",
  113: "Sejuani",
  114: "Fiora",
  115: "Ziggs",
  117: "Lulu",
  119: "Draven",
  120: "Hecarim",
  121: "Khazix",
  122: "Darius",
  126: "Jayce",
  127: "Lissandra",
  131: "Diana",
  133: "Quinn",
  134: "Syndra",
  136: "AurelionSol",
  141: "Kayn",
  142: "Zoe",
  143: "Zyra",
  145: "Kaisa",
  147: "Seraphine",
  150: "Gnar",
  154: "Zac",
  157: "Yasuo",
  161: "Velkoz",
  163: "Taliyah",
  164: "Camille",
  166: "Akshan",
  200: "Belveth",
  201: "Braum",
  202: "Jhin",
  203: "Kindred",
  221: "Zeri",
  222: "Jinx",
  223: "TahmKench",
  234: "Viego",
  235: "Senna",
  236: "Lucian",
  238: "Zed",
  240: "Kled",
  245: "Ekko",
  246: "Qiyana",
  254: "Vi",
  266: "Aatrox",
  267: "Nami",
  268: "Azir",
  350: "Yuumi",
  360: "Samira",
  412: "Thresh",
  420: "Illaoi",
  421: "RekSai",
  427: "Ivern",
  429: "Kalista",
  432: "Bard",
  497: "Rakan",
  498: "Xayah",
  516: "Ornn",
  517: "Sylas",
  518: "Neeko",
  523: "Aphelios",
  526: "Rell",
  555: "Pyke",
  711: "Vex",
  777: "Yone",
  875: "Sett",
  876: "Lillia",
  887: "Gwen",
  888: "Renata",
  895: "Nilah",
  897: "KSante",
  902: "Milio",
  910: "Hwei",
  950: "Naafiri",
  233: "Briar",
  901: "Smolder",
  893: "Aurora",
  799: "Ambessa",
};

function getChampionImageUrl(
  idOrName: string | number | undefined,
  version: string,
  type: "icon" | "loading" = "icon",
): string {
  const fallback =
    type === "loading"
      ? `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/Aatrox_0.jpg`
      : `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/Aatrox.png`;

  if (!idOrName) {
    return fallback;
  }

  let name = "";

  // Si es un ID numérico, usamos el mapa
  if (typeof idOrName === "number") {
    name = CHAMPION_ID_MAP[idOrName] || "";
  } else {
    name = String(idOrName).trim();
  }

  // Si no obtuvimos nombre, fallback
  if (!name) {
    return fallback;
  }

  // Normalizar: quitar espacios y caracteres especiales para buscar en el mapa de fixes
  const normalizedKey = name.toLowerCase().replace(/[^a-z]/g, "");

  // Buscar en el mapa de correcciones
  if (CHAMPION_NAME_FIXES[normalizedKey]) {
    name = CHAMPION_NAME_FIXES[normalizedKey];
  } else if (CHAMPION_NAME_FIXES[name.toLowerCase()]) {
    name = CHAMPION_NAME_FIXES[name.toLowerCase()];
  } else {
    // Limpiar caracteres especiales pero conservar capitalización
    name = name.replace(/[^a-zA-Z0-9]/g, "");
  }

  // Última corrección para casos edge
  if (name.toLowerCase() === "fiddlesticks") name = "Fiddlesticks";
  if (name.toLowerCase() === "monkeyking") name = "MonkeyKing"; // Wukong en DDragon

  if (type === "loading") {
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${name}_0.jpg`;
  }
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${name}.png`;
}

function getSummonerSpellImageUrl(spellId: number, version: string): string {
  const SPELL_MAP: Record<number, string> = {
    1: "SummonerBoost",
    3: "SummonerExhaust",
    4: "SummonerFlash",
    6: "SummonerHaste",
    7: "SummonerHeal",
    11: "SummonerSmite",
    12: "SummonerTeleport",
    14: "SummonerDot",
    21: "SummonerBarrier",
    32: "SummonerSnowball",
  };
  const spellName = SPELL_MAP[spellId] || "SummonerFlash";
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${spellName}.png`;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// ============ INTERFACES ============
export interface LivePlayer {
  summonerName: string;
  championName?: string;
  championId?: number;
  teamId: number;
  spell1Id?: number;
  spell2Id?: number;
  riotId?: string;
  tagLine?: string;
  kills?: number;
  deaths?: number;
  assists?: number;
  creepScore?: number;
  wardScore?: number;
  items?: number[];
  position?: string;
  level?: number;
  currentGold?: number;
  isDead?: boolean;
  respawnTimer?: number;
}

export interface GameEvent {
  EventID: number;
  EventName: string;
  EventTime: number;
  KillerName?: string;
  VictimName?: string;
  Assisters?: string[];
  DragonType?: string;
  TurretKilled?: string;
  Stolen?: string;
  Recipient?: string;
  Acer?: string;
  AcingTeam?: string;
}

export interface GameStats {
  gameMode: string;
  gameTime: number;
  mapName: string;
  mapNumber: number;
  mapTerrain: string;
}

interface GoldDataPoint {
  time: number;
  blueGold: number;
  redGold: number;
}

interface LiveMatchProps {
  players: LivePlayer[];
  gameStats?: GameStats;
  events?: GameEvent[];
}

// ============ COMPONENTS ============

function LivePlayerCard({
  p,
  version,
  color,
}: {
  p: LivePlayer;
  version: string;
  color: "blue" | "red";
}) {
  const getItemUrl = (id: number) =>
    `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${id}.png`;

  const championName =
    p.championName ||
    (typeof p.championId === "string" ? p.championId : "Aatrox");

  const isDead = p.isDead || false;
  const respawnTime = p.respawnTimer || 0;

  return (
    <div
      className={`relative aspect-2/3 rounded overflow-hidden group border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl
      ${
        color === "blue"
          ? "border-blue-500/30 bg-blue-950/20"
          : "border-rose-500/30 bg-rose-950/20"
      } ${isDead ? "grayscale opacity-70" : ""}`}
    >
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={getChampionImageUrl(championName, version, "loading")}
          alt={championName}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/Aatrox.png`;
          }}
        />
        <div
          className={`absolute inset-0 bg-linear-to-t ${
            color === "blue" ? "from-blue-900/90" : "from-rose-900/90"
          } via-transparent to-black/50`}
        />
      </div>

      {/* Dead Overlay */}
      {isDead && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
          <div className="text-center">
            <div className="text-red-500 text-lg font-black">💀</div>
            {respawnTime > 0 && (
              <div className="text-white text-[10px] font-mono">
                {Math.ceil(respawnTime)}s
              </div>
            )}
          </div>
        </div>
      )}

      {/* Level Badge */}
      {p.level && (
        <div
          className={`absolute top-1 left-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black z-20 ${
            color === "blue" ? "bg-blue-600" : "bg-rose-600"
          } text-white border border-white/30`}
        >
          {p.level}
        </div>
      )}

      {/* Top Header: KDA & Name */}
      <div className="absolute top-0 left-0 right-0 p-1.5 flex flex-col items-center text-center pt-6">
        <h3 className="text-white font-black text-[9px] leading-tight drop-shadow-md truncate w-full">
          {p.riotId || p.summonerName}
        </h3>
        {p.kills !== undefined && (
          <div className="mt-0.5 px-1.5 py-px rounded-full bg-black/60 backdrop-blur border border-white/10 text-[8px] font-mono font-bold text-white shadow-sm">
            <span className="text-emerald-400">{p.kills}</span>/
            <span className="text-gray-300">{p.deaths}</span>/
            <span className="text-blue-400">{p.assists}</span>
          </div>
        )}
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-0 left-0 right-0 p-1 flex flex-col gap-0.5">
        {/* Stats Row: CS, Ward, Gold */}
        <div className="flex justify-between items-center text-[7px] bg-black/50 rounded px-1 py-0.5">
          <div className="flex gap-1.5">
            {p.creepScore !== undefined && (
              <span className="text-yellow-400" title="CS">
                ⚔{p.creepScore}
              </span>
            )}
            {p.wardScore !== undefined && (
              <span className="text-pink-400" title="Ward Score">
                👁{p.wardScore.toFixed(0)}
              </span>
            )}
          </div>
          {p.currentGold !== undefined && (
            <span className="text-amber-400 font-bold" title="Oro">
              💰{p.currentGold}
            </span>
          )}
        </div>

        {/* Spells */}
        <div className="flex justify-between items-end">
          <div className="flex gap-0.5">
            {[p.spell1Id, p.spell2Id].map(
              (sid, i) =>
                sid && (
                  <img
                    key={i}
                    src={getSummonerSpellImageUrl(sid, version)}
                    className="w-3 h-3 rounded-sm shadow-sm border border-white/20"
                    alt="Spell"
                  />
                ),
            )}
          </div>
          <div className="text-[7px] font-black uppercase tracking-widest text-white/70 leading-none">
            {p.position?.substring(0, 3) || ""}
          </div>
        </div>

        {/* Items Grid */}
        {p.items && (
          <div className="grid grid-cols-7 gap-px mt-0.5">
            {[...p.items, ...Array(7 - (p.items?.length || 0)).fill(0)]
              .slice(0, 7)
              .map((id, idx) => (
                <div
                  key={idx}
                  className="aspect-square rounded-sm bg-black/40 border border-white/10 overflow-hidden"
                >
                  {id > 0 && (
                    <img
                      src={getItemUrl(id)}
                      className="w-full h-full"
                      alt="Item"
                    />
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Event Feed Component
function EventFeed({ events }: { events: GameEvent[] }) {
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [events]);

  const getEventIcon = (eventName: string, dragonType?: string): string => {
    switch (eventName) {
      case "ChampionKill":
        return "⚔️";
      case "TurretKilled":
        return "🏰";
      case "DragonKill":
        switch (dragonType) {
          case "Fire":
            return "🔥";
          case "Water":
            return "💧";
          case "Earth":
            return "🌍";
          case "Air":
            return "💨";
          case "Elder":
            return "👑";
          default:
            return "🐉";
        }
      case "BaronKill":
        return "👾";
      case "HeraldKill":
        return "🦑";
      case "InhibKilled":
        return "💎";
      case "Ace":
        return "💀";
      case "Multikill":
        return "🔥";
      case "FirstBlood":
        return "🩸";
      default:
        return "📢";
    }
  };

  const formatEvent = (event: GameEvent): string => {
    switch (event.EventName) {
      case "ChampionKill":
        return `${event.KillerName} eliminó a ${event.VictimName}`;
      case "TurretKilled":
        return `Torre destruida`;
      case "DragonKill":
        return `${event.KillerName} mató al Dragón ${event.DragonType || ""}`;
      case "BaronKill":
        return `${event.KillerName} mató al Barón${
          event.Stolen === "True" ? " (ROBADO!)" : ""
        }`;
      case "HeraldKill":
        return `${event.KillerName} mató al Heraldo`;
      case "InhibKilled":
        return `Inhibidor destruido`;
      case "Ace":
        return `¡ACE! ${event.AcingTeam}`;
      case "FirstBlood":
        return `¡Primera Sangre! ${event.Recipient}`;
      default:
        return event.EventName;
    }
  };

  // Filtrar solo eventos importantes
  const importantEvents = events
    .filter((e) =>
      [
        "ChampionKill",
        "TurretKilled",
        "DragonKill",
        "BaronKill",
        "HeraldKill",
        "InhibKilled",
        "Ace",
        "FirstBlood",
        "Multikill",
      ].includes(e.EventName),
    )
    .slice(-10); // Últimos 10 eventos

  return (
    <div className="bg-black/40 rounded-lg border border-white/10 p-2">
      <h3 className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-2">
        Eventos en Vivo
      </h3>
      <div
        ref={feedRef}
        className="h-24 overflow-y-auto custom-scrollbar space-y-1"
      >
        {importantEvents.length === 0 ? (
          <div className="text-gray-500 text-[10px] text-center py-4">
            Esperando eventos...
          </div>
        ) : (
          importantEvents.map((event) => (
            <div
              key={event.EventID}
              className="flex items-center gap-2 text-[10px] bg-white/5 rounded px-2 py-1 animate-fade-in"
            >
              <span className="text-sm">
                {getEventIcon(event.EventName, event.DragonType)}
              </span>
              <span className="text-gray-400 font-mono">
                {formatTime(event.EventTime)}
              </span>
              <span className="text-white flex-1 truncate">
                {formatEvent(event)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Gold Graph Component
function GoldGraph({ goldHistory }: { goldHistory: GoldDataPoint[] }) {
  if (goldHistory.length < 2) {
    return (
      <div className="bg-black/40 rounded-lg border border-white/10 p-2 h-32 flex items-center justify-center">
        <span className="text-gray-500 text-[10px]">
          Recopilando datos de oro...
        </span>
      </div>
    );
  }

  const maxGold = Math.max(
    ...goldHistory.map((d) => Math.max(d.blueGold, d.redGold)),
  );
  const minGold = Math.min(
    ...goldHistory.map((d) => Math.min(d.blueGold, d.redGold)),
  );
  const range = maxGold - minGold || 1;

  const bluePoints = goldHistory
    .map((d, i) => {
      const x = (i / (goldHistory.length - 1)) * 100;
      const y = 100 - ((d.blueGold - minGold) / range) * 100;
      return `${x},${y}`;
    })
    .join(" ");

  const redPoints = goldHistory
    .map((d, i) => {
      const x = (i / (goldHistory.length - 1)) * 100;
      const y = 100 - ((d.redGold - minGold) / range) * 100;
      return `${x},${y}`;
    })
    .join(" ");

  const lastBlue = goldHistory[goldHistory.length - 1]?.blueGold || 0;
  const lastRed = goldHistory[goldHistory.length - 1]?.redGold || 0;
  const goldDiff = lastBlue - lastRed;

  return (
    <div className="bg-black/40 rounded-lg border border-white/10 p-2">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-[9px] font-black uppercase tracking-widest text-gray-400">
          Oro del Equipo
        </h3>
        <div
          className={`text-[10px] font-bold ${
            goldDiff > 0
              ? "text-blue-400"
              : goldDiff < 0
                ? "text-rose-400"
                : "text-gray-400"
          }`}
        >
          {goldDiff > 0 ? "+" : ""}
          {(goldDiff / 1000).toFixed(1)}K
        </div>
      </div>
      <div className="relative h-20">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <polyline
            points={bluePoints}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={redPoints}
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="absolute bottom-0 left-0 text-[8px] text-blue-400 font-mono">
          {(lastBlue / 1000).toFixed(1)}K
        </div>
        <div className="absolute bottom-0 right-0 text-[8px] text-rose-400 font-mono">
          {(lastRed / 1000).toFixed(1)}K
        </div>
      </div>
    </div>
  );
}

// ============ MAIN COMPONENT ============
export function LiveMatch({ players, gameStats, events = [] }: LiveMatchProps) {
  const [version, setVersion] = useState("15.1.1");
  const [goldHistory, setGoldHistory] = useState<GoldDataPoint[]>([]);

  useEffect(() => {
    async function fetchVersion() {
      try {
        const res = await fetch(
          "https://ddragon.leagueoflegends.com/api/versions.json",
        );
        const versions = await res.json();
        if (versions && versions[0]) setVersion(versions[0]);
      } catch (e) {
        console.error(e);
      }
    }
    fetchVersion();
  }, []);

  // Calcular oro total por equipo y agregar al historial
  useEffect(() => {
    const teamBlue = players.filter((p) => p.teamId === 100);
    const teamRed = players.filter((p) => p.teamId === 200);

    // Sumar el oro de cada jugador (si está disponible)
    const blueGold = teamBlue.reduce((sum, p) => sum + (p.currentGold || 0), 0);
    const redGold = teamRed.reduce((sum, p) => sum + (p.currentGold || 0), 0);

    if (blueGold > 0 || redGold > 0) {
      const gameTime = gameStats?.gameTime || 0;
      setGoldHistory((prev) => {
        // Evitar duplicados muy cercanos en tiempo
        if (
          prev.length > 0 &&
          Math.abs(prev[prev.length - 1].time - gameTime) < 5
        ) {
          return prev;
        }
        const newHistory = [...prev, { time: gameTime, blueGold, redGold }];
        // Mantener solo los últimos 60 puntos (aprox 5 mins de data)
        return newHistory.slice(-60);
      });
    }
  }, [players, gameStats?.gameTime]);

  const ROLE_ORDER: Record<string, number> = {
    TOP: 1,
    JUNGLE: 2,
    MIDDLE: 3,
    BOTTOM: 4,
    UTILITY: 5,
    SUPPORT: 5,
  };

  const sortPlayers = (list: LivePlayer[]) =>
    [...list].sort(
      (a, b) =>
        (ROLE_ORDER[a.position || ""] || 99) -
        (ROLE_ORDER[b.position || ""] || 99),
    );

  let teamOrder = players.filter((p) => p.teamId === 100);
  let teamChaos = players.filter((p) => p.teamId === 200);

  if (players.length > 0 && teamOrder.length === 0 && teamChaos.length === 0) {
    const half = Math.ceil(players.length / 2);
    teamOrder = players.slice(0, half);
    teamChaos = players.slice(half);
  }

  teamOrder = sortPlayers(teamOrder);
  teamChaos = sortPlayers(teamChaos);

  // Calculate team stats
  const blueKills = teamOrder.reduce((sum, p) => sum + (p.kills || 0), 0);
  const redKills = teamChaos.reduce((sum, p) => sum + (p.kills || 0), 0);

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar p-3 animate-fade-in bg-[#050505]">
      {/* Header with Game Info */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <div>
            <h2 className="text-[9px] font-black uppercase tracking-[0.4em] text-red-500">
              EN VIVO
            </h2>
            <h1 className="text-sm font-black text-white tracking-tight uppercase">
              {gameStats?.gameMode === "CLASSIC"
                ? "Grieta del Invocador"
                : gameStats?.gameMode || "Partida"}
            </h1>
          </div>
        </div>

        {/* Game Time & Score */}
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="flex items-center gap-2">
              <span className="text-blue-400 font-black text-lg">
                {blueKills}
              </span>
              <span className="text-gray-500 text-xs">vs</span>
              <span className="text-rose-400 font-black text-lg">
                {redKills}
              </span>
            </div>
          </div>
          {gameStats?.gameTime && (
            <div className="bg-white/5 rounded-lg px-3 py-1 border border-white/10">
              <span className="text-white font-mono text-sm font-bold">
                {formatTime(gameStats.gameTime)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6 max-w-5xl mx-auto">
        {/* Teams Stacked */}
        <div className="grid grid-cols-1 gap-6">
          {/* Team Blue */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-linear-to-r from-transparent to-blue-500/50" />
              <div className="text-[10px] font-black uppercase text-blue-400 tracking-wider">
                Azul
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {teamOrder.map((p, i) => (
                <LivePlayerCard key={i} p={p} version={version} color="blue" />
              ))}
              {teamOrder.length < 5 &&
                Array(5 - teamOrder.length)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="aspect-2/3 rounded border border-blue-500/10 bg-blue-900/5 flex items-center justify-center"
                    >
                      <span className="text-blue-500/30 font-black text-lg">
                        ?
                      </span>
                    </div>
                  ))}
            </div>
          </div>

          {/* Team Red */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-linear-to-r from-transparent to-rose-500/50" />
              <div className="text-[10px] font-black uppercase text-rose-400 tracking-wider">
                Rojo
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {teamChaos.map((p, i) => (
                <LivePlayerCard key={i} p={p} version={version} color="red" />
              ))}
              {teamChaos.length < 5 &&
                Array(5 - teamChaos.length)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="aspect-2/3 rounded border border-rose-500/10 bg-rose-900/5 flex items-center justify-center"
                    >
                      <span className="text-rose-500/30 font-black text-lg">
                        ?
                      </span>
                    </div>
                  ))}
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 gap-4">
          <EventFeed events={events} />
          <GoldGraph goldHistory={goldHistory} />
        </div>
      </div>
    </div>
  );
}
