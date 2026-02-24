/**
 * Ejemplo de cómo detectar si el programa KoreApp está online u offline
 * desde la página web usando Supabase Realtime.
 *
 * Copiar este código en tu componente de la web donde muestras el estado del jugador.
 */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; // Ajusta la ruta según tu proyecto

// Umbral en minutos para considerar offline
const OFFLINE_THRESHOLD_MINUTES = 2;

interface LiveGameState {
  id: string;
  updated_at: string;
  data: {
    phase?: string;
    livePlayers?: any[];
    summoner?: {
      gameName: string;
      tagLine: string;
      puuid: string;
    };
    ranked?: {
      queues: any[];
    };
    autoAcceptEnabled?: boolean;
  };
}

interface PlayerStatus {
  isOnline: boolean;
  lastSeen: Date | null;
  phase: string | null;
  data: LiveGameState["data"] | null;
  minutesSinceUpdate: number;
}

/**
 * Hook para obtener el estado en tiempo real de un jugador
 * @param puuid - El PUUID del jugador a monitorear
 */
export function usePlayerLiveStatus(puuid: string): PlayerStatus {
  const [status, setStatus] = useState<PlayerStatus>({
    isOnline: false,
    lastSeen: null,
    phase: null,
    data: null,
    minutesSinceUpdate: Infinity,
  });

  useEffect(() => {
    if (!puuid) return;

    const liveId = `live-${puuid}`;

    // Función para calcular si está online
    const calculateStatus = (record: LiveGameState | null): PlayerStatus => {
      if (!record) {
        return {
          isOnline: false,
          lastSeen: null,
          phase: null,
          data: null,
          minutesSinceUpdate: Infinity,
        };
      }

      const updatedAt = new Date(record.updated_at);
      const now = new Date();
      const diffMs = now.getTime() - updatedAt.getTime();
      const diffMinutes = diffMs / (1000 * 60);

      return {
        isOnline: diffMinutes < OFFLINE_THRESHOLD_MINUTES,
        lastSeen: updatedAt,
        phase: record.data?.phase || null,
        data: record.data,
        minutesSinceUpdate: Math.round(diffMinutes),
      };
    };

    // Fetch inicial (Snapshot de la DB)
    const fetchInitialStatus = async () => {
      const { data, error } = await supabase
        .from("live_game_states")
        .select("*")
        .eq("id", liveId)
        .maybeSingle();

      if (!error && data) {
        setStatus(calculateStatus(data as LiveGameState));
      } else {
        setStatus(calculateStatus(null));
      }
    };

    fetchInitialStatus();

    // Suscripción HÍBRIDA: Broadcast (Rápido) + Postgres (Lento/Persistente)
    const channel = supabase
      .channel(`live-status-${puuid}`)
      // A. Escuchar mensajes directos (Websocket - 1s)
      .on("broadcast", { event: "game-update" }, (payload) => {
        // payload.payload contiene el minifiedPayload que enviamos desde Tauri
        // Lo envolvemos en la estructura que espera calculateStatus o lo procesamos directo
        const mockRecord = {
          updated_at: new Date().toISOString(),
          data: payload.payload,
        } as LiveGameState;

        setStatus(calculateStatus(mockRecord));
      })
      // B. Escuchar cambios en DB (Backup - 30s)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "live_game_states",
          filter: `id=eq.${liveId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setStatus(calculateStatus(null));
          } else {
            setStatus(calculateStatus(payload.new as LiveGameState));
          }
        },
      )
      .subscribe();

    // Actualizar el estado periódicamente para detectar timeout
    const intervalId = setInterval(() => {
      setStatus((prev) => {
        if (!prev.lastSeen) return prev;

        const now = new Date();
        const diffMs = now.getTime() - prev.lastSeen.getTime();
        const diffMinutes = diffMs / (1000 * 60);

        return {
          ...prev,
          isOnline: diffMinutes < OFFLINE_THRESHOLD_MINUTES,
          minutesSinceUpdate: Math.round(diffMinutes),
        };
      });
    }, 5000); // Verificar cada 5 segundos (más frecuente para UI fluida)

    return () => {
      channel.unsubscribe();
      clearInterval(intervalId);
    };
  }, [puuid]);

  return status;
}

// ============================================================
// COMPONENTE DE EJEMPLO: Indicador de estado online/offline
// ============================================================

interface OnlineStatusIndicatorProps {
  puuid: string;
  showPhase?: boolean;
  size?: "sm" | "md" | "lg";
}

export function OnlineStatusIndicator({
  puuid,
  showPhase = true,
  size = "md",
}: OnlineStatusIndicatorProps) {
  const status = usePlayerLiveStatus(puuid);

  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  };

  const getPhaseText = (phase: string | null) => {
    if (!phase) return "Desconocido";

    const phaseMap: Record<string, string> = {
      None: "Menú Principal",
      Lobby: "En el Lobby",
      Matchmaking: "Buscando Partida",
      ReadyCheck: "¡Partida Encontrada!",
      ChampSelect: "Selección de Campeones",
      InProgress: "En Partida",
      PreEndOfGame: "Finalizando...",
      EndOfGame: "Pantalla de Resultados",
      WaitingForStats: "Esperando Estadísticas",
    };

    return phaseMap[phase] || phase;
  };

  const getPhaseColor = (phase: string | null) => {
    if (!phase) return "text-gray-400";

    switch (phase) {
      case "InProgress":
        return "text-red-400";
      case "ChampSelect":
        return "text-amber-400";
      case "Matchmaking":
      case "ReadyCheck":
        return "text-blue-400";
      default:
        return "text-gray-400";
    }
  };

  if (!status.isOnline) {
    return (
      <div className="flex items-center gap-2">
        <div className={`${sizeClasses[size]} rounded-full bg-gray-500`} />
        <span className="text-gray-500 text-sm">
          Offline
          {status.lastSeen && status.minutesSinceUpdate < 60 && (
            <span className="text-gray-600 text-xs ml-1">
              (hace {status.minutesSinceUpdate} min)
            </span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizeClasses[size]} rounded-full ${
          status.phase === "InProgress"
            ? "bg-red-500 animate-pulse"
            : "bg-emerald-500"
        }`}
      />
      <span className={`text-sm font-medium ${getPhaseColor(status.phase)}`}>
        {showPhase ? getPhaseText(status.phase) : "Online"}
      </span>
    </div>
  );
}

// ============================================================
// COMPONENTE DE EJEMPLO: Widget completo de estado de jugador
// ============================================================

interface PlayerLiveWidgetProps {
  puuid: string;
  gameName?: string;
  tagLine?: string;
}

export function PlayerLiveWidget({
  puuid,
  gameName,
  tagLine,
}: PlayerLiveWidgetProps) {
  const status = usePlayerLiveStatus(puuid);

  // Si está offline, mostrar mensaje
  if (!status.isOnline) {
    return (
      <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center">
            <span className="text-gray-500 text-lg">💤</span>
          </div>
          <div>
            <p className="text-white font-semibold">
              {gameName || "Jugador"}
              {tagLine && <span className="text-gray-500">#{tagLine}</span>}
            </p>
            <p className="text-gray-500 text-sm">
              Programa no detectado
              {status.lastSeen && (
                <span className="text-gray-600 text-xs ml-1">
                  • Última vez: {status.lastSeen.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Si está online, mostrar estado actual
  const phase = status.phase;
  const isInGame = phase === "InProgress";

  return (
    <div
      className={`border rounded-xl p-4 ${
        isInGame
          ? "bg-red-950/30 border-red-500/30"
          : "bg-emerald-950/20 border-emerald-500/20"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center ${
            isInGame ? "bg-red-500/20" : "bg-emerald-500/20"
          }`}
        >
          <span className="text-lg">
            {isInGame ? "⚔️" : phase === "ChampSelect" ? "🎯" : "🟢"}
          </span>
        </div>
        <div className="flex-1">
          <p className="text-white font-semibold">
            {gameName || status.data?.summoner?.gameName || "Jugador"}
            {(tagLine || status.data?.summoner?.tagLine) && (
              <span className="text-gray-500">
                #{tagLine || status.data?.summoner?.tagLine}
              </span>
            )}
          </p>
          <OnlineStatusIndicator puuid={puuid} size="sm" />
        </div>

        {/* Botón para ver partida en vivo si está in-game */}
        {isInGame && (
          <a
            href={`/partida-en-vivo/${puuid}`}
            className="px-3 py-1.5 bg-red-500 text-white text-xs font-bold rounded-full hover:bg-red-600 transition-colors"
          >
            Ver Partida
          </a>
        )}
      </div>
    </div>
  );
}
