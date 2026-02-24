import React from "react";
import { DraggableWidget } from "../DraggableWidget";
import { JungleTimer } from "../../../types/overlay";
import { formatTime } from "../../../utils/overlayUtils";

interface JungleTimersWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  timers: JungleTimer[];
  gameTime: number;
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const JungleTimersWidget: React.FC<JungleTimersWidgetProps> = ({
  position,
  onDrag,
  timers,
  gameTime,
  isLocked,
  settings,
  updateVisibility,
}) => {
  if (!timers || timers.length === 0) return null;

  return (
    <DraggableWidget
      id="timers"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      <div className="bg-[#0b0b0e]/60 backdrop-blur-md rounded-none p-3 shadow-none">
        <h4 className="text-[10px] uppercase font-bold text-gray-400 mb-2">
          Objetivos
        </h4>
        <div className="space-y-1">
          {timers.map((t, i) => (
            <div
              key={i}
              className="flex items-center justify-between text-xs bg-white/5 px-2 py-1"
            >
              <span className="flex items-center gap-2">
                {t.icon.startsWith("http") ? (
                  <img
                    src={t.icon}
                    className="w-6 h-6 object-contain"
                    alt={t.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                      (
                        e.target as HTMLImageElement
                      ).nextElementSibling?.classList.remove("hidden");
                    }}
                  />
                ) : (
                  <span className="text-lg">{t.icon}</span>
                )}
                <span className={`${t.icon.startsWith("http") ? "" : ""}`}>
                  {t.name}
                </span>
              </span>
              <span className="font-mono text-amber-400">
                {formatTime(t.respawnTime - gameTime)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </DraggableWidget>
  );
};
