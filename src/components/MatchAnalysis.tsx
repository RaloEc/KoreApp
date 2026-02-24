import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { LaneDuel } from "./LaneDuel";
import { BuildTimeline } from "./BuildTimeline";

// ============ INTERFACES ============
interface Participant {
  puuid: string;
  participantId: number;
  summonerName: string;
  championName: string;
  teamId: number;
  kills: number;
  deaths: number;
  assists: number;
  totalDamageDealtToChampions: number;
  goldEarned: number;
  visionScore: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  individualPosition?: string;
}

interface MatchAnalysisProps {
  participants: Participant[];
  playerPuuid: string;
  gameDuration: number;
  version: string;
  timeline: any;
}

// ============ FUNCIONES AUXILIARES ============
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

// ============ COMPONENTE DAMAGE CHART ============
function DamageChart({
  participants,
  version,
}: {
  participants: Participant[];
  version: string;
}) {
  const data = useMemo(() => {
    return [...participants].sort((a, b) => a.participantId - b.participantId);
  }, [participants]);

  const CustomXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const participant = data[payload.index];
    if (!participant) return null;

    return (
      <foreignObject
        x={x - 15}
        y={y + 8}
        width={30}
        height={30}
        style={{ overflow: "visible" }}
      >
        <img
          src={getChampionImageUrl(participant.championName, version)}
          alt={participant.championName}
          className="w-full h-full rounded border border-white/10"
        />
      </foreignObject>
    );
  };

  return (
    <div className="bg-white/3 border border-white/10 rounded-xl p-6">
      <h4 className="text-sm font-bold text-white mb-6">Daño infligido</h4>
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
            barSize={32}
          >
            <CartesianGrid
              vertical={false}
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="championName"
              tick={<CustomXAxisTick />}
              interval={0}
              axisLine={false}
              tickLine={false}
              height={45}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#6b7280", fontSize: 10 }}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              contentStyle={{
                backgroundColor: "#18181b",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                padding: "8px 12px",
              }}
              formatter={(value: any) => [
                Number(value).toLocaleString(),
                "Daño Total",
              ]}
              labelStyle={{ color: "#9ca3af", marginBottom: "4px" }}
              itemStyle={{ color: "#fff", fontWeight: 600 }}
            />
            <Bar dataKey="totalDamageDealtToChampions" radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry.teamId === 100
                      ? "rgba(59, 130, 246, 0.4)" // Blue team fill
                      : "rgba(244, 63, 94, 0.4)" // Red team fill
                  }
                  stroke={
                    entry.teamId === 100
                      ? "#3b82f6" // Blue team border
                      : "#f43f5e" // Red team border
                  }
                  strokeWidth={1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ============ COMPONENTE GOLD CHART ============
function GoldChart({ participants }: { participants: Participant[] }) {
  const data = useMemo(() => {
    return participants
      .map((p) => ({
        name: p.championName,
        gold: p.goldEarned,
        teamId: p.teamId,
      }))
      .sort((a, b) => b.gold - a.gold);
  }, [participants]);

  return (
    <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <svg
          className="w-4 h-4 text-amber-400"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 011-1h1V7a1 1 0 012 0v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1H8a1 1 0 01-1-1z" />
        </svg>
        <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
          Oro Ganado
        </h4>
      </div>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 0, right: 10 }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={70}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(0,0,0,0.9)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value) => [
                `${(Number(value) / 1000).toFixed(1)}k`,
                "Oro",
              ]}
            />
            <Bar dataKey="gold" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.teamId === 100 ? "#3b82f6" : "#ef4444"}
                  fillOpacity={0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ============ COMPONENTE VISION CHART ============
function VisionChart({
  participants,
  version,
}: {
  participants: Participant[];
  version: string;
}) {
  const data = useMemo(() => {
    return participants
      .map((p) => ({
        name: p.championName,
        vision: p.visionScore,
        teamId: p.teamId,
      }))
      .sort((a, b) => b.vision - a.vision);
  }, [participants]);

  return (
    <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <svg
          className="w-4 h-4 text-purple-400"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
          <path
            fillRule="evenodd"
            d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
            clipRule="evenodd"
          />
        </svg>
        <h4 className="text-xs font-black uppercase tracking-widest text-purple-400">
          Vision Score
        </h4>
      </div>
      <div className="space-y-2">
        {data.slice(0, 5).map((player, idx) => (
          <div key={idx} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={getChampionImageUrl(player.name, version)}
                alt={player.name}
                className="w-6 h-6 rounded"
              />
              <span className="text-xs text-gray-400">{player.name}</span>
            </div>
            <span
              className={`text-sm font-bold ${
                player.teamId === 100 ? "text-blue-400" : "text-rose-400"
              }`}
            >
              {player.vision}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ COMPONENTE KDA COMPARISON ============
function KdaComparison({
  participants,
  version,
}: {
  participants: Participant[];
  version: string;
}) {
  const data = useMemo(() => {
    return participants
      .map((p) => ({
        name: p.championName,
        kda: (p.kills + p.assists) / Math.max(1, p.deaths),
        kills: p.kills,
        deaths: p.deaths,
        assists: p.assists,
        teamId: p.teamId,
      }))
      .sort((a, b) => b.kda - a.kda);
  }, [participants]);

  return (
    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <svg
          className="w-4 h-4 text-emerald-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
          />
        </svg>
        <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400">
          Top KDA
        </h4>
      </div>
      <div className="space-y-2">
        {data.slice(0, 5).map((player, idx) => (
          <div key={idx} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black ${
                  idx === 0
                    ? "bg-amber-400 text-black"
                    : "bg-white/10 text-gray-400"
                }`}
              >
                {idx + 1}
              </div>
              <img
                src={getChampionImageUrl(player.name, version)}
                alt={player.name}
                className="w-6 h-6 rounded"
              />
              <span className="text-xs text-gray-400">{player.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-500">
                {player.kills}/{player.deaths}/{player.assists}
              </span>
              <span
                className={`text-sm font-bold ${
                  player.kda >= 4
                    ? "text-amber-400"
                    : player.kda >= 2.5
                      ? "text-emerald-400"
                      : "text-gray-400"
                }`}
              >
                {player.kda.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ COMPONENTE CS COMPARISON ============
function CsComparison({
  participants,
  gameDuration,
  version,
}: {
  participants: Participant[];
  gameDuration: number;
  version: string;
}) {
  const data = useMemo(() => {
    const durationMinutes = gameDuration / 60;
    return participants
      .map((p) => {
        const totalCs = p.totalMinionsKilled + p.neutralMinionsKilled;
        return {
          name: p.championName,
          cs: totalCs,
          csPerMin: totalCs / durationMinutes,
          teamId: p.teamId,
        };
      })
      .sort((a, b) => b.cs - a.cs);
  }, [participants, gameDuration]);

  return (
    <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <svg
          className="w-4 h-4 text-cyan-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
        <h4 className="text-xs font-black uppercase tracking-widest text-cyan-400">
          Top CS
        </h4>
      </div>
      <div className="space-y-2">
        {data.slice(0, 5).map((player, idx) => (
          <div key={idx} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={getChampionImageUrl(player.name, version)}
                alt={player.name}
                className="w-6 h-6 rounded"
              />
              <span className="text-xs text-gray-400">{player.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-cyan-400">
                {player.cs}
              </span>
              <span className="text-[10px] text-gray-500">
                ({player.csPerMin.toFixed(1)}/min)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ COMPONENTE PRINCIPAL ============
export function MatchAnalysis({
  participants,
  playerPuuid,
  gameDuration,
  version,
  timeline,
}: MatchAnalysisProps) {
  // Encontrar al jugador actual y su rival de línea
  const { focusPlayer, opponent } = useMemo(() => {
    const player = participants.find((p) => p.puuid === playerPuuid);
    if (!player) {
      // Fallback: usar el primer jugador como foco
      const firstPlayer = participants[0];
      const rivalIndex = 5; // Jugador espejo
      return {
        focusPlayer: firstPlayer,
        opponent: participants[rivalIndex] || participants[1],
      };
    }

    const playerTeamId = player.teamId;
    const playerIndex = participants.findIndex((p) => p.puuid === playerPuuid);
    const enemyTeam = participants.filter((p) => p.teamId !== playerTeamId);

    // Intentar encontrar rival por posición
    let laneOpponent = enemyTeam.find(
      (p) =>
        p.individualPosition &&
        player.individualPosition &&
        p.individualPosition.toUpperCase() ===
          player.individualPosition.toUpperCase(),
    );

    // Si no hay match por posición, usar posición espejo
    if (!laneOpponent) {
      const mirrorIndex = playerIndex < 5 ? playerIndex + 5 : playerIndex - 5;
      laneOpponent = participants[mirrorIndex] || enemyTeam[0];
    }

    return { focusPlayer: player, opponent: laneOpponent };
  }, [participants, playerPuuid]);

  return (
    <div className="space-y-6">
      {/* Fase de Líneas */}
      {focusPlayer && opponent && (
        <>
          <LaneDuel
            focusPlayer={focusPlayer}
            opponent={opponent}
            gameDuration={gameDuration}
            version={version}
            timeline={timeline}
          />

          <BuildTimeline
            timeline={timeline}
            participantId={focusPlayer.participantId} // Usamos el ID del jugador enfocado
            gameVersion={version}
          />
        </>
      )}

      {/* Distribución de Daño */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">
            Distribución de Daño
          </h3>
          <div className="flex-1 h-px bg-white/5"></div>
        </div>
        <DamageChart participants={participants} version={version} />
      </div>

      {/* Grid de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <GoldChart participants={participants} />
        <VisionChart participants={participants} version={version} />
        <KdaComparison participants={participants} version={version} />
        <CsComparison
          participants={participants}
          gameDuration={gameDuration}
          version={version}
        />
      </div>
    </div>
  );
}
