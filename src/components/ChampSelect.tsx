import { useEffect, useState } from "react";

// ============ HELPERS ============
function getChampionImageUrl(
  championId: number,
  version: string,
  type: "icon" | "loading" = "icon",
  skinId?: number,
): string {
  // Mapeo básico expandido (idealmente esto vendría de un contexto o static data)
  const championMap: Record<number, string> = {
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
    62: "Wukong",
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

  const championName = championMap[championId] || "Aatrox";

  if (type === "loading") {
    let skinIndex = 0;
    if (skinId && skinId > 0) {
      skinIndex = skinId % 1000;
    }
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${championName}_${skinIndex}.jpg`;
  }
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${championName}.png`;
}

const ROLE_ORDER: Record<string, number> = {
  TOP: 1,
  JUNGLE: 2,
  MIDDLE: 3,
  BOTTOM: 4,
  UTILITY: 5,
  SUPPORT: 5,
};

// ============ INTERFACES ============
export interface ChampSelectAction {
  actorCellId: number;
  championId: number;
  completed: boolean;
  type: "pick" | "ban";
}

export interface ChampSelectPlayer {
  cellId: number;
  championId: number;
  championPickIntent: number;
  summonerId: string;
  team: number; // 1 (Blue) or 2 (Red)
  assignedPosition?: string;
  spell1Id?: number;
  spell2Id?: number;
  summonerName?: string;
  selectedSkinId?: number;
}

export interface ChampSelectTimer {
  adjustedTimeLeftInPhase: number;
  totalTimeInPhase: number;
  phase: string;
  isInfinite: boolean;
}

interface ChampSelectProps {
  actions: ChampSelectAction[][];
  myTeam: ChampSelectPlayer[];
  theirTeam: ChampSelectPlayer[];
  timer: ChampSelectTimer;
  localPlayerCellId: number;
  localPlayerPuuid?: string;
}

function PlayerCard({
  player,
  isLocalPlayer,
  version,
  color,
}: {
  player: ChampSelectPlayer;
  isLocalPlayer: boolean;
  version: string;
  color: "blue" | "red";
}) {
  const championId =
    player.championId > 0 ? player.championId : player.championPickIntent;
  const isIntent = player.championId === 0 && player.championPickIntent > 0;

  const handleImageError = async (
    e: React.SyntheticEvent<HTMLImageElement, Event>,
  ) => {
    const target = e.target as HTMLImageElement;
    const currentSrc = target.src;

    // Evitar bucle infinito si ya intentamos arreglarlo y falló, o si ya estamos en la base
    if (target.dataset.fallbackApplied === "true") return;

    // 1. Marcar que estamos intentando el fix
    target.dataset.fallbackApplied = "true";

    try {
      // Si tenemos un skinId seleccionado (y no es 0), podría ser un chroma
      if (player.selectedSkinId && player.selectedSkinId > 0) {
        // Intentar buscar la skin padre en CommunityDragon
        // Usamos el ID del campeón numérico
        const response = await fetch(
          `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champions/${championId}.json`,
        );

        if (response.ok) {
          const data = await response.json();
          let parentSkinId = 0;

          // Buscar si el selectedSkinId es un chroma de alguna skin
          if (data.skins && Array.isArray(data.skins)) {
            for (const skin of data.skins) {
              // Caso directo (raro que falle la imagen si es skin ppal, pero posible)
              if (skin.id === player.selectedSkinId) {
                parentSkinId = skin.id;
                break;
              }
              // Caso Chroma
              if (skin.chromas && Array.isArray(skin.chromas)) {
                const isChroma = skin.chromas.some(
                  (c: any) => c.id === player.selectedSkinId,
                );
                if (isChroma) {
                  parentSkinId = skin.id;
                  break;
                }
              }
            }
          }

          if (parentSkinId > 0) {
            // Generar URL con el skin padre
            const newUrl = getChampionImageUrl(
              championId,
              version,
              "loading",
              parentSkinId,
            );
            if (newUrl !== currentSrc) {
              target.src = newUrl;
              return; // Éxito (esperamos que cargue)
            }
          }
        }
      }
    } catch (err) {
      console.warn("Failed to resolve chroma parent skin", err);
    }

    // 2. Si todo falla (o falló el fetch), volver a la skin base (0)
    const baseSkinUrl = getChampionImageUrl(championId, version, "loading", 0);
    if (currentSrc !== baseSkinUrl) {
      target.src = baseSkinUrl;
    }
  };

  return (
    <div
      className={`relative h-56 rounded-lg overflow-hidden border transition-all duration-300 group
      ${
        isLocalPlayer
          ? "scale-105 shadow-xl z-10"
          : "scale-100 hover:scale-105 z-0"
      }
      ${
        color === "blue"
          ? isLocalPlayer
            ? "border-emerald-400 ring-2 ring-emerald-500/50"
            : "border-blue-500/30"
          : "border-rose-500/30"
      }
    `}
    >
      {/* Background Splash */}
      <div className="absolute inset-0 bg-gray-900">
        {championId > 0 ? (
          <img
            src={getChampionImageUrl(
              championId,
              version,
              "loading",
              player.selectedSkinId,
            )}
            onError={handleImageError}
            alt=""
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${
              isIntent ? "opacity-50 grayscale" : "opacity-80"
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-white/5">
            <div className="w-8 h-8 rounded-full border-2 border-white/10 animate-pulse"></div>
          </div>
        )}
        <div
          className={`absolute inset-0 bg-gradient-to-t ${
            color === "blue" ? "from-blue-900/95" : "from-rose-900/95"
          } via-transparent to-black/30`}
        ></div>
      </div>

      {/* Content */}
      <div className="absolute inset-0 p-2 flex flex-col justify-between">
        {/* Header: Position & Status */}
        <div className="flex justify-between items-start">
          <div className="bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest text-white/80">
            {player.assignedPosition || "FILL"}
          </div>
          {isLocalPlayer && (
            <div className="bg-emerald-500 text-white px-1.5 py-0.5 rounded text-[9px] font-bold shadow-lg">
              TÚ
            </div>
          )}
        </div>

        {/* Footer: Summoner Name & Status */}
        <div className="space-y-0.5">
          <h3 className="text-white text-xs font-bold text-shadow-sm truncate">
            {player.summonerName || `Invocador ${player.cellId}`}
          </h3>

          {/* Status Text (Picking/Banned etc) */}
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider">
            {isIntent ? (
              <span className="text-gray-300 flex items-center gap-1">
                <div className="w-1 h-1 rounded-full bg-gray-400 animate-pulse"></div>
                ...
              </span>
            ) : player.championId > 0 ? (
              <span
                className={color === "blue" ? "text-blue-300" : "text-rose-300"}
              >
                Listo
              </span>
            ) : (
              <span className="text-gray-500">...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useSkinCoordination } from "../hooks/useSkinCoordination";

export function ChampSelect({
  actions,
  myTeam,
  theirTeam,
  timer,
  localPlayerCellId,
  localPlayerPuuid,
}: ChampSelectProps) {
  const [version, setVersion] = useState("15.1.1");
  const teamSkins = myTeam
    .filter((p) => p.cellId !== localPlayerCellId)
    .map((p) => p.selectedSkinId);

  const { suggestions } = useSkinCoordination(teamSkins, localPlayerPuuid);

  // Determinar si el jugador local tiene un campeón marcado o seleccionado
  const localPlayer = myTeam.find((p) => p.cellId === localPlayerCellId);
  const currentChampId =
    localPlayer &&
    (localPlayer.championId > 0
      ? localPlayer.championId
      : localPlayer.championPickIntent);

  // Filtrar sugerencias para el campeón actual
  const currentChampSuggestion = suggestions.find(
    (s) => s.champion_id === currentChampId,
  );

  useEffect(() => {
    async function fetchVersion() {
      try {
        const res = await fetch(
          "https://ddragon.leagueoflegends.com/api/versions.json",
        );
        const versions = await res.json();
        if (versions && versions[0]) setVersion(versions[0]);
      } catch (e) {
        console.error("Failed to fetch ddragon version", e);
      }
    }
    fetchVersion();
  }, []);

  const allActions = actions.flat();
  const timeLeft = Math.max(
    0,
    Math.floor(timer.adjustedTimeLeftInPhase / 1000),
  );

  // Sorting Logic
  const sortTeam = (team: ChampSelectPlayer[]) => {
    return [...team].sort((a, b) => {
      const posA = (a.assignedPosition || "FILL").toUpperCase(); // Asegurar mayúsculas
      const posB = (b.assignedPosition || "FILL").toUpperCase();
      const pA = ROLE_ORDER[posA] || 99;
      const pB = ROLE_ORDER[posB] || 99;
      return pA - pB;
    });
  };

  const sortedMyTeam = sortTeam(myTeam);
  const sortedTheirTeam = sortTeam(theirTeam);

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar p-3 space-y-4 animate-fade-in flex flex-col relative">
      {/* Sugerencia Inteligente de Skin */}
      {currentChampSuggestion && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[100] animate-bounce-in">
          <div className="bg-linear-to-r from-blue-600 to-indigo-600 px-4 py-2 rounded-full shadow-[0_0_20px_rgba(37,99,235,0.4)] border border-white/20 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20 bg-black/20">
              <img
                src={getChampionImageUrl(
                  currentChampSuggestion.champion_id,
                  version,
                  "loading",
                  currentChampSuggestion.skin_id,
                )}
                className="w-full h-full object-cover"
                alt=""
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-blue-100 font-bold uppercase tracking-wider leading-none">
                Sugerencia: ¡Combina con tu equipo!
              </span>
              <span className="text-xs text-white font-black">
                Usa {currentChampSuggestion.name} (
                {currentChampSuggestion.sub_theme})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar: Timer & Bans Centered Layout */}
      <div className="flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between px-4 bg-black/20 rounded-lg py-2 relative">
          {/* Left: Blue Bans */}
          <div className="flex gap-1.5 flex-1 justify-start">
            {(() => {
              const blueTeamCellIds =
                myTeam[0]?.team === 1
                  ? myTeam.map((p) => p.cellId)
                  : theirTeam.map((p) => p.cellId);
              const blueBans = allActions.filter(
                (a) =>
                  a.type === "ban" && blueTeamCellIds.includes(a.actorCellId),
              );
              return Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="w-8 h-8 md:w-10 md:h-10 rounded border border-blue-500/30 bg-blue-900/20 overflow-hidden"
                >
                  {blueBans[i]?.championId ? (
                    <img
                      src={getChampionImageUrl(blueBans[i].championId, version)}
                      className="w-full h-full grayscale"
                    />
                  ) : null}
                </div>
              ));
            })()}
          </div>

          {/* Center: Timer & Phase Info */}
          <div className="flex flex-col items-center justify-center mx-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500 mb-0.5">
              {timer.phase === "PLANNING" ? "Planificación" : "Selección"}
            </h2>
            <div className="text-3xl font-black text-white tabular-nums drop-shadow-[0_0_10px_rgba(245,158,11,0.5)] leading-none">
              {timeLeft}s
            </div>
            <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">
              Baneos
            </div>
          </div>

          {/* Right: Red Bans */}
          <div className="flex gap-1.5 flex-1 justify-end">
            {(() => {
              const redTeamCellIds =
                myTeam[0]?.team === 2
                  ? myTeam.map((p) => p.cellId)
                  : theirTeam.map((p) => p.cellId);
              const redBans = allActions.filter(
                (a) =>
                  a.type === "ban" && redTeamCellIds.includes(a.actorCellId),
              );
              return Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="w-8 h-8 md:w-10 md:h-10 rounded border border-rose-500/30 bg-rose-900/20 overflow-hidden"
                >
                  {redBans[i]?.championId ? (
                    <img
                      src={getChampionImageUrl(redBans[i].championId, version)}
                      className="w-full h-full grayscale"
                    />
                  ) : null}
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Main Grid: Teams Side by Side */}
      <div className="flex-1 flex flex-col gap-8">
        {/* My Team (Blue/Friendly) */}
        <div>
          <div className="flex items-center gap-2 mb-1.5 px-1">
            <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
            <h3 className="text-sm font-black text-white tracking-wide uppercase opacity-80">
              Aliados
            </h3>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {sortedMyTeam.map((p) => (
              <PlayerCard
                key={p.cellId}
                player={p}
                isLocalPlayer={p.cellId === localPlayerCellId}
                version={version}
                color="blue"
              />
            ))}
          </div>
        </div>

        {/* Their Team (Red/Enemy) */}
        <div>
          <div className="flex items-center justify-end gap-2 mb-1.5 px-1">
            <h3 className="text-sm font-black text-white tracking-wide uppercase opacity-80">
              Enemigos
            </h3>
            <div className="w-1 h-4 bg-rose-500 rounded-full"></div>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {sortedTheirTeam.map((p) => (
              <PlayerCard
                key={p.cellId}
                player={p}
                isLocalPlayer={false}
                version={version}
                color="red"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
