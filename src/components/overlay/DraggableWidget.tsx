import React, { useState, useRef, useEffect } from "react";

interface DraggableWidgetProps {
  id: string;
  pos: { x: number; y: number };
  onDrag: (id: string, x: number, y: number) => void;
  children: React.ReactNode;
  isLocked?: boolean;
  settings?: { enabled: boolean; showOnHotkey: boolean };
  updateVisibility?: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const DraggableWidget: React.FC<DraggableWidgetProps> = ({
  id,
  pos,
  onDrag,
  children,
  isLocked = true,
  settings = { enabled: true, showOnHotkey: false },
  updateVisibility,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isLocked) return;
    setIsDragging(true);
    dragStartOffset.current = {
      x: e.clientX - pos.x,
      y: e.clientY - pos.y,
    };
    e.stopPropagation();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        onDrag(
          id,
          e.clientX - dragStartOffset.current.x,
          e.clientY - dragStartOffset.current.y,
        );
      }
    };
    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, id, onDrag]);

  // Determine visibility mode string for UI
  const visibilityMode = !settings.enabled
    ? "Oculto"
    : settings.showOnHotkey
      ? "Solo Hotkey"
      : "Siempre";

  const nextMode = () => {
    if (!updateVisibility) return;
    if (settings.enabled && !settings.showOnHotkey) {
      // De Siempre a Solo Hotkey
      updateVisibility(id, true, true);
    } else if (settings.enabled && settings.showOnHotkey) {
      // De Solo Hotkey a Oculto
      updateVisibility(id, false, false);
    } else {
      // De Oculto a Siempre
      updateVisibility(id, true, false);
    }
  };

  return (
    <div
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        position: "absolute",
        width: "fit-content",
        minWidth: "150px",
      }}
      className={`relative group select-none ${
        !isLocked ? "pointer-events-auto cursor-move" : "pointer-events-none"
      } ${isDragging ? "z-50" : "z-10"}`}
      onMouseDown={handleMouseDown}
    >
      {!isLocked && (
        <div
          className={`absolute -inset-2 border-2 dashed border-amber-500/50 rounded bg-amber-500/5 z-0 pointer-events-none animate-in fade-in duration-300 ${
            isDragging ? "border-amber-400 bg-amber-500/10 shadow-xl" : ""
          }`}
        />
      )}

      {/* Visibility Control Badge */}
      {!isLocked && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            nextMode();
          }}
          className="absolute -top-6 left-0 bg-amber-500 text-black px-2 py-0.5 text-[10px] font-bold uppercase cursor-pointer hover:bg-amber-400 transition-colors shadow-lg flex items-center gap-1 z-50"
        >
          <div
            className={`w-1.5 h-1.5 rounded-full ${!settings.enabled ? "bg-red-600" : settings.showOnHotkey ? "bg-blue-600" : "bg-green-600"}`}
          />
          {visibilityMode}
        </div>
      )}

      <div className={isDragging ? "scale-[1.02] transition-transform" : ""}>
        {children}
      </div>
    </div>
  );
};
