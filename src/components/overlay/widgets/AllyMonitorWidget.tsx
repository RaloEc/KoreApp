import React from "react";
import { DraggableWidget } from "../DraggableWidget";
import { AllyStatus } from "../../../types/overlay";
import { getChampionImage } from "../../../utils/overlayUtils";

interface AllyMonitorWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  allies: AllyStatus[];
  ddVersion: string;
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const AllyMonitorWidget: React.FC<AllyMonitorWidgetProps> = ({
  position,
  onDrag,
  allies,
  ddVersion,
  isLocked,
  settings,
  updateVisibility,
}) => {
  return (
    <DraggableWidget
      id="allyMonitor"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      <div className="bg-[#0b0b0e]/80 backdrop-blur-md rounded border border-white/10 overflow-hidden shadow-2xl flex flex-col gap-1 p-1.5 min-w-[140px]">
        <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest px-1 mb-1 flex items-center justify-between">
          <span>Monitor Aliado</span>
          <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
        </div>

        <div className="space-y-2">
          {allies.map((ally, idx) => {
            const hpPercent = Math.max(
              0,
              Math.min(100, (ally.currentHealth / ally.maxHealth) * 100),
            );
            const mpPercent = Math.max(
              0,
              Math.min(100, (ally.currentMana / (ally.maxMana || 1)) * 100),
            );

            return (
              <div
                key={idx}
                className="flex flex-col gap-1 bg-white/5 p-1 rounded"
              >
                {/* Info Row */}
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <img
                      src={getChampionImage(ally.championName, ddVersion)}
                      className={`w-8 h-8 rounded border ${
                        ally.isDead
                          ? "grayscale border-red-500"
                          : "border-blue-500/50"
                      }`}
                      alt={ally.championName}
                    />
                    {ally.isDead && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[9px] font-black text-red-400">
                        {Math.ceil(ally.respawnTimer)}s
                      </div>
                    )}
                    <div className="absolute -bottom-1 -left-1 bg-black/80 text-[7px] text-white px-0.5 rounded border border-white/10">
                      {ally.level}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-0.5">
                    <div className="text-[8px] text-gray-400 truncate w-full">
                      {ally.summonerName}
                    </div>
                    {/* HP Bar */}
                    <div className="h-1.5 w-full bg-gray-900 rounded-full overflow-hidden border border-white/5">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${hpPercent}%` }}
                      />
                    </div>
                    {/* MP Bar */}
                    <div className="h-1 w-full bg-gray-900 rounded-full overflow-hidden border border-white/5">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${mpPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Cooldowns Row */}
                <div className="flex items-center justify-between gap-1 mt-1">
                  {/* Ultimate (R) */}
                  <div
                    className={`flex items-center justify-center min-w-[30px] h-6 rounded border ${
                      ally.ultimate.cooldownSeconds > 0
                        ? "bg-amber-500/10 border-amber-500/20"
                        : "bg-emerald-500/20 border-emerald-500/40"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-black ${
                        ally.ultimate.cooldownSeconds > 0
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {ally.ultimate.abilityLevel === 0
                        ? "—"
                        : ally.ultimate.cooldownSeconds > 0
                          ? `${Math.ceil(ally.ultimate.cooldownSeconds)}s`
                          : "R"}
                    </span>
                  </div>

                  {/* Summoners */}
                  <div className="flex gap-1">
                    {ally.summonerSpells.map((spell, sIdx) => (
                      <div
                        key={sIdx}
                        className={`flex items-center justify-center min-w-[24px] h-5 rounded border ${
                          spell.cooldownSeconds > 0
                            ? "bg-red-500/10 border-red-500/20"
                            : "bg-blue-500/20 border-blue-500/40"
                        }`}
                      >
                        <span
                          className={`text-[8px] font-black ${
                            spell.cooldownSeconds > 0
                              ? "text-red-400"
                              : "text-blue-400"
                          }`}
                        >
                          {spell.cooldownSeconds > 0
                            ? `${Math.ceil(spell.cooldownSeconds)}`
                            : spell.displayName[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DraggableWidget>
  );
};
