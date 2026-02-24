import { useState, useEffect } from "react";
import { MatchAnalysis } from "./MatchAnalysis";
import { usePlayerNotes, PlayerNote } from "../hooks/usePlayerNotes";
import { supabase } from "../lib/supabase";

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

const LANE_ORDER: Record<string, number> = {
  TOP: 0,
  JUNGLE: 1,
  MIDDLE: 2,
  MID: 2,
  BOTTOM: 3,
  BOT: 3,
  UTILITY: 4,
  SUPPORT: 4,
};

// ============ FUNCIONES ============
function getChampionImageUrl(championName: string, version: string): string {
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

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

// ============ INTERFACES ============
interface MatchDetailProps {
  matchId: string;
  playerPuuid: string;
  onBack: () => void;
}

interface Participant {
  puuid: string;
  summonerName: string;
  championName: string;
  championLevel: number;
  teamId: number;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  totalDamageDealtToChampions: number;
  goldEarned: number;
  visionScore: number;
  win: boolean;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1Id: number;
  summoner2Id: number;
  individualPosition: string;
  rankingPosition?: number;
  participantId: number;
}

interface MatchData {
  match_id: string;
  game_creation: number;
  game_duration: number;
  game_mode: string;
  queue_id: number;
  participants: Participant[];
  timeline?: any;
}

// ============ COMPONENTE SCOREBOARD ROW ============
function ScoreboardRow({
  p,
  isCurrentPlayer,
  maxDamage,
  version,
  note,
}: {
  p: Participant;
  isCurrentPlayer: boolean;
  maxDamage: number;
  version: string;
  note?: PlayerNote;
}) {
  const cs = p.totalMinionsKilled + p.neutralMinionsKilled;
  const kda = ((p.kills + p.assists) / Math.max(1, p.deaths)).toFixed(2);
  const damagePercent = (p.totalDamageDealtToChampions / maxDamage) * 100;

  const hasNote = note?.note && note.note.trim().length > 0;
  const hasTags = note?.tags && note.tags.length > 0;

  return (
    <div
      className={`relative flex items-center gap-3 p-3 border-b border-white/5 last:border-0 group/row ${
        isCurrentPlayer
          ? "bg-emerald-500/10"
          : hasNote || hasTags
            ? "bg-amber-900/10"
            : ""
      }`}
    >
      {/* Note Indicator - absolute Top Left corner */}
      {(hasNote || hasTags) && (
        <div className="absolute top-0 right-0 w-3 h-3 z-10">
          <div className="absolute top-0 right-0 border-t-12 border-r-12 border-t-transparent border-r-amber-500/50"></div>
          <span className="absolute top-px right-px text-[6px] font-bold text-black transform rotate-45">
            !
          </span>
        </div>
      )}

      {/* Campeón + Nivel */}
      <div className="relative shrink-0">
        // ... (keep champion image logic)
        <div className="w-12 h-12 rounded-lg overflow-hidden border-2 border-white/10">
          <img
            src={getChampionImageUrl(p.championName, version)}
            alt={p.championName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute -bottom-1 -right-1 bg-black text-white text-[8px] font-bold px-1 rounded">
          {p.championLevel}
        </div>
      </div>

      {/* Spells */}
      <div className="flex flex-col gap-0.5 shrink-0">
        // ... (keep spells logic)
        <img
          src={getSummonerSpellImageUrl(p.summoner1Id, version)}
          alt=""
          className="w-5 h-5 rounded"
        />
        <img
          src={getSummonerSpellImageUrl(p.summoner2Id, version)}
          alt=""
          className="w-5 h-5 rounded"
        />
      </div>

      {/* Nombre + Badge + NOTE */}
      <div className="flex flex-col min-w-[100px] shrink-0">
        <div className="flex items-center gap-1">
          {p.rankingPosition && p.rankingPosition <= 3 && (
            <span
              className={`text-[8px] font-black px-1 py-0.5 rounded ${
                p.rankingPosition === 1
                  ? "bg-amber-400 text-black"
                  : p.rankingPosition <= 3
                    ? "bg-sky-400 text-white"
                    : "bg-gray-600 text-white"
              }`}
            >
              #{p.rankingPosition}
            </span>
          )}
          <span
            className={`text-xs font-semibold truncate max-w-[80px] ${
              isCurrentPlayer
                ? "text-emerald-400"
                : hasNote || hasTags
                  ? "text-amber-200"
                  : "text-white"
            }`}
          >
            {p.summonerName}
          </span>
          {isCurrentPlayer && (
            <span className="text-[9px] text-emerald-400">(Tú)</span>
          )}
        </div>

        {/* Render note/tag if exists */}
        {hasNote || hasTags ? (
          <div className="flex flex-col gap-0.5 mt-0.5">
            {hasTags && (
              <div className="flex flex-wrap gap-0.5">
                {note?.tags?.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="text-[7px] px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 w-fit"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {hasNote && (
              <span className="text-[8px] text-amber-100/70 italic truncate max-w-[90px]">
                "{note?.note}"
              </span>
            )}
          </div>
        ) : (
          <span className="text-[9px] text-gray-500 uppercase">
            {p.individualPosition || "N/A"}
          </span>
        )}
      </div>

      {/* ... Rest of stats (KDA, CS, Damage, Items, Gold) ... */}
      {/* ... (keep KDA block) ... */}
      <div className="flex flex-col items-center min-w-[70px] shrink-0">
        <span className="text-xs font-black text-white">
          {p.kills} / <span className="text-rose-400">{p.deaths}</span> /{" "}
          {p.assists}
        </span>
        <span className="text-[9px] text-gray-400">{kda} KDA</span>
      </div>

      {/* CS */}
      <div className="flex flex-col items-center min-w-[50px] shrink-0">
        <span className="text-xs font-bold text-cyan-400">{cs}</span>
        <span className="text-[9px] text-gray-500">CS</span>
      </div>

      {/* Daño */}
      <div className="flex flex-col gap-1 min-w-[80px] shrink-0">
        <span className="text-[10px] font-bold text-rose-400">
          {(p.totalDamageDealtToChampions / 1000).toFixed(1)}k
        </span>
        <div className="h-1 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-500"
            style={{ width: `${damagePercent}%` }}
          />
        </div>
      </div>

      {/* Items */}
      <div className="flex items-center gap-0.5 shrink-0">
        {[p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].map(
          (itemId, idx) => (
            <div
              key={idx}
              className={`w-6 h-6 rounded overflow-hidden ${
                itemId > 0 ? "border border-white/10" : "bg-white/5"
              }`}
            >
              {itemId > 0 && (
                <img
                  src={getItemImageUrl(itemId, version)}
                  alt=""
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          ),
        )}
        <div
          className={`w-5 h-5 rounded-full overflow-hidden ml-1 ${
            p.item6 > 0 ? "border border-amber-500/30" : "bg-white/5"
          }`}
        >
          {p.item6 > 0 && (
            <img
              src={getItemImageUrl(p.item6, version)}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </div>

      {/* Oro */}
      <div className="flex flex-col items-center min-w-[50px] shrink-0 ml-auto">
        <span className="text-xs font-bold text-amber-400">
          {(p.goldEarned / 1000).toFixed(1)}k
        </span>
        <span className="text-[9px] text-gray-500">Oro</span>
      </div>
    </div>
  );
}

// ============ COMPONENTE TEAM BLOCK ============
function TeamBlock({
  participants,
  isWin,
  playerPuuid,
  maxDamage,
  version,
  notes,
}: {
  participants: Participant[];
  isWin: boolean;
  playerPuuid: string;
  maxDamage: number;
  version: string;
  notes: Record<string, PlayerNote>;
}) {
  const teamKills = participants.reduce((sum, p) => sum + p.kills, 0);
  const teamGold = participants.reduce((sum, p) => sum + p.goldEarned, 0);

  // Ordenar por posición/línea
  const sorted = [...participants].sort((a, b) => {
    const aOrder = LANE_ORDER[a.individualPosition?.toUpperCase()] ?? 5;
    const bOrder = LANE_ORDER[b.individualPosition?.toUpperCase()] ?? 5;
    return aOrder - bOrder;
  });

  return (
    <div
      className={`rounded-xl overflow-hidden border ${
        isWin ? "border-blue-500/30" : "border-rose-500/30"
      }`}
    >
      {/* Header del equipo */}
      <div
        className={`px-4 py-3 flex items-center justify-between ${
          isWin
            ? "bg-linear-to-r from-blue-500/20 via-blue-500/10 to-transparent border-l-4 border-l-blue-500"
            : "bg-linear-to-r from-rose-500/20 via-rose-500/10 to-transparent border-l-4 border-l-rose-500"
        }`}
      >
        <div
          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
            isWin ? "bg-blue-500 text-white" : "bg-rose-500 text-white"
          }`}
        >
          {isWin ? "Victoria" : "Derrota"}
        </div>
        {/* ... keep rest of header ... */}
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-center">
            <span className="text-sm font-black text-white">{teamKills}</span>
            <span className="text-[9px] font-bold text-gray-400 uppercase">
              Kills
            </span>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="flex flex-col items-center">
            <span className="text-sm font-black text-amber-400">
              {(teamGold / 1000).toFixed(1)}k
            </span>
            <span className="text-[9px] font-bold text-gray-400 uppercase">
              Oro
            </span>
          </div>
        </div>
      </div>

      {/* Filas de jugadores */}
      <div className="bg-black/20">
        {sorted.map((p, i) => (
          <ScoreboardRow
            key={i}
            p={p}
            isCurrentPlayer={p.puuid === playerPuuid}
            maxDamage={maxDamage}
            version={version}
            note={notes[p.puuid]}
          />
        ))}
      </div>
    </div>
  );
}

// ... in MatchDetail component ...
// const [matchData, setMatchData] = useState<MatchData | null>(null);
// ...
// const puuids = matchData?.participants.map(p => p.puuid) || [];
// const { notes } = usePlayerNotes(puuids);
// ...
// <TeamBlock ... notes={notes} />

// ============ COMPONENTE CONTENT (HOOKS SAFE) ============
function MatchDetailContent({
  matchData,
  playerPuuid,
  onBack,
  ddragonVersion,
}: {
  matchData: MatchData;
  playerPuuid: string;
  onBack: () => void;
  ddragonVersion: string;
}) {
  // ... (previous code)

  // FETCH NOTES using HOOK (Safe here because matchData is guaranteed)
  const puuids = matchData.participants.map((p) => p.puuid);
  const { notes } = usePlayerNotes(puuids);

  // Determinar si es victoria para el jugador actual
  const currentPlayer = matchData.participants.find(
    (p) => p.puuid === playerPuuid,
  );
  const isWin = currentPlayer?.win || false;

  const team1 = matchData.participants.filter((p) => p.teamId === 100);
  const team2 = matchData.participants.filter((p) => p.teamId === 200);
  const team1Won = team1[0]?.win ?? false;
  const maxDamage = Math.max(
    ...matchData.participants.map((p) => p.totalDamageDealtToChampions),
  );

  return (
    <div className="fixed inset-0 bg-[#09090b] z-50 overflow-y-auto animate-fade-in custom-scrollbar">
      {/* Navbar Fixed */}
      <div className="sticky top-0 z-40 bg-[#09090b]/80 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            <span className="text-sm font-medium">Volver</span>
          </button>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 font-mono">
              {matchData.match_id}
            </span>
            <div
              className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-widest ${
                isWin
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
              }`}
            >
              {isWin ? "Victoria" : "Derrota"}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Header Resumen */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card Principal */}
          <div className="lg:col-span-2 bg-white/3 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-32 bg-blue-500/20 blur-[100px] rounded-full pointer-events-none" />
            <div className="relative z-10 flex items-center gap-6">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl">
                <img
                  src={getChampionImageUrl(
                    currentPlayer?.championName || "Aatrox",
                    ddragonVersion,
                  )}
                  alt={currentPlayer?.championName}
                  className="w-full h-full object-cover scale-110"
                />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white italic tracking-tighter">
                  {currentPlayer?.championName}
                </h1>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-lg font-mono text-emerald-400 font-bold">
                    {currentPlayer?.kills}/{currentPlayer?.deaths}/
                    {currentPlayer?.assists}
                  </span>
                  <span className="w-1 h-1 bg-gray-500 rounded-full" />
                  <span className="text-sm text-gray-400 uppercase tracking-widest">
                    {currentPlayer?.individualPosition}
                  </span>
                  <span className="w-1 h-1 bg-gray-500 rounded-full" />
                  <span className="text-sm text-gray-400">
                    {formatDuration(matchData.game_duration)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Mini Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/3 border border-white/10 rounded-2xl p-4 flex flex-col justify-center items-center">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">
                Farm (CS)
              </span>
              <span className="text-2xl font-black text-white">
                {(currentPlayer?.totalMinionsKilled || 0) +
                  (currentPlayer?.neutralMinionsKilled || 0)}
              </span>
              <span className="text-[10px] text-gray-400">
                {(
                  ((currentPlayer?.totalMinionsKilled || 0) +
                    (currentPlayer?.neutralMinionsKilled || 0)) /
                  (matchData.game_duration / 60)
                ).toFixed(1)}
                /min
              </span>
            </div>
            <div className="bg-white/3 border border-white/10 rounded-2xl p-4 flex flex-col justify-center items-center">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">
                Oro
              </span>
              <span className="text-2xl font-black text-amber-400">
                {((currentPlayer?.goldEarned || 0) / 1000).toFixed(1)}k
              </span>
              <span className="text-[10px] text-gray-400 font-mono">
                GOLD EARNED
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-white/2 p-1 rounded-xl w-fit border border-white/5">
          {/* Aquí podrías agregar lógica de pestañas si es necesaria */}
        </div>

        {/* SECCIÓN: SCOREBOARD */}
        <section>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-gray-400">
              Scoreboard
            </h2>
            <div className="flex-1 h-px bg-white/5"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TeamBlock
              participants={team1Won ? team1 : team2}
              isWin={true}
              playerPuuid={playerPuuid}
              maxDamage={maxDamage}
              version={ddragonVersion}
              notes={notes}
            />
            <TeamBlock
              participants={team1Won ? team2 : team1}
              isWin={false}
              playerPuuid={playerPuuid}
              maxDamage={maxDamage}
              version={ddragonVersion}
              notes={notes}
            />
          </div>
        </section>

        {/* Content Section */}
        <section className="animate-fade-in-up">
          <div className="flex items-center gap-2 mb-6">
            <svg
              className="w-5 h-5 text-emerald-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <h2 className="text-lg font-black uppercase tracking-widest text-white">
              Análisis de Partida
            </h2>
          </div>

          <MatchAnalysis
            participants={matchData.participants} // PROPS CORRECTAS
            playerPuuid={playerPuuid}
            gameDuration={matchData.game_duration}
            version={ddragonVersion}
            timeline={matchData.timeline} // TIMELINE SIMULADO
          />
        </section>
      </div>
    </div>
  );
}

// ============ COMPONENTE PRINCIPAL ============
export function MatchDetail({
  matchId,
  playerPuuid,
  onBack,
}: MatchDetailProps) {
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [ddragonVersion, setDdragonVersion] = useState("15.1.1");

  useEffect(() => {
    async function fetchVersion() {
      try {
        const response = await fetch(
          "https://ddragon.leagueoflegends.com/api/versions.json",
        );
        const versions = await response.json();
        if (versions && versions[0]) setDdragonVersion(versions[0]);
      } catch (e) {}
    }
    fetchVersion();
  }, []);

  useEffect(() => {
    async function fetchMatchData() {
      setLoading(true);

      const { data, error } = await supabase
        .from("matches")
        .select(
          "match_id, game_creation, game_duration, game_mode, queue_id, full_json",
        )
        .eq("match_id", matchId)
        .single();

      if (error || !data) {
        console.error("Error fetching match:", error);
        setLoading(false);
        return;
      }

      // Extraer participantes del full_json
      let participants: Participant[] = [];
      try {
        const fullData = data.full_json;
        if (fullData?.info?.participants) {
          participants = fullData.info.participants.map(
            (p: any, idx: number) => ({
              puuid: p.puuid,
              summonerName: p.riotIdGameName || p.summonerName || "Jugador",
              championName: p.championName,
              championLevel: p.champLevel || 1,
              teamId: p.teamId,
              kills: p.kills,
              deaths: p.deaths,
              assists: p.assists,
              totalMinionsKilled: p.totalMinionsKilled || 0,
              neutralMinionsKilled: p.neutralMinionsKilled || 0,
              totalDamageDealtToChampions: p.totalDamageDealtToChampions || 0,
              goldEarned: p.goldEarned || 0,
              visionScore: p.visionScore || 0,
              win: p.win,
              item0: p.item0 || 0,
              item1: p.item1 || 0,
              item2: p.item2 || 0,
              item3: p.item3 || 0,
              item4: p.item4 || 0,
              item5: p.item5 || 0,
              item6: p.item6 || 0,
              summoner1Id: p.summoner1Id || 4,
              summoner2Id: p.summoner2Id || 14,
              individualPosition: p.individualPosition || p.teamPosition || "",
              rankingPosition: idx + 1,
              participantId: idx + 1,
            }),
          );

          // Calcular ranking por KDA
          const sorted = [...participants].sort((a, b) => {
            const aKda = (a.kills + a.assists) / Math.max(1, a.deaths);
            const bKda = (b.kills + b.assists) / Math.max(1, b.deaths);
            return bKda - aKda;
          });
          sorted.forEach((p, idx) => {
            const original = participants.find((op) => op.puuid === p.puuid);
            if (original) original.rankingPosition = idx + 1;
          });
        }
      } catch (e) {
        console.error("Error parsing match data:", e);
      }

      // FETCH REAL TIMELINE
      const { data: timelineData, error: timelineError } = await supabase
        .from("match_timelines")
        .select("timeline")
        .eq("match_id", matchId)
        .single();

      if (timelineError) {
        console.warn("Timeline not found for this match:", timelineError);
      }

      setMatchData({
        match_id: data.match_id,
        game_creation: data.game_creation,
        game_duration: data.game_duration,
        game_mode: data.game_mode,
        queue_id: data.queue_id,
        participants: participants,
        timeline: timelineData?.timeline || null, // Usamos los datos reales si existen
      });

      setLoading(false);
    }

    fetchMatchData();
  }, [matchId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#09090b] z-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!matchData) return null;

  return (
    <MatchDetailContent
      matchData={matchData}
      playerPuuid={playerPuuid}
      onBack={onBack}
      ddragonVersion={ddragonVersion}
    />
  );
}
