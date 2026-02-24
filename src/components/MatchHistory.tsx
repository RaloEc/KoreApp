import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://qeeaptyhcqfaqdecsuqc.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZWFwdHloY3FmYXFkZWNzdXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMTQxNzgsImV4cCI6MjA3MDY5MDE3OH0.j4SBjerO0y0RHVj2iR5LXS1r7MCqfc-jnvRmKzMtDPU";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============ MAPEOS ============
const SUMMONER_SPELL_MAP: Record<number, string> = {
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

const QUEUE_NAMES: Record<number, string> = {
  400: "Normales",
  420: "SoloQ",
  430: "Normales",
  440: "Flex",
  450: "ARAM",
  900: "URF",
};

// ============ FUNCIONES ÚTILES ============
function getTierValue(tier: string = ""): number {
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
  return tiers.indexOf(tier.toUpperCase());
}

function getChampionImageUrl(championName: string, version: string): string {
  // Manejar casos especiales conocidos
  const fixes: Record<string, string> = {
    fiddlesticks: "Fiddlesticks",
    "cho'gath": "Chogath",
    "kai'sa": "Kaisa",
    "kha'zix": "Khazix",
    "vel'koz": "Velkoz",
    "bel'veth": "Belveth",
    "k'sante": "KSante",
    "rek'sai": "RekSai",
    "kog'maw": "KogMaw",
    masteryi: "MasterYi",
    twistedfate: "TwistedFate",
    xinzhao: "XinZhao",
    missfortune: "MissFortune",
    drmundo: "DrMundo",
    aurelionsol: "AurelionSol",
    tahmkench: "TahmKench",
    leblanc: "Leblanc",
    chogath: "Chogath",
    kaisa: "Kaisa",
    khazix: "Khazix",
    velkoz: "Velkoz",
    monkeyking: "MonkeyKing",
    wukong: "MonkeyKing",
    renataglasc: "Renata",
    renata: "Renata",
    nunu: "Nunu",
    nunuwillump: "Nunu",
    "nunu&willump": "Nunu",
  };

  const lower = championName.toLowerCase();
  const normalized = lower.replace(/['\s&.]/g, "");

  if (fixes[lower])
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${fixes[lower]}.png`;
  if (fixes[normalized])
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${fixes[normalized]}.png`;

  // Capitalización por defecto para DDragon (Primera letra mayúscula)
  const defaultFixed = championName.replace(/['\s]/g, "");
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${defaultFixed}.png`;
}

function getItemImageUrl(itemId: number, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

function getSummonerSpellImageUrl(spellId: number, version: string): string {
  const spellName = SUMMONER_SPELL_MAP[spellId] || "SummonerFlash";
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${spellName}.png`;
}

function getRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Hace poco";
  if (diffMins < 60) return `Hace ${diffMins}m`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return new Date(timestamp).toLocaleDateString("es-ES");
}

function getQueueName(queueId: number): string {
  return QUEUE_NAMES[queueId] || "Partida";
}

// ============ INTERFACES ============
interface MatchHistoryProps {
  initialPuuid: string;
  gameName?: string;
  tagLine?: string;
  onMatchClick?: (matchId: string, playerPuuid: string) => void;
}

interface Participant {
  puuid: string;
  summonerName: string;
  championName: string;
  teamId: number;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  win: boolean;
}

interface MatchRecord {
  match_id: string;
  champion_name: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  vision_score: number;
  total_cs: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1_id: number;
  summoner2_id: number;
  ranking_position: number | null;
  lane: string;
  game_creation: number;
  game_duration: number;
  queue_id: number;
  participants: Participant[];
  playerPuuid: string;
  lp_change: number | null;
  tier: string | null;
  division: string | null;
  promo_type: "PROMOTION" | "DEMOTION" | null;
}

// ============ COMPONENTE LISTA DE JUGADORES ============
function TeamPlayerList({
  players,
  currentPuuid,
  version,
}: {
  players: Participant[];
  currentPuuid: string;
  version: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 w-[75px] shrink-0">
      {players.map((player, idx) => {
        const isCurrentPlayer = player.puuid === currentPuuid;

        return (
          <div
            key={`${player.puuid}-${idx}`}
            className={`flex items-center gap-1 px-1 py-0.5 rounded transition-colors ${
              isCurrentPlayer
                ? "bg-blue-500/30 font-semibold"
                : "hover:bg-white/5"
            }`}
          >
            <div className="w-3.5 h-3.5 rounded-sm overflow-hidden shrink-0 border border-slate-700">
              <img
                src={getChampionImageUrl(player.championName, version)}
                alt={player.championName}
                className="w-full h-full object-cover"
              />
            </div>
            <span
              className={`text-[9px] truncate w-[55px] block ${
                isCurrentPlayer ? "text-blue-400" : "text-slate-400"
              }`}
            >
              {player.summonerName || "Unknown"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ============ COMPONENTE RESUMEN DE JUGADOR (Duelo) ============
function PlayerSummary({
  championName,
  kills,
  deaths,
  assists,
  cs,
  spell1Id,
  spell2Id,
  version,
  isReverse = false,
  label,
}: {
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  spell1Id: number;
  spell2Id: number;
  version: string;
  isReverse?: boolean;
  label?: string;
}) {
  const kdaRatio = ((kills + assists) / Math.max(1, deaths)).toFixed(2);

  const avatar = (
    <div className="flex flex-col items-center gap-1 shrink-0">
      <div className="w-14 h-14 rounded-lg overflow-hidden border-2 border-slate-600">
        <img
          src={getChampionImageUrl(championName, version)}
          alt={championName}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="flex gap-0.5">
        <img
          src={getSummonerSpellImageUrl(spell1Id, version)}
          alt=""
          className="w-5 h-5 rounded border border-slate-700"
        />
        <img
          src={getSummonerSpellImageUrl(spell2Id, version)}
          alt=""
          className="w-5 h-5 rounded border border-slate-700"
        />
      </div>
    </div>
  );

  const stats = (
    <div
      className={`flex flex-col ${
        isReverse ? "items-end text-right" : "items-start text-left"
      }`}
    >
      {label && (
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-0.5">
          {label}
        </span>
      )}
      <span className="text-sm font-bold text-white">
        {kills}
        <span className="text-slate-500">/</span>
        <span className="text-red-400">{deaths}</span>
        <span className="text-slate-500">/</span>
        {assists}
      </span>
      <span className="text-xs text-slate-500">{kdaRatio} KDA</span>
      <span className="text-sm font-semibold text-cyan-400">{cs} CS</span>
    </div>
  );

  return (
    <div
      className={`flex items-center gap-3 ${
        isReverse ? "flex-row-reverse" : ""
      }`}
    >
      {avatar}
      {stats}
    </div>
  );
}

// ============ COMPONENTE MATCH CARD (REDISEÑADO) ============
function MatchCard({
  match,
  version,
  onClick,
}: {
  match: MatchRecord;
  version: string;
  onClick?: () => void;
}) {
  const items = [
    match.item0,
    match.item1,
    match.item2,
    match.item3,
    match.item4,
    match.item5,
  ];
  const trinket = match.item6;

  // Detectar remake (partida menor a 5 minutos)
  const isRemake = match.game_duration < 300;
  const isVictory = match.win && !isRemake;

  // Encontrar al jugador y su rival de línea
  const player = match.participants.find((p) => p.puuid === match.playerPuuid);
  const playerTeamId = player?.teamId || 100;
  const enemyTeam = match.participants.filter((p) => p.teamId !== playerTeamId);

  // Intentar encontrar rival de la misma línea
  const playerIndex = match.participants.findIndex(
    (p) => p.puuid === match.playerPuuid,
  );
  const rivalIndex = playerIndex < 5 ? playerIndex + 5 : playerIndex - 5;
  const rival = match.participants[rivalIndex] || enemyTeam[0];

  // Equipos
  const blueTeam = match.participants.filter((p) => p.teamId === 100);
  const redTeam = match.participants.filter((p) => p.teamId === 200);

  // Lógica de estilos y textos
  let stateClasses = "";
  let resultText = "";
  let resultColor = "";

  if (match.promo_type === "PROMOTION") {
    stateClasses =
      "border-l-amber-500 bg-gradient-to-r from-amber-500/10 to-transparent hover:from-amber-500/20";
    resultText = "Ascenso";
    resultColor = "text-amber-400";
  } else if (match.promo_type === "DEMOTION") {
    stateClasses =
      "border-l-red-800 bg-gradient-to-r from-red-900/10 to-transparent hover:from-red-900/20";
    resultText = "Descenso";
    resultColor = "text-red-500";
  } else if (isRemake) {
    stateClasses = "border-l-slate-500 bg-slate-500/5 hover:bg-slate-500/10";
    resultText = "Remake";
    resultColor = "text-slate-400";
  } else if (isVictory) {
    stateClasses = "border-l-green-500 bg-green-500/5 hover:bg-green-500/10";
    resultText = "Victoria";
    resultColor = "text-green-400";
  } else {
    stateClasses = "border-l-red-500 bg-red-500/5 hover:bg-red-500/10";
    resultText = "Derrota";
    resultColor = "text-red-400";
  }

  return (
    <div
      onClick={onClick}
      className={`flex flex-nowrap items-center gap-2 sm:gap-4 p-2 sm:p-3 rounded-lg border-l-4 transition-all hover:shadow-lg hover:border-l-8 cursor-pointer overflow-hidden ${stateClasses}`}
    >
      {/* COLUMNA 1: Metadatos (65px) */}
      <div className="w-[65px] shrink-0 flex flex-col gap-0.5">
        <span
          className={`text-[9px] uppercase tracking-wide font-black truncate ${resultColor}`}
        >
          {resultText}
        </span>
        <span className="text-[10px] font-bold text-slate-300 truncate">
          {getQueueName(match.queue_id)}
        </span>
        <span className="text-[9px] font-medium text-slate-500">
          {getRelativeTime(match.game_creation)}
        </span>

        {/* LP Change Badge */}
        {match.lp_change !== null && match.lp_change !== undefined && (
          <div className="mt-1">
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                match.lp_change >= 0
                  ? "bg-green-500/10 border-green-500/20 text-green-400"
                  : "bg-red-500/10 border-red-500/20 text-red-400"
              }`}
            >
              {match.lp_change > 0 ? "+" : ""}
              {match.lp_change} LP
            </span>
          </div>
        )}

        {/* Tier/Division Display */}
        {match.tier && (
          <span className="text-[8px] font-bold text-slate-400 mt-0.5">
            {match.tier} {match.division}
          </span>
        )}
      </div>

      {/* COLUMNA 2: Duelo Principal */}
      <div className="flex items-center gap-3 shrink-0 border-r border-slate-700/30 pr-2 sm:pr-4">
        {/* Siempre mostramos "Tú" */}
        <PlayerSummary
          championName={match.champion_name}
          kills={match.kills}
          deaths={match.deaths}
          assists={match.assists}
          cs={match.total_cs}
          spell1Id={match.summoner1_id}
          spell2Id={match.summoner2_id}
          version={version}
          label="Tú"
        />

        {/* Rival: Oculto en pantallas menores a 700px */}
        {rival && (
          <div className="hidden min-[700px]:flex items-center gap-3">
            <span className="text-xs font-bold text-slate-600 px-1">VS</span>
            <PlayerSummary
              championName={rival.championName}
              kills={rival.kills}
              deaths={rival.deaths}
              assists={rival.assists}
              cs={rival.totalMinionsKilled + rival.neutralMinionsKilled}
              spell1Id={0}
              spell2Id={0}
              version={version}
              isReverse
              label="Rival"
            />
          </div>
        )}
      </div>

      {/* COLUMNA 3: Items */}
      <div className="flex items-center gap-1.5 shrink-0 px-2">
        <div className="grid grid-cols-3 grid-rows-2 gap-0.5">
          {items.map((itemId, idx) => (
            <div
              key={idx}
              className={`w-5 h-5 sm:w-6 sm:h-6 rounded-sm ${
                itemId > 0
                  ? "border border-slate-600 bg-slate-800"
                  : "bg-white/5"
              }`}
            >
              {itemId > 0 && (
                <img
                  src={getItemImageUrl(itemId, version)}
                  alt=""
                  className="w-full h-full rounded-sm"
                />
              )}
            </div>
          ))}
        </div>
        <div
          className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full shrink-0 ${
            trinket > 0
              ? "border border-amber-500/40 bg-slate-800"
              : "bg-white/5"
          }`}
        >
          {trinket > 0 && (
            <img
              src={getItemImageUrl(trinket, version)}
              alt=""
              className="w-full h-full rounded-full"
            />
          )}
        </div>
      </div>

      {/* COLUMNA 4: Visión (Oculto en Sidebar < 500px) */}
      <div className="hidden min-[500px]:flex items-center gap-1 shrink-0 text-slate-400 w-[35px]">
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
          <path
            fillRule="evenodd"
            d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
            clipRule="evenodd"
          />
        </svg>
        <span className="text-xs font-bold">{match.vision_score}</span>
      </div>

      {/* COLUMNA 5: Participantes (Oculto < 950px) */}
      <div className="hidden min-[950px]:flex gap-2 ml-auto shrink-0 border-l border-slate-700/30 pl-4">
        <TeamPlayerList
          players={blueTeam}
          currentPuuid={match.playerPuuid}
          version={version}
        />
        <TeamPlayerList
          players={redTeam}
          currentPuuid={match.playerPuuid}
          version={version}
        />
      </div>
    </div>
  );
}

// ============ COMPONENTE PRINCIPAL ============
export function MatchHistory({
  initialPuuid,
  gameName,
  tagLine,
  onMatchClick,
}: MatchHistoryProps) {
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [ddragonVersion, setDdragonVersion] = useState("15.1.1");
  const [resolvedPuuid, setResolvedPuuid] = useState<string>(initialPuuid);

  useEffect(() => {
    // Obtener la última versión de DDragon
    async function fetchVersion() {
      try {
        const response = await fetch(
          "https://ddragon.leagueoflegends.com/api/versions.json",
        );
        const versions = await response.json();
        if (versions && versions[0]) {
          setDdragonVersion(versions[0]);
        }
      } catch (error) {
        console.error("Error fetching DDragon version:", error);
      }
    }
    fetchVersion();
  }, []);

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true);
      let targetPuuid = initialPuuid;

      if (gameName && tagLine) {
        const { data: playerData } = await supabase
          .from("match_participants")
          .select("puuid")
          .eq("summoner_name", gameName)
          .limit(1)
          .maybeSingle();

        if (playerData?.puuid) {
          targetPuuid = playerData.puuid;
        }
      }

      setResolvedPuuid(targetPuuid);

      const { data, error } = await supabase
        .from("match_participants")
        .select(
          `
          match_id,
          champion_name,
          win,
          kills,
          deaths,
          assists,
          vision_score,
          total_minions_killed,
          neutral_minions_killed,
          item0, item1, item2, item3, item4, item5, item6,
          summoner1_id, summoner2_id,
          ranking_position,
          lane,
          tier,
          division,
          lp_change,
          matches!inner (
            game_creation,
            game_duration,
            queue_id,
            full_json
          )
        `,
        )
        .eq("puuid", targetPuuid)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) {
        console.error("Error fetching history:", error);
      } else if (data) {
        const formattedMatches: MatchRecord[] = data.map(
          (m: any, index: number) => {
            let participants: Participant[] = [];
            try {
              const fullData = m.matches?.full_json;
              if (fullData?.info?.participants) {
                participants = fullData.info.participants.map((p: any) => ({
                  puuid: p.puuid,
                  summonerName: p.riotIdGameName || p.summonerName || "Jugador",
                  championName: p.championName,
                  teamId: p.teamId,
                  kills: p.kills,
                  deaths: p.deaths,
                  assists: p.assists,
                  totalMinionsKilled: p.totalMinionsKilled || 0,
                  neutralMinionsKilled: p.neutralMinionsKilled || 0,
                  win: p.win,
                }));
              }
            } catch (e) {
              console.error("Error parsing participants", e);
            }

            // Calcular Promo/Demotion comparando con la partida ANTERIOR en el historial (index + 1)
            let promoType: "PROMOTION" | "DEMOTION" | null = null;
            const prevMatch = data[index + 1]; // La partida más vieja

            if (m.tier && prevMatch && prevMatch.tier) {
              const currentVal = getTierValue(m.tier);
              const prevVal = getTierValue(prevMatch.tier);

              if (currentVal > prevVal) {
                promoType = "PROMOTION";
              } else if (currentVal < prevVal && currentVal > -1) {
                // Ignorar unranked
                promoType = "DEMOTION";
              }
            }

            return {
              match_id: m.match_id,
              champion_name: m.champion_name,
              win: m.win,
              kills: m.kills,
              deaths: m.deaths,
              assists: m.assists,
              vision_score: m.vision_score || 0,
              total_cs:
                (m.total_minions_killed || 0) + (m.neutral_minions_killed || 0),
              item0: m.item0 || 0,
              item1: m.item1 || 0,
              item2: m.item2 || 0,
              item3: m.item3 || 0,
              item4: m.item4 || 0,
              item5: m.item5 || 0,
              item6: m.item6 || 0,
              summoner1_id: m.summoner1_id || 4,
              summoner2_id: m.summoner2_id || 14,
              ranking_position: m.ranking_position,
              lane: m.lane || "",
              game_creation: m.matches.game_creation,
              game_duration: m.matches.game_duration || 0,
              queue_id: m.matches.queue_id || 420,
              participants,
              playerPuuid: targetPuuid,
              lp_change: m.lp_change,
              tier: m.tier,
              division: m.division,
              promo_type: promoType,
            };
          },
        );
        setMatches(formattedMatches);
      }
      setLoading(false);
    }

    if (initialPuuid) {
      fetchHistory();
    }
  }, [initialPuuid, gameName, tagLine]);

  if (loading) {
    return (
      <div className="w-full h-32 flex items-center justify-center opacity-30">
        <div className="w-6 h-6 border-2 border-white/20 border-t-white/80 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="w-full py-8 text-center text-[10px] uppercase font-bold text-gray-600 tracking-widest">
        No se encontraron partidas recientes
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      {matches.map((match) => (
        <MatchCard
          key={match.match_id}
          match={match}
          version={ddragonVersion}
          onClick={() => onMatchClick?.(match.match_id, resolvedPuuid)}
        />
      ))}
    </div>
  );
}
