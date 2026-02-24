import React from "react";
import { DraggableWidget } from "../DraggableWidget";

interface GoldWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  blueGold: number;
  redGold: number;
  userTeam: string | null;
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const GoldWidget: React.FC<GoldWidgetProps> = ({
  position,
  onDrag,
  blueGold,
  redGold,
  userTeam,
  isLocked,
  settings,
  updateVisibility,
}) => {
  const isUserOrder = userTeam === "ORDER" || userTeam === "100";
  const allyGold = isUserOrder ? blueGold : redGold;
  const enemyGold = isUserOrder ? redGold : blueGold;
  const gDiff = allyGold - enemyGold;

  return (
    <DraggableWidget
      id="gold"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      <div className="bg-[#0b0b0e]/60 backdrop-blur-md rounded p-2 flex flex-col shadow-none">
        <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-amber-500 mb-1">
          <span>Oro del Equipo</span>
        </div>
        <div className="flex items-center gap-4">
          <div
            className={`text-right ${
              gDiff > 0 ? "text-emerald-400" : "text-rose-400"
            } font-black text-lg w-full`}
          >
            {gDiff > 0 ? "+" : ""}
            {(gDiff / 1000).toFixed(1)}k
          </div>
        </div>
        <div className="w-full h-1 bg-gray-700 rounded-full mt-1 overflow-hidden flex">
          <div
            className="h-full bg-blue-500 transition-all duration-500"
            style={{
              width: `${(blueGold / (blueGold + redGold || 1)) * 100}%`,
            }}
          ></div>
          <div
            className="h-full bg-red-500 transition-all duration-500"
            style={{
              width: `${(redGold / (blueGold + redGold || 1)) * 100}%`,
            }}
          ></div>
        </div>
      </div>
    </DraggableWidget>
  );
};
