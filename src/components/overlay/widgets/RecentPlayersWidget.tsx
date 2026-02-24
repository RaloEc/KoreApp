import React from "react";
import { DraggableWidget } from "../DraggableWidget";
import { getChampionImage } from "../../../utils/overlayUtils";

interface RecentPlayerInMatch {
  puuid?: string;
  championName: string;
  summonerName: string;
  team: string;
  gamesTogether: number;
  lastSeen: string;
}

interface RecentPlayersWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  recentPlayers: RecentPlayerInMatch[];
  playerNotes: Record<string, { note: string; updatedAt: string }>;
  ddVersion: string;
  recentTeammatesCount: number;
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const RecentPlayersWidget: React.FC<RecentPlayersWidgetProps> = ({
  position,
  onDrag,
  recentPlayers,
  playerNotes,
  ddVersion,
  recentTeammatesCount,
  isLocked,
  settings,
  updateVisibility,
}) => {
  return (
    <DraggableWidget
      id="recentPlayers"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      <div className="bg-[#0b0b0e]/80 backdrop-blur-md rounded border border-white/10 overflow-hidden shadow-lg w-[200px]">
        <div className="bg-amber-500/10 p-1.5 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase text-amber-500 tracking-wider">
              Jugadores Conocidos
            </span>
            <span className="bg-amber-500 text-black text-[8px] font-bold px-1 rounded-sm">
              {recentPlayers.length}
            </span>
          </div>
          <span className="text-[7px] text-gray-500 font-mono">
            DB: {recentTeammatesCount}
          </span>
        </div>
        <div className="divide-y divide-white/5 max-h-[220px] overflow-y-auto no-scrollbar">
          {recentPlayers.length > 0 ? (
            recentPlayers.map((p, i) => {
              const isBlue = p.team === "BLUE";
              const date = new Date(p.lastSeen);
              const now = new Date();
              const diffMs = now.getTime() - date.getTime();
              const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
              const timeAgo =
                diffHours > 24
                  ? `${Math.floor(diffHours / 24)}d`
                  : `${diffHours}h`;

              return (
                <div
                  key={i}
                  className={`p-1.5 flex items-center gap-2 ${
                    isBlue ? "bg-blue-500/5" : "bg-red-500/5"
                  }`}
                >
                  <div className="relative">
                    <img
                      src={getChampionImage(p.championName, ddVersion)}
                      className={`w-8 h-8 rounded border ${
                        isBlue ? "border-blue-400" : "border-red-400"
                      }`}
                      alt={p.championName}
                    />
                    <div className="absolute -bottom-1 -right-1 bg-black/80 text-[7px] text-white px-0.5 rounded border border-white/10">
                      {timeAgo}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-[9px] font-bold truncate ${
                        isBlue ? "text-blue-200" : "text-red-200"
                      }`}
                    >
                      {p.summonerName}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[8px] text-gray-400">
                        {p.gamesTogether}{" "}
                        {p.gamesTogether === 1 ? "partida" : "partidas"}
                      </span>
                    </div>

                    {p.puuid && playerNotes[p.puuid]?.note && (
                      <div className="mt-1 text-[7px] text-amber-300 italic line-clamp-2 bg-amber-500/10 px-1 rounded border border-amber-500/10">
                        "{playerNotes[p.puuid].note}"
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-3 text-center">
              <div className="text-[9px] text-gray-500 italic">
                No se han detectado jugadores conocidos en esta partida.
              </div>
            </div>
          )}
        </div>
      </div>
    </DraggableWidget>
  );
};
