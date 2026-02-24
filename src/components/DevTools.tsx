import { useState } from "react";
import { LivePlayer } from "./LiveMatch";
import {
  ChampSelectAction,
  ChampSelectPlayer,
  ChampSelectTimer,
} from "./ChampSelect";
import { LobbyMember } from "./Lobby";

interface DevToolsProps {
  setPhase: (phase: string) => void;
  setLivePlayers: (players: LivePlayer[]) => void;
  setChampSelectActions: (actions: ChampSelectAction[][]) => void;
  setChampSelectMyTeam: (team: ChampSelectPlayer[]) => void;
  setChampSelectTheirTeam: (team: ChampSelectPlayer[]) => void;
  setChampSelectTimer: (timer: ChampSelectTimer) => void;
  setLobbyMembers: (members: LobbyMember[]) => void;
  setMatchmakingQueueId: (id: number) => void;
  setMatchmakingEstimatedTime: (time: number) => void;
  setIsManualOverride: (override: boolean) => void;
  isManualOverride: boolean;
}

export function DevTools({
  setPhase,
  setLivePlayers,
  setChampSelectActions,
  setChampSelectMyTeam,
  setChampSelectTheirTeam,
  setChampSelectTimer,
  setLobbyMembers,
  setMatchmakingQueueId,
  setMatchmakingEstimatedTime,
  setIsManualOverride,
  isManualOverride,
}: DevToolsProps) {
  const [isOpen, setIsOpen] = useState(false);

  // --- MOCK DATA GENERATORS ---

  const toggleOverride = () => {
    setIsManualOverride(!isManualOverride);
    if (isManualOverride) {
      // Si estaba activo y lo desactivamos, volvemos a default por seguridad visual
      // aunque el backend se encargará de actualizar pronto
      setPhase("");
    }
  };

  const triggerLobby = () => {
    setIsManualOverride(true);
    setPhase("LOBBY");
    setLobbyMembers([
      {
        summonerName: "DevPlayer",
        gameName: "DevPlayer",
        tagLine: "EUW",
        summonerId: "123",
        isReady: true,
        isLeader: true,
        profileIconId: 29,
        firstPositionPreference: "MIDDLE",
        secondPositionPreference: "JUNGLE",
        summonerLevel: 450,
        rankTier: "DIAMOND",
        rankDivision: "II",
        rankWins: 145,
        rankLosses: 100,
      },
      {
        summonerName: "FriendOne",
        gameName: "AmigoUno",
        tagLine: "LAN",
        summonerId: "456",
        isReady: false,
        isLeader: false,
        profileIconId: 10,
        firstPositionPreference: "TOP",
        secondPositionPreference: "UNSELECTED",
        summonerLevel: 120,
        rankTier: "GOLD",
        rankDivision: "IV",
        rankWins: 45,
        rankLosses: 50,
      },
      {
        summonerName: "FriendTwo",
        gameName: "AmigoDos",
        tagLine: "NA",
        summonerId: "789",
        isReady: true,
        isLeader: false,
        profileIconId: 15,
        firstPositionPreference: "BOTTOM",
        secondPositionPreference: "UTILITY",
        summonerLevel: 890,
      },
    ]);
  };

  const triggerMatchmaking = () => {
    setIsManualOverride(true);
    setPhase("MATCHMAKING");
    setMatchmakingQueueId(420);
    setMatchmakingEstimatedTime(120);
  };

  const triggerReadyCheck = () => {
    setIsManualOverride(true);
    setPhase("ReadyCheck");
  };

  const triggerChampSelect = () => {
    setIsManualOverride(true);
    setPhase("CHAMPSELECT");
    setChampSelectTimer({
      phase: "PLANNING",
      isInfinite: false,
      adjustedTimeLeftInPhase: 30000,
      totalTimeInPhase: 60000,
    });
    setChampSelectMyTeam([
      {
        cellId: 0,
        summonerName: "DevPlayer",
        championId: 1,
        assignedPosition: "middle",
        team: 100,
        championPickIntent: 1,
        summonerId: "123",
      },
      {
        cellId: 1,
        summonerName: "Ally1",
        championId: 2,
        assignedPosition: "top",
        team: 100,
        championPickIntent: 2,
        summonerId: "456",
      },
      {
        cellId: 2,
        summonerName: "Ally2",
        championId: 3,
        assignedPosition: "jungle",
        team: 100,
        championPickIntent: 3,
        summonerId: "789",
      },
      {
        cellId: 3,
        summonerName: "Ally3",
        championId: 4,
        assignedPosition: "bottom",
        team: 100,
        championPickIntent: 4,
        summonerId: "101",
      },
      {
        cellId: 4,
        summonerName: "Ally4",
        championId: 5,
        assignedPosition: "utility",
        team: 100,
        championPickIntent: 5,
        summonerId: "102",
      },
    ]);
    setChampSelectTheirTeam([
      {
        cellId: 5,
        summonerName: "Enemy1",
        championId: 0,
        assignedPosition: "top",
        team: 200,
        championPickIntent: 0,
        summonerId: "201",
      },
      {
        cellId: 6,
        summonerName: "Enemy2",
        championId: 0,
        assignedPosition: "jungle",
        team: 200,
        championPickIntent: 0,
        summonerId: "202",
      },
      {
        cellId: 7,
        summonerName: "Enemy3",
        championId: 0,
        assignedPosition: "middle",
        team: 200,
        championPickIntent: 0,
        summonerId: "203",
      },
      {
        cellId: 8,
        summonerName: "Enemy4",
        championId: 0,
        assignedPosition: "bottom",
        team: 200,
        championPickIntent: 0,
        summonerId: "204",
      },
      {
        cellId: 9,
        summonerName: "Enemy5",
        championId: 0,
        assignedPosition: "utility",
        team: 200,
        championPickIntent: 0,
        summonerId: "205",
      },
    ]);
    setChampSelectActions([
      [{ actorCellId: 0, championId: 1, type: "pick", completed: true }],
      [{ actorCellId: 1, championId: 0, type: "pick", completed: false }],
    ]);
  };

  const triggerInProgress = () => {
    setIsManualOverride(true);
    setPhase("InProgress");
    const mockPlayers: LivePlayer[] = [
      {
        summonerName: "DevPlayer",
        championName: "Yasuo",
        teamId: 100,
        position: "MIDDLE",
        kills: 5,
        deaths: 2,
        assists: 3,
        creepScore: 120,
        items: [1055, 3006, 3087],
      },
      {
        summonerName: "AllyTop",
        championName: "Garen",
        teamId: 100,
        position: "TOP",
        kills: 2,
        deaths: 1,
        assists: 0,
        creepScore: 100,
        items: [1054],
      },
      {
        summonerName: "AllyJungle",
        championName: "LeeSin",
        teamId: 100,
        position: "JUNGLE",
        kills: 3,
        deaths: 3,
        assists: 5,
        creepScore: 80,
        items: [1039],
      },
      {
        summonerName: "AllyADC",
        championName: "Jinx",
        teamId: 100,
        position: "BOTTOM",
        kills: 4,
        deaths: 0,
        assists: 2,
        creepScore: 130,
        items: [1055],
      },
      {
        summonerName: "AllySupp",
        championName: "Thresh",
        teamId: 100,
        position: "UTILITY",
        kills: 0,
        deaths: 1,
        assists: 8,
        creepScore: 10,
        items: [3850],
      },
      // Enemy Team
      {
        summonerName: "EnemyTop",
        championName: "Darius",
        teamId: 200,
        position: "TOP",
        kills: 1,
        deaths: 4,
        assists: 1,
        creepScore: 90,
        items: [1054],
      },
      {
        summonerName: "EnemyJungle",
        championName: "Elise",
        teamId: 200,
        position: "JUNGLE",
        kills: 4,
        deaths: 2,
        assists: 2,
        creepScore: 85,
        items: [1039],
      },
      {
        summonerName: "EnemyMid",
        championName: "Zed",
        teamId: 200,
        position: "MIDDLE",
        kills: 6,
        deaths: 3,
        assists: 1,
        creepScore: 110,
        items: [1055],
      },
      {
        summonerName: "EnemyADC",
        championName: "Ezreal",
        teamId: 200,
        position: "BOTTOM",
        kills: 2,
        deaths: 2,
        assists: 3,
        creepScore: 125,
        items: [1055],
      },
      {
        summonerName: "EnemySupp",
        championName: "Karma",
        teamId: 200,
        position: "UTILITY",
        kills: 1,
        deaths: 2,
        assists: 5,
        creepScore: 15,
        items: [3850],
      },
    ];
    setLivePlayers(mockPlayers);
  };

  const triggerWaitingStats = () => {
    setIsManualOverride(true);
    setPhase("WaitingForStats");
  };

  const triggerEndOfGame = () => {
    setIsManualOverride(true);
    setPhase("EndOfGame");
  };

  const triggerDefault = () => {
    setIsManualOverride(false);
    setPhase("");
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 bg-indigo-600 text-white p-3 rounded-full shadow-lg hover:bg-indigo-700 transition-all hover:scale-110"
        title="Open DevTools"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
          />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed top-20 right-4 z-50 w-64 bg-[#111] border border-white/10 rounded-xl shadow-2xl p-4 animate-in slide-in-from-right duration-200">
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">
          Dev Emulator
        </h2>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-400 hover:text-white"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      <div className="space-y-2 max-h-[70vh] overflow-y-auto custom-scrollbar">
        {/* Sync Control */}
        <div className="mb-4 pb-2 border-b border-white/10">
          <button
            onClick={toggleOverride}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
              isManualOverride
                ? "bg-red-500/20 text-red-300 border border-red-500/30"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
            }`}
          >
            <span className="text-xs font-bold uppercase">
              {isManualOverride ? "Sincronización: OFF" : "Sincronización: ON"}
            </span>
            <div
              className={`w-2 h-2 rounded-full ${
                isManualOverride ? "bg-red-500" : "bg-emerald-500 animate-pulse"
              }`}
            ></div>
          </button>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-gray-500">
            Global States
          </p>
          <button
            onClick={triggerDefault}
            className="w-full text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-300 transition-colors"
          >
            Default (Home)
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-gray-500">
            Lobby & Matchmaking
          </p>
          <button
            onClick={triggerLobby}
            className="w-full text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-300 transition-colors"
          >
            Force Lobby
          </button>
          <button
            onClick={triggerMatchmaking}
            className="w-full text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-300 transition-colors"
          >
            Force Matchmaking
          </button>
          <button
            onClick={triggerReadyCheck}
            className="w-full text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-300 transition-colors"
          >
            Force Ready Check
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-blue-500/80">
            Champion Select
          </p>
          <button
            onClick={triggerChampSelect}
            className="w-full text-left px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg text-xs text-blue-200 transition-colors"
          >
            Force Champ Select
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-emerald-500/80">
            In Game
          </p>
          <button
            onClick={triggerInProgress}
            className="w-full text-left px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg text-xs text-emerald-200 transition-colors"
          >
            Force Live Match
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-purple-500/80">
            Post Game
          </p>
          <button
            onClick={triggerWaitingStats}
            className="w-full text-left px-3 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg text-xs text-purple-200 transition-colors"
          >
            Waiting for Stats
          </button>
          <button
            onClick={triggerEndOfGame}
            className="w-full text-left px-3 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg text-xs text-purple-200 transition-colors"
          >
            End of Game (GG)
          </button>
        </div>
      </div>
    </div>
  );
}
