import { useMemo, useRef, useState } from "react";

// ============ TIPOS E INTERFACES ============
interface BuildTimelineProps {
  timeline: any;
  participantId: number;
  gameVersion?: string;
}

interface ItemEvent {
  type: "ITEM_PURCHASED";
  participantId: number;
  itemId: number;
  timestamp: number;
}

// ============ FUNCIONES AUXILIARES ============
function getItemImg(itemId: number, version: string = "14.24.1"): string {
  if (itemId === 0) return "";
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

// ============ COMPONENTE PRINCIPAL ============
export function BuildTimeline({
  timeline,
  participantId,
  gameVersion = "14.24.1",
}: BuildTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredEvent, setHoveredEvent] = useState<string | null>(null);

  // 1. Procesar eventos de compra
  const buildGroups = useMemo(() => {
    if (!timeline || !timeline.info || !timeline.info.frames) return [];

    const groups: Record<number, any[]> = {};

    timeline.info.frames.forEach((frame: any) => {
      frame.events.forEach((event: any) => {
        if (
          event.type === "ITEM_PURCHASED" &&
          event.participantId === participantId
        ) {
          const minute = Math.floor(event.timestamp / 60000);
          if (!groups[minute]) {
            groups[minute] = [];
          }
          groups[minute].push(event);
        }
      });
    });

    return Object.entries(groups)
      .map(([minute, events]) => ({
        minute: parseInt(minute),
        events,
      }))
      .sort((a, b) => a.minute - b.minute);
  }, [timeline, participantId]);

  if (!buildGroups.length) return null;

  return (
    <div className="bg-white/3 border border-white/10 rounded-xl overflow-hidden w-full select-none">
      {/* Estilos personalizados para scrollbar dentro del componente */}
      <style>{`
        .timeline-scroll::-webkit-scrollbar {
          height: 6px;
        }
        .timeline-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .timeline-scroll::-webkit-scrollbar-thumb {
          background-color: rgba(148, 163, 184, 0.4);
          border-radius: 20px;
        }
        .timeline-scroll::-webkit-scrollbar-thumb:hover {
          background-color: rgba(148, 163, 184, 0.6);
        }
      `}</style>

      {/* Header */}
      <div className="p-4 px-6 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-emerald-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
            />
          </svg>
          <h3 className="text-lg font-bold text-gray-200">Ruta de Armado</h3>
        </div>
        <div className="text-xs text-gray-500 flex items-center gap-1 bg-white/5 px-3 py-1.5 rounded-full">
          <svg
            className="w-3 h-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>Desliza para ver más</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-0">
        <div
          ref={scrollRef}
          className="w-full overflow-x-auto overflow-y-hidden timeline-scroll pb-6 pt-10 px-8"
        >
          <div className="flex items-end gap-12 min-w-max h-80 relative ml-4">
            {/* Línea horizontal */}
            <div className="absolute bottom-[32px] left-0 right-0 h-0.5 bg-white/10" />

            {buildGroups.map((group) => (
              <div
                key={group.minute}
                className="flex flex-col items-center relative"
              >
                {/* Stack de ítems (invertido: últimos items arriba) */}
                <div className="flex flex-col-reverse gap-3 mb-10 p-2.5 rounded-2xl bg-white/2 border border-white/5 backdrop-blur-sm shadow-sm transition-transform hover:-translate-y-2 group/stack">
                  {group.events.map((event: ItemEvent, idx: number) => {
                    const uniqueKey = `${group.minute}-${idx}-${event.itemId}`;
                    const isHovered = hoveredEvent === uniqueKey;

                    return (
                      <div
                        key={idx}
                        className="relative"
                        onMouseEnter={() => setHoveredEvent(uniqueKey)}
                        onMouseLeave={() => setHoveredEvent(null)}
                      >
                        <div className="w-12 h-12 shrink-0 bg-[#0f172a] rounded-xl overflow-hidden border-2 border-white/10 hover:border-emerald-500 transition-all cursor-pointer relative shadow-md group-hover/stack:shadow-lg">
                          <img
                            src={getItemImg(event.itemId, gameVersion)}
                            alt={`Item ${event.itemId}`}
                            className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                          />
                        </div>

                        {/* Custom Simple Tooltip */}
                        {isHovered && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 border border-white/10 text-white text-[11px] font-bold rounded whitespace-nowrap z-50">
                            Minuto {group.minute}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Conector vertical */}
                <div className="absolute bottom-[32px] w-0.5 h-6 bg-white/10" />

                {/* Punto de interacción */}
                <div className="w-5 h-5 rounded-full bg-[#09090b] border-4 border-emerald-500 shadow-sm z-10" />

                {/* Label de minuto */}
                <div className="mt-3 text-xs font-bold font-mono text-gray-500">
                  {group.minute}m
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
