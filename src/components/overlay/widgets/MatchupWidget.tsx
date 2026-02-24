import React from "react";
import { DraggableWidget } from "../DraggableWidget";

interface MatchupStats {
  opponentName: string;
  csDiff: number;
  levelDiff: number;
  myKDA: string;
  opponentKDA: string;
}

interface MatchupWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  stats: MatchupStats | null;
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const MatchupWidget: React.FC<MatchupWidgetProps> = ({
  position,
  onDrag,
  stats,
  isLocked,
  settings,
  updateVisibility,
}) => {
  return (
    <DraggableWidget
      id="matchup"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      {stats ? (
        <div className="bg-[#0b0b0e]/60 backdrop-blur-md rounded p-2 shadow-none min-w-[140px]">
          <div className="flex items-center justify-between gap-3 mb-1.5 border-b border-white/5 pb-1">
            <span className="text-[9px] font-bold text-gray-400 uppercase">
              Fase de Líneas
            </span>
            <span className="text-[8px] text-gray-500">
              {stats.opponentName}
            </span>
          </div>

          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-gray-400">CS Diff</span>
            <span
              className={`text-[10px] font-black ${
                stats.csDiff > 0
                  ? "text-emerald-400"
                  : stats.csDiff < 0
                    ? "text-rose-400"
                    : "text-gray-300"
              }`}
            >
              {stats.csDiff > 0 ? "+" : ""}
              {stats.csDiff}
            </span>
          </div>

          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-gray-400">Nivel</span>
            <span
              className={`text-[10px] font-black ${
                stats.levelDiff > 0
                  ? "text-emerald-400"
                  : stats.levelDiff < 0
                    ? "text-rose-400"
                    : "text-gray-300"
              }`}
            >
              {stats.levelDiff > 0 ? "+" : ""}
              {stats.levelDiff}
            </span>
          </div>

          <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/5">
            <div className="text-[8px] font-mono text-blue-300 text-center">
              {stats.myKDA}
            </div>
            <div className="text-[7px] text-gray-600 font-bold">vs</div>
            <div className="text-[8px] font-mono text-rose-300 text-center">
              {stats.opponentKDA}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#0b0b0e]/60 backdrop-blur-md rounded p-2 text-[9px] text-gray-500 italic">
          Esperando matchup...
        </div>
      )}
    </DraggableWidget>
  );
};
