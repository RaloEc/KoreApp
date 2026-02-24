import { useEffect, useState, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { supabase } from "./lib/supabase";
import { PlayerCard } from "./components/PlayerCard";
import { TitleBar } from "./components/TitleBar";
import { MatchHistory } from "./components/MatchHistory";
import { MatchDetail } from "./components/MatchDetail";
import {
  LiveMatch,
  LivePlayer,
  GameStats,
  GameEvent,
} from "./components/LiveMatch";
import {
  ChampSelect,
  ChampSelectAction,
  ChampSelectPlayer,
  ChampSelectTimer,
} from "./components/ChampSelect";
import { Lobby, LobbyMember } from "./components/Lobby";
import { Matchmaking } from "./components/Matchmaking";
import { Overlay } from "./components/Overlay";
import { SettingsWindow } from "./components/overlay/SettingsWindow";
import { DevTools } from "./components/DevTools";
import "./App.css";

interface SummonerData {
  puuid: string;
  displayName: string;
  gameName?: string;
  tagLine?: string;
  summonerLevel: number;
  profileIconId: number;
}

interface RankedQueue {
  queueType: string;
  tier: string;
  division: string;
  leaguePoints: number;
  wins: number;
  losses: number;
}

interface RankedData {
  queues: RankedQueue[];
}

function App() {
  // Detect overlay window
  const [isOverlay, setIsOverlay] = useState(false);
  const [isSettings, setIsSettings] = useState(false);

  // TODOS los hooks deben estar ANTES de cualquier return condicional
  const [status, setStatus] = useState("Esperando datos...");
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [summoner, setSummoner] = useState<SummonerData | null>(null);
  const [ranked, setRanked] = useState<RankedData | null>(null);
  const [phase, setPhase] = useState<string>("Buscando...");
  const [livePlayers, setLivePlayers] = useState<LivePlayer[]>([]);
  const [gameStats, setGameStats] = useState<GameStats | undefined>(undefined);
  const [gameEvents, setGameEvents] = useState<GameEvent[]>([]);

  // ChampSelect state
  const [champSelectActions, setChampSelectActions] = useState<
    ChampSelectAction[][]
  >([]);
  const [champSelectMyTeam, setChampSelectMyTeam] = useState<
    ChampSelectPlayer[]
  >([]);
  const [champSelectTheirTeam, setChampSelectTheirTeam] = useState<
    ChampSelectPlayer[]
  >([]);
  const [champSelectTimer, setChampSelectTimer] = useState<ChampSelectTimer>({
    adjustedTimeLeftInPhase: 0,
    totalTimeInPhase: 0,
    phase: "PLANNING",
    isInfinite: false,
  });
  const [localPlayerCellId, setLocalPlayerCellId] = useState<number>(0);

  // Lobby state
  const [lobbyMembers, setLobbyMembers] = useState<LobbyMember[]>([]);
  const [lobbyQueueId, setLobbyQueueId] = useState<number>(420);
  const [isLocalPlayerReady, setIsLocalPlayerReady] = useState<boolean>(false);

  // Matchmaking state
  const [matchmakingQueueId, setMatchmakingQueueId] = useState<number>(420);
  const [matchmakingEstimatedTime, setMatchmakingEstimatedTime] = useState<
    number | undefined
  >(undefined);
  const [matchmakingTimeInQueue, setMatchmakingTimeInQueue] =
    useState<number>(0);

  // Estado de navegación
  const [currentView, setCurrentView] = useState<"main" | "match-detail">(
    "main",
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedPlayerPuuid, setSelectedPlayerPuuid] = useState<string | null>(
    null,
  );
  const [isManualOverride, setIsManualOverride] = useState(false);
  const isManualOverrideRef = useRef(false);

  // Wrapper para actualizar estado y referencia simultáneamente
  const handleSetManualOverride = (value: boolean) => {
    isManualOverrideRef.current = value;
    setIsManualOverride(value);
  };

  // Referencias para Broadcast System
  const activeChannelRef = useRef<any>(null);
  const lastDbSaveRef = useRef<number>(0);

  const handleMatchClick = (matchId: string, playerPuuid: string) => {
    setSelectedMatchId(matchId);
    setSelectedPlayerPuuid(playerPuuid);
    setCurrentView("match-detail");
  };

  const handleBackToMain = () => {
    setCurrentView("main");
    setSelectedMatchId(null);
    setSelectedPlayerPuuid(null);
  };

  useEffect(() => {
    try {
      const windowLabel = getCurrentWindow().label;
      if (windowLabel === "overlay") {
        setIsOverlay(true);
        document.documentElement.classList.add("overlay-mode");
        document.body.classList.add("overlay-mode");
        document.getElementById("root")?.classList.add("overlay-mode");
      } else if (windowLabel === "settings") {
        setIsSettings(true);
      }
    } catch (error) {
      // Non-Tauri environment
    }
  }, []);

  useEffect(() => {
    const unlisteners: (() => void)[] = [];

    async function setupListener() {
      const u1 = await listen<any>("game-update", async (event) => {
        const payload = event.payload;
        let processedPlayers = null;
        if (payload.summoner) setSummoner(payload.summoner);
        if (payload.ranked) setRanked(payload.ranked);
        // Solo actualizamos fase y datos de juego si NO estamos en modo manual
        // Usamos Ref para evadir stale closures dentro del listener
        if (!isManualOverrideRef.current) {
          if (payload.phase) {
            setPhase(payload.phase);
          }

          // Capturar datos de partida en vivo
          if (payload.gameData) {
            // Caso 1: Estructura directa con participants (ej: MatchV5 o custom)
            if (Array.isArray(payload.gameData.participants)) {
              setLivePlayers(payload.gameData.participants);
            }
            // Caso 2: Estructura LCU Gameflow Session
            else if (payload.gameData.gameData) {
              console.log("✅ Usando gameData.gameData (LCU Session)");
              const gd = payload.gameData.gameData;
              console.log("👉 TeamOne:", gd.teamOne);
              console.log("👉 TeamTwo:", gd.teamTwo);
              // Inyectar teamId explícitamente porque la respuesta de gameflow no siempre lo trae dentro del objeto
              const p1 = Array.isArray(gd.teamOne)
                ? gd.teamOne.map((p: any) => {
                    const mapped = Object.assign({}, p, { teamId: 100 });
                    return mapped;
                  })
                : [];
              const p2 = Array.isArray(gd.teamTwo)
                ? gd.teamTwo.map((p: any) => {
                    const mapped = Object.assign({}, p, { teamId: 200 });
                    return mapped;
                  })
                : [];

              if (p1.length > 0) console.log("🔥 Mapped P1 First:", p1[0]);

              // FUSIONAR CON DATOS EN VIVO (Live Client Data - Puerto 2999)
              // Estrategia: Usar Nombre de Invocador O Nombre de Campeón para unir datos
              processedPlayers = [...p1, ...p2];

              // Log para debug
              if (payload.liveData) {
                console.log(
                  "🔌 Live Data received:",
                  payload.liveData.allPlayers?.length,
                );
              }

              if (
                payload.liveData &&
                Array.isArray(payload.liveData.allPlayers)
              ) {
                const liveStatsMap = new Map();

                // Indexar live players
                payload.liveData.allPlayers.forEach((lp: any) => {
                  // Key 1: Nombre de Invocador (Normalizado)
                  if (lp.summonerName)
                    liveStatsMap.set(
                      lp.summonerName.toLowerCase().replace(/\s/g, ""),
                      lp,
                    );
                  if (lp.riotId)
                    liveStatsMap.set(
                      lp.riotId.toLowerCase().replace(/\s/g, ""),
                      lp,
                    );

                  // Key 2: Nombre de Campeón (Saneado) - "Aatrox", "Annie", etc.
                  if (lp.championName)
                    liveStatsMap.set(lp.championName.toLowerCase(), lp);
                });

                // Mapeo manual de IDs a Nombres (Tomado de ChampSelect para garantizar disponibilidad)
                const CHAMPION_ID_TO_NAME: Record<number, string> = {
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

                processedPlayers = processedPlayers.map((p) => {
                  // Generar keys de búsqueda para este jugador de sesión
                  const searchKeys = [];
                  if (p.summonerName)
                    searchKeys.push(
                      p.summonerName.toLowerCase().replace(/\s/g, ""),
                    );
                  if (p.gameName)
                    searchKeys.push(
                      p.gameName.toLowerCase().replace(/\s/g, ""),
                    );

                  // CRUCIAL: Agregar Nombre de Campeón al search key usando el mapa
                  if (p.championId && CHAMPION_ID_TO_NAME[p.championId]) {
                    searchKeys.push(
                      CHAMPION_ID_TO_NAME[p.championId].toLowerCase(),
                    );
                  }

                  // BUSQUEDA
                  let liveP = null;
                  for (const key of searchKeys) {
                    liveP = liveStatsMap.get(key);
                    if (liveP) break;
                  }

                  if (!liveP && searchKeys.length > 0) {
                    console.warn(
                      `❌ No stats match for (Summ: ${p.summonerName}, ChamID: ${p.championId}). Keys tried:`,
                      searchKeys,
                    );
                    // Optional: Log available keys to see mismatch
                    // console.log("Available keys:", Array.from(liveStatsMap.keys()));
                  }

                  if (!liveP && searchKeys.length > 0) {
                    console.warn(
                      `❌ No match found for player (ID: ${p.summonerId}, ChamID: ${p.championId}). Keys tried:`,
                      searchKeys,
                    );
                  }

                  if (liveP) {
                    // Calcular oro gastado sumando el precio de los items
                    const estimatedGold =
                      liveP.items?.reduce(
                        (sum: number, item: any) =>
                          sum + (item.price || 0) * (item.count || 1),
                        0,
                      ) || 0;

                    return {
                      ...p,
                      // Rellenar datos faltantes si la sesión no los tenía
                      summonerName:
                        p.summonerName && p.summonerName !== ""
                          ? p.summonerName
                          : liveP.riotId || liveP.summonerName,
                      riotId:
                        p.riotId && p.riotId !== "" ? p.riotId : liveP.riotId,
                      championName:
                        CHAMPION_ID_TO_NAME[p.championId] || liveP.championName,
                      // Stats básicos
                      kills: liveP.scores?.kills ?? 0,
                      deaths: liveP.scores?.deaths ?? 0,
                      assists: liveP.scores?.assists ?? 0,
                      creepScore: liveP.scores?.creepScore ?? 0,
                      wardScore: liveP.scores?.wardScore ?? 0,
                      items: liveP.items?.map((i: any) => i.itemID) || [],
                      position: liveP.position || p.position,
                      // Stats adicionales
                      level: liveP.level || 1,
                      isDead: liveP.isDead || false,
                      respawnTimer: liveP.respawnTimer || 0,
                      // Oro estimado basado en items comprados
                      currentGold: estimatedGold,
                    };
                  }
                  return p;
                });
              }

              setLivePlayers(processedPlayers);

              // Capturar gameStats y eventos del liveData
              if (payload.liveData) {
                // Game Stats (modo, tiempo, mapa)
                if (payload.liveData.gameData) {
                  setGameStats({
                    gameMode: payload.liveData.gameData.gameMode || "CLASSIC",
                    gameTime: payload.liveData.gameData.gameTime || 0,
                    mapName: payload.liveData.gameData.mapName || "Map11",
                    mapNumber: payload.liveData.gameData.mapNumber || 11,
                    mapTerrain:
                      payload.liveData.gameData.mapTerrain || "Default",
                  });
                }

                // Eventos de la partida
                if (payload.liveData.events?.Events) {
                  setGameEvents(payload.liveData.events.Events);
                }
              }
            } else {
              console.warn(
                "⚠️ gameData existe pero no tiene participants ni gameData.gameData. Keys:",
                Object.keys(payload.gameData),
              );
            }
          } else if (payload.participants) {
            processedPlayers = payload.participants;
            setLivePlayers(processedPlayers);
          }

          // FALLBACK: Si no hay processedPlayers pero sí hay liveData.allPlayers, usarlos directamente
          if (
            (!processedPlayers || processedPlayers.length === 0) &&
            payload.liveData?.allPlayers &&
            Array.isArray(payload.liveData.allPlayers) &&
            payload.liveData.allPlayers.length > 0
          ) {
            console.log(
              "🔄 Usando liveData.allPlayers directamente como fallback",
            );
            processedPlayers = payload.liveData.allPlayers.map((lp: any) => {
              // Calcular oro estimado
              const estimatedGold =
                lp.items?.reduce(
                  (sum: number, item: any) =>
                    sum + (item.price || 0) * (item.count || 1),
                  0,
                ) || 0;

              // Determinar teamId basado en team string
              let teamId = 100;
              if (lp.team === "CHAOS" || lp.team === "200") teamId = 200;

              return {
                summonerName: lp.summonerName || lp.riotId,
                riotId: lp.riotId,
                championName: lp.championName,
                teamId: teamId,
                kills: lp.scores?.kills ?? 0,
                deaths: lp.scores?.deaths ?? 0,
                assists: lp.scores?.assists ?? 0,
                creepScore: lp.scores?.creepScore ?? 0,
                wardScore: lp.scores?.wardScore ?? 0,
                items: lp.items?.map((i: any) => i.itemID) || [],
                position: lp.position || "NONE",
                level: lp.level || 1,
                isDead: lp.isDead || false,
                respawnTimer: lp.respawnTimer || 0,
                currentGold: estimatedGold,
              };
            });
            setLivePlayers(processedPlayers);

            // También capturar gameStats y eventos
            if (payload.liveData.gameData) {
              setGameStats({
                gameMode: payload.liveData.gameData.gameMode || "CLASSIC",
                gameTime: payload.liveData.gameData.gameTime || 0,
                mapName: payload.liveData.gameData.mapName || "Map11",
                mapNumber: payload.liveData.gameData.mapNumber || 11,
                mapTerrain: payload.liveData.gameData.mapTerrain || "Default",
              });
            }
            if (payload.liveData.events?.Events) {
              setGameEvents(payload.liveData.events.Events);
            }
          }

          // Capturar datos de ChampSelect
          if (payload.champSelect) {
            console.log("✅ champSelect encontrado:", payload.champSelect);
            const cs = payload.champSelect;
            if (cs.actions) setChampSelectActions(cs.actions);

            if (cs.myTeam) {
              // Enriquecer nombres usando Lobby Members si están disponibles
              let enrichedTeam = cs.myTeam;
              if (lobbyMembers && lobbyMembers.length > 0) {
                enrichedTeam = cs.myTeam.map((p: any) => {
                  if (!p.summonerName || p.summonerName === "") {
                    const foundMember = lobbyMembers.find(
                      (LM: any) => LM.summonerId === p.summonerId,
                    );
                    if (foundMember) {
                      return {
                        ...p,
                        summonerName:
                          foundMember.summonerName || foundMember.gameName,
                      };
                    }
                  }
                  return p;
                });
              }
              setChampSelectMyTeam(enrichedTeam);
            }

            if (cs.theirTeam) setChampSelectTheirTeam(cs.theirTeam);
            if (cs.timer) setChampSelectTimer(cs.timer);
            if (cs.localPlayerCellId !== undefined)
              setLocalPlayerCellId(cs.localPlayerCellId);
          }

          // Capturar datos de Lobby
          if (payload.lobby) {
            const lobby = payload.lobby;
            if (lobby.members) {
              const mapped = lobby.members.map((m: any) => {
                // Si es el jugador local (match por summonerId o puuid), enriquecemos con data de sesion
                const isMe =
                  payload.summoner &&
                  (m.summonerId === payload.summoner.summonerId ||
                    m.puuid === payload.summoner.puuid);

                if (isMe) {
                  return {
                    ...m,
                    summonerName:
                      payload.summoner.gameName ||
                      payload.summoner.displayName ||
                      m.summonerName,
                    gameName: payload.summoner.gameName,
                    tagLine: payload.summoner.tagLine,
                    profileIconId:
                      payload.summoner.profileIconId || m.summonerIconId,
                  };
                }

                // Para otros, usamos lo que haya
                return {
                  ...m,
                  summonerName:
                    m.summonerName || m.summonerInternalName || "Invocador",
                  profileIconId: m.summonerIconId, // Lobby usa summonerIconId a veces
                };
              });
              setLobbyMembers(mapped);
            }
            if (lobby.queueId) setLobbyQueueId(lobby.queueId);
            if (lobby.isLocalPlayerReady !== undefined)
              setIsLocalPlayerReady(lobby.isLocalPlayerReady);
          }

          // Capturar datos de Matchmaking
          if (payload.matchmaking) {
            const mm = payload.matchmaking;
            if (mm.queueId) setMatchmakingQueueId(mm.queueId);
            if (mm.estimatedQueueTime !== undefined)
              setMatchmakingEstimatedTime(mm.estimatedQueueTime);
            if (mm.timeInQueue !== undefined)
              setMatchmakingTimeInQueue(mm.timeInQueue);
          }
        }

        setLastUpdate(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        );
        if (status !== "Sincronización activa")
          setStatus("Sincronización activa");

        try {
          const sessionId = payload.summoner?.puuid
            ? `live-${payload.summoner.puuid}`
            : "dev-user-session";

          // ===========================================================================
          // OPTIMIZACIÓN DE PAYLOAD (DIET PLAN)
          // Solo enviamos a Supabase lo estrictamente necesario para la web.
          // ===========================================================================

          const cleanPlayers = (processedPlayers || []).map((p: any) => ({
            // A. Identidad
            teamId: p.teamId || 100,
            summonerName: p.summonerName || p.riotId || "Desconocido",
            riotId: p.riotId,
            championId: p.championId || 0,
            championName: p.championName || "Unknown",
            position: p.position || "",
            // Solo IDs de hechizos (no objetos completos)
            spell1Id: p.spell1Id,
            spell2Id: p.spell2Id,
            // Runas mínimas (Keystone + SubStyle)
            perks: p.perks
              ? {
                  perkIds:
                    Array.isArray(p.perks.perkIds) && p.perks.perkIds.length > 0
                      ? [p.perks.perkIds[0]]
                      : [],
                  perkSubStyle: p.perks.perkSubStyle,
                }
              : undefined,

            // B. Estado Vivo
            level: p.level || 1,
            currentGold: Math.floor(p.currentGold || 0), // Redondear para ahorrar bytes
            kills: p.kills || 0,
            deaths: p.deaths || 0,
            assists: p.assists || 0,
            creepScore: p.creepScore || 0,
            wardScore: p.wardScore || 0,
            respawnTimer: p.respawnTimer || 0,
            isDead: p.isDead || false,
            // Items: Array limpio de números
            items: Array.isArray(p.items)
              ? p.items.filter((id: any) => typeof id === "number")
              : [],
          }));

          const minifiedPayload = {
            phase: payload.phase,
            // Datos Globales Mínimos
            gameData: {
              gameMode:
                gameStats?.gameMode || payload.gameData?.gameMode || "CLASSIC",
              gameTime: gameStats?.gameTime || 0,
              mapNumber: gameStats?.mapNumber || 11,
            },
            // Metadata del usuario dueño de la sesión
            summoner: payload.summoner
              ? {
                  gameName: payload.summoner.gameName,
                  tagLine: payload.summoner.tagLine,
                  puuid: payload.summoner.puuid,
                }
              : undefined,
            // Lista limpia de jugadores
            livePlayers: cleanPlayers,
          };

          // ===========================================================================
          // ESTRATEGIA HÍBRIDA: BROADCAST (Rápido) + DB (Lento)
          // ===========================================================================

          if (sessionId) {
            // 1. BROADCAST: Enviar por websocket en tiempo real (cada 1s)
            // Esto reemplaza a la DB como mecanismo principal de transporte
            const channelName = `live-status-${payload.summoner?.puuid || "dev"}`;

            // Reutilizar o crear canal si cambia el ID
            if (
              !activeChannelRef.current ||
              activeChannelRef.current.topic !== `realtime:${channelName}`
            ) {
              if (activeChannelRef.current)
                activeChannelRef.current.unsubscribe();

              activeChannelRef.current = supabase.channel(channelName, {
                config: {
                  broadcast: { self: true }, // self: true para debug local
                },
              });
              activeChannelRef.current.subscribe((status: string) => {
                if (status === "SUBSCRIBED") {
                  console.log(`📡 Canal de transmisión activo: ${channelName}`);
                }
              });
            }

            // Enviar el evento 'game-update' por el canal
            if (activeChannelRef.current) {
              await activeChannelRef.current.send({
                type: "broadcast",
                event: "game-update",
                payload: minifiedPayload,
              });
            }

            // 2. BASE DE DATOS: Guardar solo cada 30 segundos (Persistencia / Fallback)
            const now = Date.now();
            if (now - lastDbSaveRef.current > 30000) {
              lastDbSaveRef.current = now;

              const dbPayload = {
                id: sessionId,
                updated_at: new Date().toISOString(),
                data: minifiedPayload,
              };

              await supabase.from("live_game_states").upsert(dbPayload);
              console.log("💾 Estado guardado en DB (Snapshot de 30s)");
            }
          }
        } catch (err) {
          console.error("Error Supabase Sync:", err);
        }
      });
      unlisteners.push(u1);
    }

    setupListener();

    // Cleanup de canales al cerrar la app o cambiar estado
    return () => {
      unlisteners.forEach((u) => u());
      if (activeChannelRef.current) activeChannelRef.current.unsubscribe();
    };
  }, [status]);

  // Early return para overlay window (después de todos los hooks)
  if (isOverlay) {
    return <Overlay />;
  }

  if (isSettings) {
    return <SettingsWindow />;
  }

  // Detectar si estamos en modo Overlay
  if (window.location.pathname === "/overlay") {
    return <Overlay />;
  }
  if (window.location.pathname === "/settings") {
    return <SettingsWindow />;
  }

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden font-sans">
      <TitleBar />

      {currentView === "match-detail" &&
      selectedMatchId &&
      selectedPlayerPuuid ? (
        <main className="flex-1 mt-12 overflow-hidden">
          <MatchDetail
            matchId={selectedMatchId}
            playerPuuid={selectedPlayerPuuid}
            onBack={handleBackToMain}
          />
        </main>
      ) : (
        <main className="flex-1 mt-12 p-8 flex flex-col items-center justify-start overflow-y-auto amoled-gradient">
          {summoner ? (
            <div className="w-full max-w-4xl space-y-6 animate-fade-in h-full flex flex-col">
              <div className="flex items-center justify-between px-2 shrink-0">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      phase !== "Buscando..."
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-gray-700"
                    }`}
                  ></div>
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                    Sesión en Vivo — {phase}
                  </h3>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-bold text-gray-600">
                  <span>
                    SYNC:{" "}
                    {status === "Sincronización activa" ? "ACTIVO" : "INACTIVO"}
                  </span>
                </div>
              </div>

              {phase === "InProgress" ||
              phase.toLowerCase() === "inprogress" ? (
                <div className="flex-1 overflow-hidden min-h-0">
                  <LiveMatch
                    players={livePlayers}
                    gameStats={gameStats}
                    events={gameEvents}
                  />
                </div>
              ) : phase === "CHAMPSELECT" ||
                phase.toLowerCase() === "champselect" ||
                phase === "ChampSelect" ? (
                <div className="flex-1 overflow-hidden min-h-0">
                  {phase === "ChampSelect" && (
                    <ChampSelect
                      actions={champSelectActions}
                      myTeam={champSelectMyTeam}
                      theirTeam={champSelectTheirTeam}
                      timer={champSelectTimer}
                      localPlayerCellId={localPlayerCellId}
                      localPlayerPuuid={summoner?.puuid}
                    />
                  )}{" "}
                </div>
              ) : phase === "MATCHMAKING" ||
                phase.toLowerCase() === "matchmaking" ? (
                <div className="flex-1 overflow-hidden min-h-0">
                  <Matchmaking
                    queueId={matchmakingQueueId}
                    estimatedQueueTime={matchmakingEstimatedTime}
                    timeInQueue={matchmakingTimeInQueue}
                    members={lobbyMembers}
                  />
                </div>
              ) : phase === "PreEndOfGame" || phase === "WaitingForStats" ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6 animate-fade-in">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-indigo-500/30 border-t-indigo-500 animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_20px_rgba(99,102,241,0.5)]"></div>
                    </div>
                  </div>
                  <div className="text-center space-y-2">
                    <h2 className="text-2xl font-black text-white uppercase tracking-widest">
                      Partida Finalizada
                    </h2>
                    <p className="text-indigo-300 font-medium animate-pulse">
                      Sincronizando estadísticas...
                    </p>
                  </div>
                </div>
              ) : phase === "EndOfGame" ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-8 animate-fade-in">
                  <div className="text-center space-y-4">
                    <h2 className="text-4xl font-black text-white uppercase tracking-[0.2em] drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                      GG WP
                    </h2>
                    <p className="text-gray-400 max-w-md mx-auto">
                      La partida ha terminado. Revisa el historial para ver los
                      detalles completos y tu rendimiento.
                    </p>
                  </div>
                  <div className="flex flex-col items-center gap-6 w-full max-w-md pt-8">
                    <button
                      onClick={() => setPhase("")} // Esto forzará el render del default view donde está el historial
                      className="px-8 py-3 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-all text-sm font-bold uppercase tracking-widest text-white hover:scale-105 active:scale-95"
                    >
                      Ver Historial de Partidas
                    </button>
                  </div>
                </div>
              ) : phase === "ReadyCheck" ||
                phase.toLowerCase() === "readycheck" ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-8 animate-in zoom-in-95 duration-300">
                  {/* Ready Check Visuals */}
                  <div className="relative">
                    {/* Ring animation */}
                    <div className="absolute inset-0 -m-8 rounded-full border-4 border-amber-500/30 animate-ping"></div>
                    <div className="relative w-40 h-40 flex items-center justify-center">
                      {/* Background Circle */}
                      <div className="absolute inset-0 rounded-full border-4 border-gray-800 bg-gray-900/80 backdrop-blur-md"></div>
                      {/* Progress Circle (Simulated) */}
                      <svg className="absolute inset-0 w-full h-full -rotate-90">
                        <circle
                          cx="80"
                          cy="80"
                          r="76"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          className="text-amber-500 animate-[dash_10s_linear_forwards]"
                          strokeDasharray="477"
                          strokeDashoffset="0"
                        />
                      </svg>
                      {/* Icon */}
                      <div className="relative z-10 flex flex-col items-center gap-2">
                        <svg
                          className="w-12 h-12 text-amber-500 animate-bounce"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div className="text-center space-y-4">
                    <h2 className="text-4xl font-black text-white uppercase tracking-tighter drop-shadow-lg">
                      ¡Partida Encontrada!
                    </h2>
                    <p className="text-amber-400 font-bold uppercase tracking-widest animate-pulse">
                      Acepta en el cliente
                    </p>
                  </div>

                  {/* Fake Actions */}
                  <div className="flex gap-6 w-full max-w-sm opacity-80 pointer-events-none grayscale">
                    <div className="flex-1 py-3 bg-emerald-600/20 border border-emerald-500/50 rounded-xl text-center text-emerald-400 font-bold uppercase tracking-wider">
                      Aceptar
                    </div>
                    <div className="flex-1 py-3 bg-red-600/20 border border-red-500/50 rounded-xl text-center text-red-400 font-bold uppercase tracking-wider">
                      Rechazar
                    </div>
                  </div>

                  <style>{`
                    @keyframes dash {
                      to { stroke-dashoffset: 477; }
                    }
                  `}</style>
                </div>
              ) : phase === "LOBBY" || phase.toLowerCase() === "lobby" ? (
                <div className="flex-1 overflow-hidden min-h-0">
                  <Lobby
                    members={lobbyMembers}
                    queueId={lobbyQueueId}
                    isLocalPlayerReady={isLocalPlayerReady}
                  />
                </div>
              ) : (
                <>
                  <PlayerCard
                    displayName={summoner.gameName || summoner.displayName}
                    tagLine={summoner.tagLine}
                    summonerLevel={summoner.summonerLevel}
                    profileIconId={summoner.profileIconId}
                    phase={phase}
                    ranked={ranked}
                  />

                  <div className="w-full space-y-4">
                    <div className="flex items-center gap-3 px-2">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                        Últimas Partidas Sincronizadas
                      </h3>
                      <div className="flex-1 h-[1px] bg-white/[0.03]"></div>
                    </div>
                    <MatchHistory
                      initialPuuid={summoner.puuid}
                      gameName={summoner.gameName || summoner.displayName}
                      tagLine={summoner.tagLine || "LAS"}
                      onMatchClick={handleMatchClick}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-8 opacity-20 grayscale pointer-events-none w-full">
                    <div className="h-28 bg-[#050505] border border-white/[0.03] rounded-2xl flex flex-col items-center justify-center gap-2">
                      <div className="w-8 h-8 rounded bg-white/5"></div>
                      <span className="text-[10px] uppercase font-bold tracking-widest">
                        Runas
                      </span>
                    </div>
                    <div className="h-28 bg-[#050505] border border-white/[0.03] rounded-2xl flex flex-col items-center justify-center gap-2">
                      <div className="w-8 h-8 rounded bg-white/5"></div>
                      <span className="text-[10px] uppercase font-bold tracking-widest">
                        Counters
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center opacity-30 scale-90">
              <div className="w-12 h-12 rounded-full border-2 border-dashed border-white/20 animate-spin mb-6"></div>
              <p className="text-[10px] font-black tracking-[0.3em] uppercase text-gray-400">
                Esperando League of Legends
              </p>
            </div>
          )}
        </main>
      )}

      <footer className="h-10 bg-[#050505] border-t border-white/[0.02] flex items-center justify-between px-6 text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em]">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/50"></div>
          <span>KoreApp v0.1</span>
        </div>
        <div className="flex items-center gap-6">
          <span>Última Sync: {lastUpdate || "---"}</span>
          <div className="flex items-center gap-2">
            <div className="w-1 h-3 bg-emerald-500/20 rounded-full overflow-hidden">
              <div className="w-full h-full bg-emerald-500 animate-pulse"></div>
            </div>
            <span>Servidor Conectado</span>
          </div>
        </div>
      </footer>

      <DevTools
        setPhase={setPhase}
        setLivePlayers={setLivePlayers}
        setChampSelectActions={setChampSelectActions}
        setChampSelectMyTeam={setChampSelectMyTeam}
        setChampSelectTheirTeam={setChampSelectTheirTeam}
        setChampSelectTimer={setChampSelectTimer}
        setLobbyMembers={setLobbyMembers}
        setMatchmakingQueueId={setMatchmakingQueueId}
        setMatchmakingEstimatedTime={setMatchmakingEstimatedTime}
        setIsManualOverride={handleSetManualOverride}
        isManualOverride={isManualOverride}
      />
    </div>
  );
}

export default App;
