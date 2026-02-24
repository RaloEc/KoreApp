import React from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  SeasonStats,
  SessionStats,
  LobbyMember,
  ChampionStats,
} from "../../../types/overlay";
import { translateTier, getChampionImage } from "../../../utils/overlayUtils";
import { SharedThematic } from "../../SharedThematic";

interface OverlayChampSelectProps {
  soloSessionStats: SessionStats;
  flexSessionStats: SessionStats;
  soloStats: SeasonStats | null;
  lobbyMembers: LobbyMember[];
  showLobbyDetail: boolean;
  setShowLobbyDetail: (show: boolean) => void;
  playerNotes: Record<string, { note: string; updatedAt: string }>;
  ddVersion: string;
  topChampions: ChampionStats[];
}

export const OverlayChampSelect: React.FC<OverlayChampSelectProps> = ({
  soloSessionStats,
  flexSessionStats,
  soloStats,
  lobbyMembers,
  showLobbyDetail,
  setShowLobbyDetail,
  playerNotes,
  ddVersion,
  topChampions,
}) => {
  return (
    <div
      className="w-screen h-screen bg-[#0a0a0c] flex flex-col font-sans select-none text-white leading-none shadow-none border border-[#c89b3c]/20 rounded-none overflow-hidden"
      style={{ pointerEvents: "auto" }}
    >
      <div
        className="flex items-center justify-between mb-1 bg-[#0b0b0e] p-1.5 shadow-none cursor-move"
        data-tauri-drag-region
      >
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-none bg-amber-500 animate-pulse"></div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200">
            Champ Select
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-[8px] font-mono text-gray-400">
            <span>
              Solo: {soloSessionStats.wins}W/{soloSessionStats.losses}L
            </span>
            <span>
              Flex: {flexSessionStats.wins}W/{flexSessionStats.losses}L
            </span>
          </div>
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
      <div className="flex-1 flex flex-col space-y-1 overflow-y-auto no-scrollbar">
        <div className="bg-[#0b0b0e] p-2 flex flex-col items-center justify-center py-4 border-l-2 border-amber-500/50">
          {soloStats ? (
            <>
              <div className="text-[12px] font-black text-white uppercase mb-0.5 text-center">
                {translateTier(soloStats.tier)} {soloStats.rank}
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] text-amber-300 font-bold">
                  {soloStats.lp} LP
                </span>
                <span className="text-[8px] text-gray-500">
                  {soloStats.winRate}% VR
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 w-full px-4">
                <div className="text-center">
                  <div className="text-[7px] text-gray-500 uppercase">
                    Victorias
                  </div>
                  <div className="text-[10px] font-bold">{soloStats.wins}</div>
                </div>
                <div className="text-center">
                  <div className="text-[7px] text-gray-500 uppercase">
                    Derrotas
                  </div>
                  <div className="text-[10px] font-bold text-gray-400">
                    {soloStats.losses}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-[10px] text-gray-500">Unranked</div>
          )}
        </div>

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

        {topChampions.length > 0 && (
          <div className="bg-[#0b0b0e] p-1.5 shadow-lg">
            <h4 className="text-[7px] uppercase font-bold text-gray-500 mb-1 text-center">
              Comfort Picks
            </h4>
            <div className="flex justify-center gap-2">
              {topChampions.map((c) => (
                <div
                  key={c.championId}
                  className="flex flex-col items-center relative"
                >
                  <img
                    src={getChampionImage(c.championName, ddVersion)}
                    className="w-10 h-10 rounded border border-white/10"
                    alt={c.championName}
                  />
                  <div className="absolute -bottom-1 bg-black/80 px-1 rounded text-[7px] font-black text-amber-200">
                    {Math.round((c.wins / c.games) * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="bg-[#0b0b0e] p-2 mt-auto text-[9px] text-center text-gray-400 italic">
          "Focus en tus win conditions."
        </div>
      </div>
    </div>
  );
};
