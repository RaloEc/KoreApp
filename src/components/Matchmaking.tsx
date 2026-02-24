import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { LobbyMember, LobbyMemberCard } from "./Lobby";
import { usePlayerNotes } from "../hooks/usePlayerNotes";

interface MatchmakingProps {
  queueId: number;
  estimatedQueueTime?: number;
  timeInQueue: number;
  members?: LobbyMember[];
}

const QUEUE_NAMES: Record<number, string> = {
  400: "Normales Draft",
  420: "Ranked Solo/Duo",
  430: "Normales Blind",
  440: "Ranked Flex",
  450: "ARAM",
  490: "Quickplay",
  700: "Clash",
  830: "Co-op vs AI Intro",
  840: "Co-op vs AI Beginner",
  850: "Co-op vs AI Intermediate",
  900: "URF",
  1020: "One For All",
  1300: "Nexus Blitz",
  1700: "Arena",
};

export function Matchmaking({
  queueId,
  estimatedQueueTime,
  timeInQueue,
  members = [],
}: MatchmakingProps) {
  const [elapsed, setElapsed] = useState(timeInQueue);
  const [autoAccept, setAutoAccept] = useState(() => {
    const saved = localStorage.getItem("autoAcceptMatch");
    return saved === "true";
  });

  // Fetch player notes
  const puuids = members.map((m) => m.puuid);
  const { notes } = usePlayerNotes(puuids);

  const queueName = QUEUE_NAMES[queueId] || "Cola Personalizada";

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Sincronizar con el backend al cambiar o al montar
  useEffect(() => {
    invoke("toggle_auto_accept", { enabled: autoAccept }).catch(console.error);
    localStorage.setItem("autoAcceptMatch", autoAccept.toString());
  }, [autoAccept]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const estimatedMins = estimatedQueueTime
    ? Math.floor(estimatedQueueTime / 60)
    : null;

  return (
    <div className="w-full h-full relative overflow-hidden animate-fade-in">
      {/* Scrollable Container */}
      <div className="w-full h-full overflow-y-auto overflow-x-hidden custom-scrollbar">
        <div className="min-h-full flex flex-col items-center justify-center p-4">
          <div className="min-h-full flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-6xl flex flex-col items-center justify-center gap-12 animate-fade-in-up">
              {/* Top Section: Timer & Status (Compact) */}
              <div className="w-full max-w-md flex flex-col items-center gap-8">
                {/* 1. Header & Status (Unified) */}
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center gap-2 bg-cyan-950/20 px-3 py-1 rounded-full border border-cyan-500/10 backdrop-blur-xs">
                    <div className="relative w-1.5 h-1.5">
                      <div className="absolute inset-0 bg-cyan-400 rounded-full animate-ping opacity-75"></div>
                      <div className="relative w-full h-full bg-cyan-500 rounded-full"></div>
                    </div>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-cyan-400 uppercase">
                      Buscando Partida
                    </span>
                  </div>
                  <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic opacity-90">
                    {queueName}
                  </h1>
                </div>

                {/* 2. Minimal Timer Display */}
                <div className="flex flex-col items-center">
                  <div className="relative">
                    <span className="text-[10px] text-cyan-500/40 uppercase tracking-[0.4em] font-bold absolute -top-4 w-full text-center">
                      Tiempo
                    </span>
                    <div className="text-6xl font-black text-transparent bg-clip-text bg-linear-to-b from-white via-white to-white/50 tabular-nums tracking-tighter leading-none filter drop-shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                      {formatTime(elapsed)}
                    </div>
                  </div>

                  {estimatedMins !== null && (
                    <div className="mt-2 text-[10px] font-medium text-cyan-400/60 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                      Est: ~{estimatedMins}m
                    </div>
                  )}
                </div>

                {/* 3. Controls & Loader */}
                <div className="w-full max-w-xs space-y-6">
                  {/* Loader */}
                  <div className="h-px w-full bg-linear-to-r from-transparent via-cyan-900 to-transparent">
                    <div className="h-full w-1/2 bg-linear-to-r from-transparent via-cyan-400 to-transparent animate-loading-bar mx-auto opacity-50"></div>
                  </div>

                  {/* Auto Accept */}
                  <div
                    className="flex items-center justify-center gap-3 group cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
                    onClick={() => setAutoAccept(!autoAccept)}
                  >
                    <div
                      className={`w-3 h-3 rounded-full border transition-all ${
                        autoAccept
                          ? "bg-emerald-500 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                          : "border-gray-600"
                      }`}
                    ></div>
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">
                      Auto Aceptar
                    </span>
                  </div>
                </div>

                {/* Tip */}
                <div className="flex justify-center opacity-50">
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest text-center">
                    <span className="text-cyan-600 font-bold">Tip: </span>
                    Revisa tus runas
                  </p>
                </div>
              </div>

              {/* 4. Lobby Members - Prominent Display */}
              {members && members.length > 0 && (
                <div className="w-full animate-slide-up-fade">
                  <div className="flex items-center gap-4 mb-6 opacity-30">
                    <div className="h-px flex-1 bg-linear-to-r from-transparent via-white to-transparent"></div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white">
                      Escuadrón
                    </span>
                    <div className="h-px flex-1 bg-linear-to-r from-transparent via-white to-transparent"></div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 justify-center">
                    {members.map((member) => (
                      <div
                        key={member.summonerId}
                        className="transform hover:scale-105 hover:-translate-y-1 transition-all duration-300"
                      >
                        {/* Full size card */}
                        <LobbyMemberCard
                          member={member}
                          vertical={true}
                          note={member.puuid ? notes[member.puuid] : undefined}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
          @keyframes spin-slow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .animate-spin-slow {
            animation: spin-slow 8s linear infinite;
          }
          @keyframes loading-bar {
            0% { transform: translateX(-100%); width: 20%; }
            50% { width: 40%; }
            100% { transform: translateX(400%); width: 20%; }
          }
          .animate-loading-bar {
            animation: loading-bar 2s ease-in-out infinite;
          }
          /* Custom Scrollbar for this container */
          .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.2);
          }
        `}</style>
    </div>
  );
}
