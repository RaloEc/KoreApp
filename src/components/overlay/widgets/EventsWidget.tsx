import React from "react";
import { DraggableWidget } from "../DraggableWidget";
import { GameEvent } from "../../../types/overlay";
import {
  getEventIcon,
  getEventText,
  formatTime,
} from "../../../utils/overlayUtils";

interface EventsWidgetProps {
  position: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  events: GameEvent[];
  isLocked: boolean;
  settings: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const EventsWidget: React.FC<EventsWidgetProps> = ({
  position,
  onDrag,
  events,
  isLocked,
  settings,
  updateVisibility,
}) => {
  return (
    <DraggableWidget
      id="events"
      pos={position}
      onDrag={onDrag}
      isLocked={isLocked}
      settings={settings}
      updateVisibility={updateVisibility}
    >
      <div className="bg-[#0b0b0e]/60 backdrop-blur-md rounded p-2 max-h-60 flex flex-col shadow-none overflow-hidden">
        <h4 className="text-[8px] uppercase font-bold text-gray-500 mb-1">
          Eventos
        </h4>
        <div className="space-y-0.5 overflow-y-auto no-scrollbar flex flex-col">
          {events.length > 0 ? (
            [...events].reverse().map((e, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 text-[9px] bg-white/5 rounded px-1.5 py-0.5 animate-fade-in"
              >
                <span>{getEventIcon(e)}</span>
                <div className="flex flex-col leading-none">
                  <span className="font-medium text-gray-200">
                    {getEventText(e)}
                  </span>
                  <span className="text-[7px] text-gray-500">
                    {formatTime(e.EventTime)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-[9px] text-gray-600 italic py-2 text-center">
              Esperando eventos...
            </div>
          )}
        </div>
      </div>
    </DraggableWidget>
  );
};
