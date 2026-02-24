import React from "react";
import { GoldWidget } from "../widgets/GoldWidget";
import { RecentPlayersWidget } from "../widgets/RecentPlayersWidget";
import { MatchupWidget } from "../widgets/MatchupWidget";
import { JungleTimersWidget } from "../widgets/JungleTimersWidget";
import { AllyMonitorWidget } from "../widgets/AllyMonitorWidget";
import { EventsWidget } from "../widgets/EventsWidget";
import { GameEvent, JungleTimer, AllyStatus } from "../../../types/overlay";

interface OverlayInGameProps {
  isLocked: boolean;
  widgetPositions: Record<string, { x: number; y: number }>;
  updateWidgetPosition: (id: string, x: number, y: number) => void;
  isWidgetVisible: (id: string, isHotkeyPressed: boolean) => boolean;
  isHotkeyPressed: boolean;
  blueGold: number;
  redGold: number;
  userTeam: string | null;
  matchupStats: any;
  jungleTimers: JungleTimer[] | undefined;
  gameTime: number;
  alliesStatus: AllyStatus[];
  ddVersion: string;
  recentEvents: GameEvent[];
  recentPlayersInMatch: any[];
  playerNotes: Record<string, { note: string; updatedAt: string }>;
  recentTeammatesCount: number;
  widgetSettings: Record<string, { enabled: boolean; showOnHotkey: boolean }>;
  updateWidgetVisibility: (
    id: string,
    enabled: boolean,
    showOnHotkey: boolean,
  ) => void;
}

export const OverlayInGame: React.FC<OverlayInGameProps> = ({
  isLocked,
  widgetPositions,
  updateWidgetPosition,
  isWidgetVisible,
  isHotkeyPressed,
  blueGold,
  redGold,
  userTeam,
  matchupStats,
  jungleTimers,
  gameTime,
  alliesStatus,
  ddVersion,
  recentEvents,
  recentPlayersInMatch,
  playerNotes,
  recentTeammatesCount,
  widgetSettings,
  updateWidgetVisibility,
}) => {
  return (
    <div className="w-screen h-screen bg-transparent flex flex-col font-sans select-none text-white p-1 pointer-events-none relative">
      {!isLocked && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-black px-4 py-1 rounded-none text-xs font-black uppercase shadow-lg border-2 border-white animate-pulse">
          Modo Edición (F7)
        </div>
      )}

      {/* GOLD WIDGET */}
      {isWidgetVisible("gold", isHotkeyPressed) && (
        <GoldWidget
          position={widgetPositions.gold}
          onDrag={updateWidgetPosition}
          blueGold={blueGold}
          redGold={redGold}
          userTeam={userTeam}
          isLocked={isLocked}
          settings={widgetSettings.gold}
          updateVisibility={updateWidgetVisibility}
        />
      )}

      {/* RECENT PLAYERS WIDGET */}
      {isWidgetVisible("recentPlayers", isHotkeyPressed) && (
        <RecentPlayersWidget
          position={widgetPositions.recentPlayers || { x: 20, y: 460 }}
          onDrag={updateWidgetPosition}
          recentPlayers={recentPlayersInMatch}
          playerNotes={playerNotes}
          ddVersion={ddVersion}
          recentTeammatesCount={recentTeammatesCount}
          isLocked={isLocked}
          settings={widgetSettings.recentPlayers}
          updateVisibility={updateWidgetVisibility}
        />
      )}

      {/* MATCHUP WIDGET */}
      {isWidgetVisible("matchup", isHotkeyPressed) && (
        <MatchupWidget
          position={widgetPositions.matchup || { x: 20, y: 240 }}
          onDrag={updateWidgetPosition}
          stats={matchupStats}
          isLocked={isLocked}
          settings={widgetSettings.matchup}
          updateVisibility={updateWidgetVisibility}
        />
      )}

      {/* TIMERS WIDGET */}
      {jungleTimers &&
        jungleTimers.length > 0 &&
        isWidgetVisible("timers", isHotkeyPressed) && (
          <JungleTimersWidget
            position={widgetPositions.timers}
            onDrag={updateWidgetPosition}
            timers={jungleTimers}
            gameTime={gameTime}
            isLocked={isLocked}
            settings={widgetSettings.timers}
            updateVisibility={updateWidgetVisibility}
          />
        )}

      {/* ALLY TACTICAL MONITOR */}
      {alliesStatus.length > 0 &&
        isWidgetVisible("allyMonitor", isHotkeyPressed) && (
          <AllyMonitorWidget
            position={widgetPositions.allyMonitor || { x: 1600, y: 150 }}
            onDrag={updateWidgetPosition}
            allies={alliesStatus}
            ddVersion={ddVersion}
            isLocked={isLocked}
            settings={widgetSettings.allyMonitor}
            updateVisibility={updateWidgetVisibility}
          />
        )}

      {/* EVENTS WIDGET */}
      {isWidgetVisible("events", isHotkeyPressed) && (
        <EventsWidget
          position={widgetPositions.events}
          onDrag={updateWidgetPosition}
          events={recentEvents}
          isLocked={isLocked}
          settings={widgetSettings.events}
          updateVisibility={updateWidgetVisibility}
        />
      )}
    </div>
  );
};
