import { useMemo } from "react";
import { OverlayProps } from "../types/overlay";
import { usePlayerNotes } from "../hooks/usePlayerNotes";

// Custom Hooks
import { useOverlaySettings } from "../hooks/overlay/useOverlaySettings";
import { useChampions } from "../hooks/overlay/useChampions";
import { useGameLogic } from "../hooks/overlay/useGameLogic";

// Views
import { OverlayChampSelect } from "./overlay/views/OverlayChampSelect";
import { OverlayLobby } from "./overlay/views/OverlayLobby";
import { OverlayInGame } from "./overlay/views/OverlayInGame";

export const Overlay: React.FC<OverlayProps> = () => {
  const {
    autoAccept,
    toggleAutoAccept,
    isLocked,
    isHotkeyPressed,
    widgetPositions,
    updateWidgetPosition,
    widgetSettings,
    updateWidgetVisibility,
    isWidgetVisible,
  } = useOverlaySettings();

  const { championMap, ddVersion } = useChampions();

  // Game Logic Hook - Handles all game events, state, and data fetching
  const {
    phase,
    profileInfo,
    lobbyMembers,
    soloStats,
    flexStats,
    soloSessionStats,
    flexSessionStats,
    streak,
    sessionDuration,
    topChampions,
    recentMatches,
    showLobbyDetail,
    setShowLobbyDetail,
    blueGold,
    redGold,
    userTeam,
    matchupStats,
    jungleTimers,
    gameTime,
    alliesStatus,
    recentEvents,
    recentPlayersInMatch,
    recentTeammatesCount,
  } = useGameLogic({ championMap });

  const isInGame = phase.toLowerCase().replace("-", "") === "inprogress";
  const isChampSelect = phase.toLowerCase() === "champselect";

  // Hook para las notas de jugadores
  const puuidsForNotes = useMemo(() => {
    const p1 = recentPlayersInMatch
      .map((p) => p.puuid)
      .filter((p): p is string => !!p);
    const p2 = lobbyMembers.map((m) => m.puuid).filter((p): p is string => !!p);
    return Array.from(new Set([...p1, ...p2]));
  }, [recentPlayersInMatch, lobbyMembers]);

  const { notes: playerNotes } = usePlayerNotes(puuidsForNotes);

  // Views Renders
  if (isChampSelect) {
    return (
      <OverlayChampSelect
        soloSessionStats={soloSessionStats}
        flexSessionStats={flexSessionStats}
        soloStats={soloStats}
        lobbyMembers={lobbyMembers}
        showLobbyDetail={showLobbyDetail}
        setShowLobbyDetail={setShowLobbyDetail}
        playerNotes={playerNotes}
        ddVersion={ddVersion}
        topChampions={topChampions}
      />
    );
  }

  if (!isInGame) {
    return (
      <OverlayLobby
        phase={phase}
        profileInfo={profileInfo}
        lobbyMembers={lobbyMembers}
        showLobbyDetail={showLobbyDetail}
        setShowLobbyDetail={setShowLobbyDetail}
        playerNotes={playerNotes}
        ddVersion={ddVersion}
        soloStats={soloStats}
        flexStats={flexStats}
        soloSessionStats={soloSessionStats}
        flexSessionStats={flexSessionStats}
        streak={streak}
        sessionDuration={sessionDuration}
        topChampions={topChampions}
        recentMatches={recentMatches}
        autoAccept={autoAccept}
        toggleAutoAccept={toggleAutoAccept}
      />
    );
  }

  return (
    <OverlayInGame
      isLocked={isLocked}
      widgetPositions={widgetPositions}
      updateWidgetPosition={updateWidgetPosition}
      isWidgetVisible={isWidgetVisible}
      isHotkeyPressed={isHotkeyPressed}
      blueGold={blueGold}
      redGold={redGold}
      userTeam={userTeam}
      matchupStats={matchupStats}
      jungleTimers={jungleTimers}
      gameTime={gameTime}
      alliesStatus={alliesStatus}
      ddVersion={ddVersion}
      recentEvents={recentEvents}
      recentPlayersInMatch={recentPlayersInMatch}
      playerNotes={playerNotes}
      recentTeammatesCount={recentTeammatesCount}
      widgetSettings={widgetSettings}
      updateWidgetVisibility={updateWidgetVisibility}
    />
  );
};
