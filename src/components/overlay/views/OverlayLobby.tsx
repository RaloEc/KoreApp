import React from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  SeasonStats,
  SessionStats,
  LobbyMember,
  ChampionStats,
  RecentMatch,
  ProfileInfo,
} from "../../../types/overlay";
import {
  translateTier,
  getSpellName,
  getChampionImage,
} from "../../../utils/overlayUtils";
import { SharedThematic } from "../../SharedThematic";

interface OverlayLobbyProps {
  phase: string;
  profileInfo: ProfileInfo | null;
  lobbyMembers: LobbyMember[];
  showLobbyDetail: boolean;
  setShowLobbyDetail: (show: boolean) => void;
  playerNotes: Record<string, { note: string; updatedAt: string }>;
  ddVersion: string;
  soloStats: SeasonStats | null;
  flexStats: SeasonStats | null;
  soloSessionStats: SessionStats;
  flexSessionStats: SessionStats;
  streak: { type: "win" | "loss" | "none"; count: number };
  sessionDuration: string;
  topChampions: ChampionStats[];
  recentMatches: RecentMatch[];
  autoAccept: boolean;
  toggleAutoAccept: () => void;
}

export const OverlayLobby: React.FC<OverlayLobbyProps> = ({
  phase,
  profileInfo,
  lobbyMembers,
  showLobbyDetail,
  setShowLobbyDetail,
  playerNotes,
  ddVersion,
  soloStats,
  flexStats,
  soloSessionStats,
  flexSessionStats,
  streak,
  sessionDuration,
  topChampions,
  recentMatches,
  autoAccept,
  toggleAutoAccept,
}) => {
  return (
    <div
      className="w-screen h-screen bg-[#0a0a0c] flex flex-col font-sans select-none text-white leading-none shadow-none border border-[#c89b3c]/20 rounded-none overflow-hidden"
      style={{ pointerEvents: "auto" }}
    >
      <div
        className="flex items-center justify-between mb-1 bg-[#0b0b0e] p-1.5 cursor-move"
        data-tauri-drag-region
      >
        <div className="flex items-center gap-1">
          <div
            className={`w-1.5 h-1.5 rounded-none ${
              phase === "Lobby" || phase === "Matchmaking"
                ? "bg-green-500"
                : "bg-gray-500"
            } animate-pulse`}
          ></div>
          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-300">
            Kore
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-[9px] text-gray-500 font-mono">{phase}</div>
          <button
            onClick={() => invoke("open_settings_window")}
            className="text-gray-400 hover:text-white transition-colors"
            title="Ajustes"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>
      {profileInfo && (
        <div className="bg-[#0b0b0e] p-1.5 mb-1 flex items-center justify-between">
          <span className="text-[8px] font-bold text-gray-500 uppercase">
            Perfil Activo
          </span>
          <span className="text-[9px] text-white font-bold font-mono">
            {profileInfo.gameName}
            <span className="text-gray-500">#{profileInfo.tagLine}</span>
          </span>
        </div>
      )}

      {/* Lobby Group Detection */}
      {lobbyMembers.length > 1 && (
        <div className="bg-[#0b0b0e] mb-1 border-l-2 border-blue-500/50 overflow-hidden transition-all duration-300">
          {/* Header Clickable para Desplegar */}
          <div
            className="p-1.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
            onClick={() => setShowLobbyDetail(!showLobbyDetail)}
          >
            <div className="flex items-center gap-1.5">
              <div
                className={`w-1 h-1 rounded-full bg-blue-400 ${
                  showLobbyDetail ? "" : "animate-pulse"
                }`}
              ></div>
              <span className="text-[8px] font-black text-blue-400 uppercase tracking-widest">
                Grupo ({lobbyMembers.length})
              </span>
              <svg
                className={`w-2 h-2 text-blue-400/50 transition-transform duration-300 ${
                  showLobbyDetail ? "rotate-180" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
            <div className="flex -space-x-1.5">
              {lobbyMembers.slice(0, 5).map((m, i) => (
                <div
                  key={i}
                  className="w-4 h-4 rounded-full border border-[#0a0a0c] bg-gray-800 overflow-hidden"
                  title={m.summonerName}
                >
                  {m.profileIconId ? (
                    <img
                      src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${m.profileIconId}.png`}
                      className="w-full h-full"
                      alt={m.summonerName}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[6px] font-bold">
                      {m.summonerName ? m.summonerName[0] : ""}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contenido Desplegable */}
          <div
            className={`transition-all duration-500 ease-in-out ${
              showLobbyDetail
                ? "max-h-[500px] opacity-100 border-t border-white/5"
                : "max-h-0 opacity-0 pointer-events-none"
            }`}
          >
            <div className="p-1.5 space-y-2">
              <div className="space-y-1">
                {lobbyMembers.map((m, i) => {
                  const wr =
                    m.rankWins && m.rankLosses
                      ? Math.round(
                          (m.rankWins / (m.rankWins + m.rankLosses)) * 100,
                        )
                      : null;

                  return (
                    <div
                      key={i}
                      className="bg-white/3 p-1.5 flex flex-col gap-1 border border-white/5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold text-white truncate max-w-[80px]">
                          {m.summonerName}
                        </span>
                        <span className="text-[7px] text-gray-500 font-mono">
                          LVL {m.summonerLevel || "???"}
                        </span>
                      </div>

                      {m.playedTogetherCount && m.playedTogetherCount > 0 ? (
                        <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-1 py-0.5 rounded-sm">
                          <span className="text-[7px] font-black text-amber-500 uppercase">
                            Jogado hace poco ({m.playedTogetherCount}{" "}
                            {m.playedTogetherCount === 1 ? "vez" : "veces"})
                          </span>
                        </div>
                      ) : null}

                      {m.puuid && playerNotes[m.puuid]?.note && (
                        <div className="text-[7px] text-amber-200 bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/20 italic line-clamp-2">
                          "{playerNotes[m.puuid].note}"
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-[8px] font-black text-blue-300 uppercase tracking-tighter">
                          {m.rankTier
                            ? `${translateTier(m.rankTier)} ${
                                m.rankDivision || ""
                              }`
                            : "Unranked"}
                        </span>
                        {wr !== null && (
                          <span
                            className={`text-[8px] font-bold ${
                              wr >= 50 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {wr}% WR
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <SharedThematic
                puuids={lobbyMembers
                  .map((m) => m.puuid)
                  .filter((p): p is string => !!p)}
                compact={true}
                socialOnly={true}
              />
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 space-y-1 min-h-0 overflow-y-auto no-scrollbar">
        <div className="grid grid-cols-2 gap-1">
          {soloStats ? (
            <div className="bg-[#0b0b0e] p-1.5 flex flex-col justify-between">
              <div className="flex justify-between mb-0.5">
                <span className="text-[7px] uppercase font-bold text-gray-400">
                  Solo
                </span>
                <span
                  className={`text-[7px] font-bold ${
                    soloStats.winRate >= 50 ? "text-white" : "text-gray-400"
                  }`}
                >
                  {soloStats.winRate}%
                </span>
              </div>
              <div>
                <div className="text-[9px] font-black text-white">
                  {translateTier(soloStats.tier)} {soloStats.rank}
                </div>
                <div className="flex justify-between items-end mt-0.5">
                  <span className="text-[8px] text-gray-300 font-medium">
                    {soloStats.lp}LP
                  </span>
                  <span className="text-[7px] text-gray-400">
                    {soloStats.wins}W
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0b0b0e] p-1.5 text-[8px] text-gray-600">
              Unranked
            </div>
          )}
          {flexStats ? (
            <div className="bg-[#0b0b0e] p-1.5 flex flex-col justify-between">
              <div className="flex justify-between mb-0.5">
                <span className="text-[7px] uppercase font-bold text-gray-400">
                  Flex
                </span>
                <span
                  className={`text-[7px] font-bold ${
                    flexStats.winRate >= 50 ? "text-white" : "text-gray-400"
                  }`}
                >
                  {flexStats.winRate}%
                </span>
              </div>
              <div>
                <div className="text-[9px] font-black text-white">
                  {translateTier(flexStats.tier)} {flexStats.rank}
                </div>
                <div className="flex justify-between items-end mt-0.5">
                  <span className="text-[8px] text-gray-300 font-medium">
                    {flexStats.lp}LP
                  </span>
                  <span className="text-[7px] text-gray-400">
                    {flexStats.wins}W
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0b0b0e] p-1.5 text-[8px] text-gray-600">
              Unranked
            </div>
          )}
        </div>
        <div className="bg-[#0b0b0e] p-1.5 space-y-2">
          <div>
            <h4 className="text-[7px] uppercase font-bold text-amber-500/80 mb-1">
              Sesión SoloQ
            </h4>
            <div className="flex items-center justify-between gap-1 bg-white/5 p-1">
              <div className="text-center px-1">
                <div className="text-[9px] font-black">
                  {soloSessionStats.wins}
                </div>
                <div className="text-[6px] text-gray-400">W</div>
              </div>
              <div className="w-px h-3 bg-white/10"></div>
              <div className="text-center px-1">
                <div className="text-[9px] font-black text-gray-400">
                  {soloSessionStats.losses}
                </div>
                <div className="text-[6px] text-gray-500">L</div>
              </div>
              <div className="w-px h-3 bg-white/10"></div>
              <div className="text-center flex-1">
                <div
                  className={`text-[9px] font-black ${
                    soloSessionStats.lpChange >= 0
                      ? "text-white"
                      : "text-gray-400"
                  }`}
                >
                  {soloSessionStats.lpChange > 0 ? "+" : ""}
                  {soloSessionStats.lpChange}
                </div>
                <div className="text-[6px] text-gray-500">LP</div>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-[7px] uppercase font-bold text-blue-400/80 mb-1">
              Sesión Flex
            </h4>
            <div className="flex items-center justify-between gap-1 bg-white/5 p-1">
              <div className="text-center px-1">
                <div className="text-[9px] font-black">
                  {flexSessionStats.wins}
                </div>
                <div className="text-[6px] text-gray-400">W</div>
              </div>
              <div className="w-px h-3 bg-white/10"></div>
              <div className="text-center px-1">
                <div className="text-[9px] font-black text-gray-400">
                  {flexSessionStats.losses}
                </div>
                <div className="text-[6px] text-gray-500">L</div>
              </div>
              <div className="w-px h-3 bg-white/10"></div>
              <div className="text-center flex-1">
                <div
                  className={`text-[9px] font-black ${
                    flexSessionStats.lpChange >= 0
                      ? "text-white"
                      : "text-gray-400"
                  }`}
                >
                  {flexSessionStats.lpChange > 0 ? "+" : ""}
                  {flexSessionStats.lpChange}
                </div>
                <div className="text-[6px] text-gray-500">LP</div>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 text-[10px] font-black">
          <div className="bg-[#0b0b0e] p-1.5 flex flex-col items-center">
            <div>
              {streak.type === "win"
                ? "🔥"
                : streak.type === "loss"
                  ? "❄️"
                  : "➖"}{" "}
              {streak.count || "-"}
            </div>
            <div className="text-[7px] text-gray-500 font-bold">Racha</div>
          </div>
          <div className="bg-[#0b0b0e] p-1.5 flex flex-col items-center">
            <div>⏱️ {sessionDuration}</div>
            <div className="text-[7px] text-gray-500 font-bold">Sesión</div>
          </div>
        </div>
        {topChampions.length > 0 && (
          <div className="bg-[#0b0b0e] p-1.5">
            <h4 className="text-[8px] uppercase font-bold text-gray-400 mb-1.5">
              🏆 Hall of Fame
            </h4>
            <div className="space-y-1">
              {topChampions.map((c, i) => (
                <div
                  key={c.championId}
                  className="flex items-center gap-1.5 p-1 rounded bg-white/5"
                >
                  <span className="text-xs">{["🥇", "🥈", "🥉"][i]}</span>
                  <img
                    src={getChampionImage(c.championName, ddVersion)}
                    className="w-7 h-7 rounded"
                    alt={c.championName}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-[9px] font-bold">
                      <span className="truncate">{c.championName}</span>
                      <span>{Math.round((c.wins / c.games) * 100)}%</span>
                    </div>
                    <div className="flex justify-between text-[7px] text-gray-500">
                      <span>{c.games} g</span>
                      <span>
                        {(
                          (c.kills + c.assists) /
                          Math.max(c.deaths, 1) /
                          c.games
                        ).toFixed(1)}{" "}
                        KDA
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {recentMatches.length > 0 && (
          <div className="bg-[#0b0b0e] p-1.5">
            <h4 className="text-[8px] uppercase font-bold text-gray-500 mb-1">
              Últimas
            </h4>
            <div className="space-y-1">
              {recentMatches.map((m, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-1.5 p-1 rounded ${
                    m.win ? "bg-white/5" : "bg-white/2"
                  }`}
                >
                  <div className="relative">
                    <img
                      src={getChampionImage(m.championName, ddVersion)}
                      className="w-6 h-6 rounded"
                      alt={m.championName}
                    />
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-none text-[6px] font-black flex items-center justify-center ${
                        m.win ? "bg-white text-black" : "bg-gray-600 text-white"
                      }`}
                    >
                      {m.win ? "W" : "L"}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-black">
                      {m.kills}/{m.deaths}/{m.assists}
                    </div>
                    <div className="text-[7px] text-gray-500">{m.gameMode}</div>
                  </div>
                  <div className="flex gap-0.5">
                    <img
                      src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/Summoner${getSpellName(
                        m.spell1Id,
                      )}.png`}
                      className="w-3 h-3 rounded"
                      alt="S1"
                    />
                    <img
                      src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/Summoner${getSpellName(
                        m.spell2Id,
                      )}.png`}
                      className="w-3 h-3 rounded"
                      alt="S2"
                    />
                  </div>
                  <div className="flex gap-0.5">
                    {m.items.slice(0, 3).map((id, x) => (
                      <img
                        key={x}
                        src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${id}.png`}
                        className="w-3 h-3 rounded"
                        alt="Item"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between bg-[#0b0b0e] p-2 mt-auto border-t border-white/5">
        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">
          Auto-Accept
        </span>
        <button
          onClick={toggleAutoAccept}
          className={`w-8 h-4 rounded-none relative transition-colors ${
            autoAccept ? "bg-amber-500" : "bg-gray-800"
          }`}
        >
          <div
            className={`absolute top-0.5 w-3 h-3 bg-white rounded-none transition-all ${
              autoAccept ? "left-4.5" : "left-0.5"
            }`}
          ></div>
        </button>
      </div>
    </div>
  );
};
