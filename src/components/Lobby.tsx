// ============ INTERFACES ============
export interface LobbyMember {
  summonerId: string;
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
  isReady: boolean;
  isLeader: boolean;
  position?: string;
  firstPositionPreference?: string;
  secondPositionPreference?: string;
  profileIconId?: number;
  summonerLevel?: number;
  rankTier?: string;
  rankDivision?: string;
  rankWins?: number;
  rankLosses?: number;
  rankLp?: number;
}

interface LobbyProps {
  members: LobbyMember[];
  queueId: number;
  isLocalPlayerReady: boolean;
}

const QUEUE_NAMES: Record<number, string> = {
  400: "Draft",
  420: "Solo/Duo",
  430: "Blind",
  440: "Flex",
  450: "ARAM",
  900: "URF",
  1020: "One For All",
  1300: "Nexus Blitz",
};

const POSITION_ICONS: Record<string, string> = {
  TOP: "⬆️",
  JUNGLE: "🌲",
  MIDDLE: "⭐",
  BOTTOM: "⬇️",
  UTILITY: "🛡️",
  FILL: "🎲",
};

const getProfileIconUrl = (id?: number) =>
  id
    ? `https://ddragon.leagueoflegends.com/cdn/15.1.1/img/profileicon/${id}.png`
    : null;

import { PlayerNote } from "../hooks/usePlayerNotes";
import { SharedThematic } from "./SharedThematic";

export function LobbyMemberCard({
  member,
  vertical = false,
  note,
}: {
  member: LobbyMember;
  vertical?: boolean;
  note?: PlayerNote;
}) {
  const iconUrl = getProfileIconUrl(member.profileIconId);
  const primaryRole =
    member.firstPositionPreference || member.position || "FILL";
  const secondaryRole =
    member.secondPositionPreference &&
    member.secondPositionPreference !== "UNSELECTED"
      ? member.secondPositionPreference
      : null;

  // Calculo de Rank String y Color
  const rankString = member.rankTier
    ? `${member.rankTier} ${member.rankDivision}`
    : null;
  const winrate =
    member.rankWins && member.rankLosses
      ? Math.round(
          (member.rankWins / (member.rankWins + member.rankLosses)) * 100,
        )
      : null;

  // Color de borde basado en Rank (Simplificado)
  const getRankColor = (tier: string) => {
    switch (tier) {
      case "IRON":
        return "text-gray-500 border-gray-500/50";
      case "BRONZE":
        return "text-amber-700 border-amber-700/50";
      case "SILVER":
        return "text-gray-400 border-gray-400/50";
      case "GOLD":
        return "text-amber-400 border-amber-400/50";
      case "PLATINUM":
        return "text-teal-400 border-teal-400/50";
      case "EMERALD":
        return "text-emerald-400 border-emerald-400/50";
      case "DIAMOND":
        return "text-blue-400 border-blue-400/50";
      case "MASTER":
        return "text-purple-400 border-purple-400/50";
      case "GRANDMASTER":
        return "text-red-400 border-red-400/50";
      case "CHALLENGER":
        return "text-yellow-300 border-yellow-300/50";
      default:
        return "text-gray-500 border-gray-500/20";
    }
  };
  const rankStyle = member.rankTier
    ? getRankColor(member.rankTier)
    : "text-gray-500 border-gray-500/20";

  // Note/Tag detection
  const hasNote = note?.note && note.note.trim().length > 0;
  const hasTags = note?.tags && note.tags.length > 0;

  return (
    <div
      className={`relative group flex ${
        vertical
          ? "flex-col justify-center gap-3 px-4 py-6"
          : "items-center justify-between px-3 py-2.5"
      } rounded-lg border transition-all duration-300 overflow-visible ${
        hasNote || hasTags
          ? "bg-amber-950/20 border-amber-500/30 shadow-[0_0_15px_-5px_rgba(245,158,11,0.1)]"
          : member.isReady
            ? "bg-emerald-950/20 border-emerald-500/30 shadow-[0_0_15px_-5px_rgba(16,185,129,0.1)]"
            : "bg-[#111] border-white/5 hover:border-white/10"
      }`}
    >
      {/* Note indicator badge */}
      {(hasNote || hasTags) && (
        <div className="absolute -top-1.5 -right-1.5 z-20">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500 items-center justify-center">
              <span className="text-[6px] text-black font-bold">!</span>
            </span>
          </span>
        </div>
      )}

      {/* Decorative Background Flash on Ready */}
      {member.isReady && (
        <div
          className={`absolute inset-0 ${
            vertical ? "bg-linear-to-b" : "bg-linear-to-r"
          } from-emerald-500/5 to-transparent pointer-events-none`}
        />
      )}

      {/* Content Container */}
      <div
        className={`flex ${
          vertical ? "flex-col items-center gap-2" : "items-center gap-3"
        } relative z-10`}
      >
        {/* Avatar & Level */}
        <div className={`relative ${vertical ? "w-16 h-16" : "w-10 h-10"}`}>
          <div
            className={`w-full h-full rounded-full p-px ${
              member.isLeader
                ? "bg-linear-to-b from-amber-300 to-amber-600"
                : hasNote || hasTags
                  ? "bg-amber-500/50"
                  : "bg-white/10"
            }`}
          >
            {iconUrl ? (
              <img
                src={iconUrl}
                alt="Icon"
                className="w-full h-full rounded-full bg-[#050505]"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-[#151515] flex items-center justify-center text-xs font-bold text-gray-500">
                {member.gameName?.[0] || "?"}
              </div>
            )}
          </div>

          {/* Level Badge */}
          {member.summonerLevel && (
            <div
              className={`absolute ${
                vertical
                  ? "-bottom-1.5 -right-1.5 text-[10px]"
                  : "-bottom-1 -right-1 text-[8px]"
              } bg-[#0a0a0a] text-gray-400 px-1 py-px rounded border border-white/10 shadow-sm leading-none`}
            >
              {member.summonerLevel}
            </div>
          )}

          {/* Leader Crown */}
          {member.isLeader && (
            <div
              className={`absolute ${
                vertical
                  ? "-top-3 -left-1 text-base"
                  : "-top-2 -left-1 text-[10px]"
              } filter drop-shadow-md animate-bounce-slow`}
            >
              👑
            </div>
          )}
        </div>

        {/* Info Col */}
        <div
          className={`flex flex-col ${
            vertical ? "items-center text-center gap-1" : "gap-0.5"
          }`}
        >
          {/* Name & Rank Row */}
          <div className={`flex flex-col ${vertical ? "items-center" : ""}`}>
            <div
              className={`flex items-center ${
                vertical ? "justify-center" : ""
              } gap-1.5`}
            >
              <span
                className={`${
                  vertical ? "text-sm" : "text-xs"
                } font-bold leading-none ${
                  hasNote || hasTags
                    ? "text-amber-200"
                    : member.isReady
                      ? "text-white"
                      : "text-gray-300"
                }`}
              >
                {member.gameName || member.summonerName || "Unknown"}
              </span>
              {member.tagLine && (
                <span className="text-[9px] text-gray-600 font-mono">
                  #{member.tagLine}
                </span>
              )}
            </div>

            {/* Note Tag Display */}
            {(hasNote || hasTags) && (
              <div className="flex flex-wrap justify-center gap-1 mt-1 max-w-[120px]">
                {hasTags &&
                  note?.tags?.map((tag, i) => (
                    <span
                      key={i}
                      className="text-[8px] bg-amber-500/20 text-amber-300 px-1 rounded border border-amber-500/20"
                    >
                      {tag}
                    </span>
                  ))}
                {hasNote && (
                  <span className="text-[8px] text-amber-100/80 italic line-clamp-2 leading-tight bg-black/40 px-1.5 py-0.5 rounded">
                    "{note?.note}"
                  </span>
                )}
              </div>
            )}

            {/* Rank Display (New) */}
            {rankString && (
              <div
                className={`flex items-center gap-1.5 mt-0.5 ${
                  vertical ? "justify-center" : ""
                }`}
              >
                <span
                  className={`text-[9px] font-black uppercase ${
                    rankStyle.split(" ")[0]
                  }`}
                >
                  {rankString}
                </span>
                {winrate !== null && (
                  <span
                    className={`text-[9px] font-bold ${
                      winrate >= 50 ? "text-emerald-500" : "text-red-500"
                    }`}
                  >
                    {winrate}% WR
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Roles */}
          <div className="flex items-center gap-2 mt-0.5">
            <div
              className={`flex items-center gap-1 ${
                vertical ? "text-[10px] px-2 py-1" : "text-[9px] px-1.5 py-0.5"
              } text-gray-400 bg-white/5 rounded border border-white/5`}
              title="Rol Primario"
            >
              <span>{POSITION_ICONS[primaryRole] || "🎲"}</span>
              <span className="uppercase tracking-wider font-bold opacity-80">
                {primaryRole === "UNSELECTED" ? "ANY" : primaryRole}
              </span>
            </div>
            {secondaryRole && (
              <div
                className="flex items-center gap-1 text-[9px] text-gray-500 opacity-60"
                title="Rol Secundario"
              >
                <span className="text-[8px] transform scale-75">sub</span>
                <span>{POSITION_ICONS[secondaryRole]}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ready Status Pill (Smaller) */}
      <div
        className={`relative z-10 flex flex-col ${
          vertical ? "items-center mt-2 w-full" : "items-end gap-1"
        }`}
      >
        <div
          className={`${
            vertical
              ? "w-full justify-center py-1 text-[9px]"
              : "px-2 py-0.5 text-[8px]"
          } rounded font-black uppercase tracking-widest border flex items-center gap-1.5 ${
            member.isReady
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              : "bg-white/5 text-gray-500 border-white/5"
          }`}
        >
          <div
            className={`w-1 h-1 rounded-full ${
              member.isReady
                ? "bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.8)]"
                : "bg-gray-600"
            }`}
          />
          {member.isReady ? "LISTO" : "ESPERA"}
        </div>
      </div>
    </div>
  );
}

export function Lobby({ members, queueId, isLocalPlayerReady }: LobbyProps) {
  const queueName = QUEUE_NAMES[queueId] || "Personalizada";
  const readyCount = members.filter((m) => m.isReady).length;
  const totalCount = members.length;
  const puuids = members.map((m) => m.puuid).filter((p): p is string => !!p);

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar p-4 flex flex-col gap-4 animate-fade-in bg-[#030303]">
      {/* Header Compacto - Top Left */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <h2 className="text-[9px] font-black uppercase tracking-[0.2em] text-blue-500/80">
              SALA DE ESPERA
            </h2>
          </div>
          <h1 className="text-xl font-black text-white tracking-tight uppercase italic">
            {queueName}
          </h1>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">
              Jugadores:
            </span>
            <span className="font-black text-emerald-400">
              {readyCount}/{totalCount}
            </span>
          </div>
        </div>

        {/* Status Bubble Compacto */}
        <div
          className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 ${
            isLocalPlayerReady
              ? "bg-emerald-500/10 border-emerald-500/20"
              : "bg-amber-500/10 border-amber-500/20"
          }`}
        >
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              isLocalPlayerReady
                ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                : "bg-amber-500"
            } animate-pulse`}
          />
          <span
            className={`text-[10px] font-black uppercase tracking-widest ${
              isLocalPlayerReady ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {isLocalPlayerReady ? "Listo" : "No Listo"}
          </span>
        </div>
      </div>

      {/* Shared Skin Themes (New) */}
      <SharedThematic puuids={puuids} />

      {/* Members List Compacto */}
      <div className="flex-1 space-y-3">
        <div className="flex items-center gap-2 opacity-50">
          <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">
            Miembros
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {members.map((member) => (
            <LobbyMemberCard key={member.summonerId} member={member} />
          ))}

          {members.length === 0 && (
            <div className="p-4 text-center text-[10px] text-gray-600 border border-dashed border-white/5 rounded-lg col-span-full uppercase tracking-widest">
              Esperando conexión con el cliente...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
