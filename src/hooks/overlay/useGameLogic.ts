import { useState, useRef, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { supabase } from "../../lib/supabase";
import { SessionManager } from "../../lib/sessionManager";
import {
  RankedStats,
  SeasonStats,
  SessionStats,
  GameEvent,
  JungleTimer,
  RecentMatch,
  ProfileInfo,
  ChampionStats,
  LobbyMember,
  AllyStatus,
} from "../../types/overlay";
import {
  calculateTotalLP,
  getRankValue,
  CHAMPION_NAME_FIXES,
} from "../../utils/overlayUtils";
import { recordRecentMatch, getRecentTeammates, RecentTeammate } from "../../lib/recentPlayers";

interface UseGameLogicProps {
  championMap: Record<number, string>;
}

export const useGameLogic = ({
  championMap,
}: UseGameLogicProps) => {
  // State
  const [initialSoloStats, setInitialSoloStats] = useState<RankedStats | null>(
    null,
  );
  const [initialFlexStats, setInitialFlexStats] = useState<RankedStats | null>(
    null,
  );
  const [phase, setPhase] = useState("Esperando...");
  const [puuid, setPuuid] = useState<string | null>(null);
  const [profileInfo, setProfileInfo] = useState<ProfileInfo | null>(null);
  const [userTeam, setUserTeam] = useState<string | null>(null);

  const [soloStats, setSoloStats] = useState<SeasonStats | null>(null);
  const [flexStats, setFlexStats] = useState<SeasonStats | null>(null);
  const [soloSessionStats, setSoloSessionStats] = useState<SessionStats>({
    wins: 0,
    losses: 0,
    lpChange: 0,
    sessionStart: new Date(),
  });
  const [flexSessionStats, setFlexSessionStats] = useState<SessionStats>({
    wins: 0,
    losses: 0,
    lpChange: 0,
    sessionStart: new Date(),
  });

  const [gameTime, setGameTime] = useState(0);
  const [blueGold, setBlueGold] = useState(0);
  const [redGold, setRedGold] = useState(0);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [recentEvents, setRecentEvents] = useState<GameEvent[]>([]);
  const [jungleTimers, setJungleTimers] = useState<JungleTimer[]>();
  const [alliesStatus, setAlliesStatus] = useState<AllyStatus[]>([]);

  const lastSaveRef = useRef<number>(0);
  const previousPhaseRef = useRef<string>("");
  const [streak, setStreak] = useState<{
    type: "win" | "loss" | "none";
    count: number;
  }>({ type: "none", count: 0 });
  const [sessionDuration, setSessionDuration] = useState<string>("0m");
  const [recentMatches, setRecentMatches] = useState<RecentMatch[]>([]);
  const [topChampions, setTopChampions] = useState<ChampionStats[]>([]);

  const [matchupStats, setMatchupStats] = useState<{
    opponentName: string;
    csDiff: number;
    levelDiff: number;
    myKDA: string;
    opponentKDA: string;
  } | null>(null);

  const [recentPlayersInMatch, setRecentPlayersInMatch] = useState<
    {
      puuid?: string;
      championName: string;
      summonerName: string;
      team: string;
      gamesTogether: number;
      lastSeen: string;
    }[]
  >([]);
  
  // Recent Players Map (Moved internally to avoid circular dependency)
  const [recentTeammatesMap, setRecentTeammatesMap] = useState<
      Record<string, RecentTeammate>
    >({});

  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessionMatchCount, setSessionMatchCount] = useState<number>(0);
  const [processedMatchIds, setProcessedMatchIds] = useState<Set<string>>(
    new Set(),
  );

  const [lpBeforeMatch, setLpBeforeMatch] = useState<number | null>(null);
  const [rankInfoBeforeMatch, setRankInfoBeforeMatch] = useState<{
    tier: string;
    rank: string;
  } | null>(null);

  const [lobbyMembers, setLobbyMembers] = useState<LobbyMember[]>([]);
  const [showLobbyDetail, setShowLobbyDetail] = useState(false);

  const isInGame = phase.toLowerCase().replace("-", "") === "inprogress";

  // Helper Functions (Internal)
  const saveSessionToSupabase = async (
    gameName: string,
    tagLine: string,
    _initial: RankedStats,
    current: RankedStats,
  ) => {
    const now = Date.now();
    if (now - lastSaveRef.current < 30000) return;
    lastSaveRef.current = now;

    try {
      if (currentSessionId) {
        const updatePayload: any = {
          final_wins: current.wins,
          final_losses: current.losses,
          final_lp: current.leaguePoints,
          final_tier: current.tier || "UNRANKED",
          final_rank: current.rank || "",
          session_end: new Date().toISOString(),
          last_activity: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        await supabase
          .from("ranked_session_history")
          .update(updatePayload)
          .eq("id", currentSessionId);
      } else {
        const today = new Date().toISOString().split("T")[0];
        const { data: riotAccount } = await supabase
          .from("linked_accounts_riot")
          .select("id, puuid")
          .eq("game_name", gameName)
          .eq("tag_line", tagLine)
          .maybeSingle();

        if (!riotAccount) return;

        const { data: existingSession, error: fetchError } = await supabase
          .from("ranked_session_history")
          .select("id, initial_wins, initial_losses, initial_tier")
          .eq("puuid", riotAccount.puuid)
          .eq("session_date", today)
          .maybeSingle();

        if (fetchError) return;

        if (existingSession) {
          const updatePayload: any = {
            final_wins: current.wins,
            final_losses: current.losses,
            final_lp: current.leaguePoints,
            final_tier: current.tier || "UNRANKED",
            final_rank: current.rank || "",
            session_end: new Date().toISOString(),
            last_activity: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          await supabase
            .from("ranked_session_history")
            .update(updatePayload)
            .eq("id", existingSession.id);

          setCurrentSessionId(existingSession.id);
        } else {
          console.warn("No active session found to save stats to.");
        }
      }
    } catch (error) {
      console.warn("Error saving session:", error);
    }
  };

  const saveLpChangeToMatch = async (
    matchId: string,
    myPuuid: string,
    lpChange: number,
    tier: string,
    rank: string,
  ) => {
    try {
      await supabase
        .from("match_participants")
        .update({ lp_change: lpChange, tier: tier, rank: rank })
        .eq("match_id", matchId)
        .eq("puuid", myPuuid);
    } catch (error) {
      console.error("Error saving LP:", error);
    }
  };

  // Effects
  
  // Recent Players Fetching
  useEffect(() => {
    const fetchRecentTeammates = async () => {
      if (!puuid) return;
      console.log("🔍 [RecentPlayers] Cargando conocidos para PUUID:", puuid);
      const map = await getRecentTeammates(puuid, 500);
      console.log(
        `✅ [RecentPlayers] ${Object.keys(map).length} jugadores cargados desde la base de datos.`,
      );
      setRecentTeammatesMap(map);
    };
    fetchRecentTeammates();
  }, [puuid, isInGame]); // Refresh when entering game logic

  useEffect(() => {
    const updateDuration = () => {
      const now = new Date();
      const diff = now.getTime() - soloSessionStats.sessionStart.getTime();
      const mins = Math.floor(diff / 60000);
      const hours = Math.floor(mins / 60);
      setSessionDuration(hours > 0 ? `${hours}h ${mins % 60}m` : `${mins}m`);
    };
    updateDuration();
    const interval = setInterval(updateDuration, 60000);
    return () => clearInterval(interval);
  }, [soloSessionStats.sessionStart]);

  useEffect(() => {
    const initializeSession = async () => {
      if (!profileInfo || !puuid) return;
      try {
        const { data: riotAccount } = await supabase
          .from("linked_accounts_riot")
          .select("id, puuid, lcu_puuid")
          .eq("game_name", profileInfo.gameName)
          .eq("tag_line", profileInfo.tagLine)
          .maybeSingle();
        if (!riotAccount) return;

        const targetPuuid = riotAccount.puuid || riotAccount.lcu_puuid || puuid;

        if (riotAccount.puuid && riotAccount.puuid !== puuid) {
          console.log(
            "📍 [Overlay] Resolviendo PUUID Global:",
            riotAccount.puuid,
          );
          setPuuid(riotAccount.puuid);
        }

        const session = await SessionManager.getOrCreateSession(
          targetPuuid,
          riotAccount.id,
        );
        if (session) {
          setCurrentSessionId(session.id);
          const count = await SessionManager.getSessionMatchCount(session.id);
          setSessionMatchCount(count);
          if (
            session.initial_wins > 0 ||
            session.initial_losses > 0 ||
            session.initial_tier !== "UNRANKED"
          ) {
            const reconstructedLP = calculateTotalLP(
              session.initial_tier,
              session.initial_rank,
              session.initial_lp,
            );
            setInitialSoloStats({
              wins: session.initial_wins,
              losses: session.initial_losses,
              leaguePoints: reconstructedLP,
              tier: session.initial_tier,
              rank: session.initial_rank,
              winRate: 0,
              lp: session.initial_lp
            });
            if (session.session_start) {
              const start = new Date(session.session_start);
              setSoloSessionStats((prev) => ({ ...prev, sessionStart: start }));
              setFlexSessionStats((prev) => ({ ...prev, sessionStart: start }));
            }
          }
        }
      } catch (error) {
        console.error("Session init error:", error);
      }
    };
    initializeSession();
  }, [profileInfo, puuid]);

  useEffect(() => {
    const unlisten = listen<any>("game-update", (event) => {
      const payload = event.payload;
      if (payload.phase) {
        const newPhase = payload.phase;
        const prevPhase = previousPhaseRef.current;
        if (newPhase === "ChampSelect" && prevPhase !== "ChampSelect") {
          setBlueGold(0);
          setRedGold(0);
          setEvents([]);
          setRecentEvents([]);
          setGameTime(0);
          setUserTeam(null);
          if (soloStats?.lp !== undefined) {
            setLpBeforeMatch(soloStats.lp);
            setRankInfoBeforeMatch({
              tier: soloStats.tier,
              rank: soloStats.rank,
            });
          }
        }
        if (newPhase === "EndOfGame" && prevPhase !== "EndOfGame") {
          setTimeout(async () => {
            let lpChange: number | null = null;
            if (payload.lpChangeNotification)
              lpChange = payload.lpChangeNotification;
            else if (lpBeforeMatch !== null && soloStats?.lp !== undefined)
              lpChange = soloStats.lp - lpBeforeMatch;
            if (lpChange !== null && puuid && soloStats) {
              const { data: m } = await supabase
                .from("match_participants")
                .select("match_id")
                .eq("puuid", puuid)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();
              if (m)
                await saveLpChangeToMatch(
                  m.match_id,
                  puuid,
                  lpChange,
                  soloStats.tier,
                  soloStats.rank,
                );
            }
            if (rankInfoBeforeMatch && soloStats) {
              const oldVal = getRankValue(
                rankInfoBeforeMatch.tier,
                rankInfoBeforeMatch.rank,
              );
              const newVal = getRankValue(soloStats.tier, soloStats.rank);
              if (newVal > oldVal) console.log("🎉 ASCENSO");
              else if (newVal < oldVal) console.log("📉 DESCENSO");
            }
            setLpBeforeMatch(null);
            setRankInfoBeforeMatch(null);
          }, 4000);
        }
        previousPhaseRef.current = newPhase;
        setPhase(newPhase);
        console.log("🎮 [Overlay] Phase updated:", newPhase);
      }
      if (payload.summoner) {
        if (payload.summoner.puuid && !puuid) setPuuid(payload.summoner.puuid);
        if (payload.summoner.gameName)
          setProfileInfo({
            displayName: payload.summoner.displayName,
            gameName: payload.summoner.gameName,
            tagLine: payload.summoner.tagLine,
          });
      }
      if (payload.ranked && payload.ranked.queues) {
        const soloQ = payload.ranked.queues.find(
          (q: any) => q.queueType === "RANKED_SOLO_5x5",
        );
        if (soloQ) {
          const currentTotalLP = calculateTotalLP(
            soloQ.tier,
            soloQ.division,
            soloQ.leaguePoints,
          );
          const stats: RankedStats = {
            wins: soloQ.wins,
            losses: soloQ.losses,
            leaguePoints: currentTotalLP,
            tier: soloQ.tier,
            rank: soloQ.division,
            winRate: soloQ.wins + soloQ.losses > 0
                ? Math.round((soloQ.wins / (soloQ.wins + soloQ.losses)) * 100)
                : 0,
            lp: soloQ.leaguePoints
          };
          setSoloStats({
            ...stats,
            lp: soloQ.leaguePoints,
            tier: soloQ.tier || "UNRANKED",
            rank: soloQ.division || "",
          });
          if (!initialSoloStats) setInitialSoloStats(stats);
          else
            setSoloSessionStats((prev) => ({
              ...prev,
              wins: stats.wins - initialSoloStats.wins,
              losses: stats.losses - initialSoloStats.losses,
              lpChange: stats.leaguePoints - initialSoloStats.leaguePoints,
            }));
          if (profileInfo && initialSoloStats)
            saveSessionToSupabase(
              profileInfo.gameName,
              profileInfo.tagLine,
              initialSoloStats,
              stats,
            );
        }
        const flexQ = payload.ranked.queues.find(
          (q: any) => q.queueType === "RANKED_FLEX_SR",
        );
        if (flexQ) {
          const currentTotalLP = calculateTotalLP(
            flexQ.tier,
            flexQ.division,
            flexQ.leaguePoints,
          );
          const stats: RankedStats = {
            wins: flexQ.wins,
            losses: flexQ.losses,
            leaguePoints: currentTotalLP,
            tier: flexQ.tier,
            rank: flexQ.division,
            winRate: flexQ.wins + flexQ.losses > 0
                ? Math.round((flexQ.wins / (flexQ.wins + flexQ.losses)) * 100)
                : 0,
            lp: flexQ.leaguePoints
          };
          setFlexStats({
            ...stats,
            lp: flexQ.leaguePoints,
            tier: flexQ.tier || "UNRANKED",
            rank: flexQ.division || "",
          });
          if (!initialFlexStats) setInitialFlexStats(stats);
          else
            setFlexSessionStats((prev) => ({
              ...prev,
              wins: stats.wins - initialFlexStats.wins,
              losses: stats.losses - initialFlexStats.losses,
              lpChange: stats.leaguePoints - initialFlexStats.leaguePoints,
            }));
        }
      }
      if (payload.matchHistory?.games?.games) {
        const games = payload.matchHistory.games.games;
        const myPuuid = payload.summoner?.puuid || puuid;
        if (games.length > 0 && myPuuid) {
          let sType: "win" | "loss" | "none" = "none",
            sCount = 0,
            sActive = true;
          const matches: RecentMatch[] = [];
          for (const game of games) {
            const myId = game.participantIdentities?.find(
              (id: any) => id.player?.puuid === myPuuid,
            );
            if (!myId) continue;
            const p = game.participants?.find(
              (part: any) => part.participantId === myId.participantId,
            );
            if (!p) continue;
            const won = p.stats?.win;
            if (sActive) {
              if (sCount === 0) {
                sType = won ? "win" : "loss";
                sCount = 1;
              } else if ((sType === "win" && won) || (sType === "loss" && !won))
                sCount++;
              else sActive = false;
            }
            if (matches.length < 5)
              matches.push({
                win: won,
                championId: p.championId,
                championName: championMap[p.championId] || "Unknown",
                games: 1,
                kills: p.stats.kills,
                deaths: p.stats.deaths,
                assists: p.stats.assists,
                cs:
                  (p.stats.totalMinionsKilled || 0) +
                  (p.stats.neutralMinionsKilled || 0),
                items: [
                  p.stats.item0,
                  p.stats.item1,
                  p.stats.item2,
                  p.stats.item3,
                  p.stats.item4,
                  p.stats.item5,
                ].filter((id: number) => id > 0),
                spell1Id: p.spell1Id,
                spell2Id: p.spell2Id,
                perkPrimaryStyle: p.stats.perkPrimaryStyle,
                perkSubStyle: p.stats.perkSubStyle,
                gameMode: game.gameMode,
                gameDuration: game.gameDuration,
                matchId: game.platformId
                  ? `${game.platformId}_${game.gameId}`
                  : `LA1_${game.gameId}`,
              });
          }
          setStreak({ type: sType, count: sCount });
          setRecentMatches(matches);
          const champs: Record<number, ChampionStats> = {};
          for (const g of games) {
            const myId = g.participantIdentities?.find(
              (id: any) => id.player?.puuid === myPuuid,
            );
            if (!myId) continue;
            const p = g.participants?.find(
              (part: any) => part.participantId === myId.participantId,
            );
            if (!p) continue;
            const cId = p.championId;
            if (!champs[cId])
              champs[cId] = {
                championId: cId,
                championName: championMap[cId] || "Unknown",
                games: 0,
                wins: 0,
                kills: 0,
                deaths: 0,
                assists: 0,
              };
            champs[cId].games++;
            if (p.stats.win) champs[cId].wins++;
            champs[cId].kills += p.stats.kills;
            champs[cId].deaths += p.stats.deaths;
            champs[cId].assists += p.stats.assists;
          }
          setTopChampions(
            Object.values(champs)
              .sort((a, b) => b.games - a.games)
              .slice(0, 3),
          );
          (async () => {
            if (currentSessionId) {
              for (let i = 0; i < Math.min(games.length, 10); i++) {
                const matchId = games[i].platformId
                  ? `${games[i].platformId}_${games[i].gameId}`
                  : `LA1_${games[i].gameId}`;
                if (processedMatchIds.has(matchId)) continue;
                if (
                  await SessionManager.isMatchInSession(
                    currentSessionId,
                    matchId,
                  )
                ) {
                  setProcessedMatchIds((prev) => new Set(prev).add(matchId));
                  continue;
                }
                // Sincronizar detalles de la partida y participantes a la DB global
                await recordRecentMatch(games[i]);

                const saved = await SessionManager.saveMatchToSession(
                  currentSessionId,
                  matchId,
                  sessionMatchCount + (Math.min(games.length, 10) - i),
                );
                if (saved) {
                  setProcessedMatchIds((prev) => new Set(prev).add(matchId));
                  setSessionMatchCount((prev) => prev + 1);
                  await SessionManager.updateSessionActivity(currentSessionId);
                }
              }
            }
          })();
        }
      }
      if (payload.liveData) {
        if (payload.liveData.gameData?.gameTime)
          setGameTime(payload.liveData.gameData.gameTime);

        let activePlayerPart: any = null;
        if (payload.liveData.activePlayer && payload.liveData.allPlayers) {
          const activeName =
            payload.liveData.activePlayer.summonerName?.toLowerCase();
          const activeRiotId =
            payload.liveData.activePlayer.riotId?.toLowerCase();

          activePlayerPart = payload.liveData.allPlayers.find((p: any) => {
            const pName = p.summonerName?.toLowerCase();
            const pRiotId = p.riotId?.toLowerCase();
            return (
              (activeName && pName === activeName) ||
              (activeRiotId && pRiotId === activeRiotId)
            );
          });

          if (activePlayerPart) {
            if (!userTeam) setUserTeam(String(activePlayerPart.team));

            const allies = payload.liveData.allPlayers
              .filter((p: any) => {
                const isSameTeam =
                  String(p.team) === String(activePlayerPart.team);
                const isNotMe =
                  p.summonerName?.toLowerCase() !==
                    activePlayerPart.summonerName?.toLowerCase() &&
                  p.riotId?.toLowerCase() !==
                    activePlayerPart.riotId?.toLowerCase();
                return isSameTeam && isNotMe;
              })
              .map((p: any) => {
                const rawName = (p.championName || "")
                  .toLowerCase()
                  .replace(/[^a-z0-9]/g, "");
                const fixedName =
                  CHAMPION_NAME_FIXES[rawName] || p.championName;

                return {
                  summonerName: p.riotId || p.summonerName || "Aliado",
                  championName: fixedName,
                  level: p.level,
                  currentHealth: p.healthNow,
                  maxHealth: p.healthMax,
                  currentMana: p.resourceNow,
                  maxMana: p.resourceMax,
                  isDead: p.isDead,
                  respawnTimer: p.respawnTimer,
                  team: String(p.team),
                  ultimate: {
                    displayName: p.abilities?.R?.displayName || "Unknown",
                    cooldownSeconds: p.abilities?.R?.cooldownSeconds || 0,
                    abilityLevel: p.abilities?.R?.abilityLevel || 0,
                  },
                  summonerSpells: [
                    {
                      displayName:
                        p.summonerSpells?.summonerSpellOne?.displayName || "S1",
                      cooldownSeconds:
                        p.summonerSpells?.summonerSpellOne?.cooldownSeconds ||
                        0,
                    },
                    {
                      displayName:
                        p.summonerSpells?.summonerSpellTwo?.displayName || "S2",
                      cooldownSeconds:
                        p.summonerSpells?.summonerSpellTwo?.cooldownSeconds ||
                        0,
                    },
                  ],
                };
              });

            setAlliesStatus(allies);
          }
        }

        if (payload.liveData.allPlayers) {
          let bT = 0,
            rT = 0;

          // MATCHUP LOGIC
          if (activePlayerPart && activePlayerPart.position) {
            const myPos = (activePlayerPart.position || "").toUpperCase();
            const myTeam = activePlayerPart.team;

            const opponent = payload.liveData.allPlayers.find(
              (p: any) =>
                String(p.team) !== String(myTeam) &&
                (p.position || "").toUpperCase() === myPos,
            );

            if (opponent) {
              const myScores = activePlayerPart.scores || {};
              const oppScores = opponent.scores || {};
              const myCS = myScores.creepScore || 0;
              const oppCS = oppScores.creepScore || 0;
              const myLvl = activePlayerPart.level || 1;
              const oppLvl = opponent.level || 1;

              setMatchupStats({
                opponentName:
                  opponent.riotId ||
                  opponent.summonerName ||
                  opponent.championName,
                csDiff: myCS - oppCS,
                levelDiff: myLvl - oppLvl,
                myKDA: `${myScores.kills || 0}/${myScores.deaths || 0}/${myScores.assists || 0}`,
                opponentKDA: `${oppScores.kills || 0}/${oppScores.deaths || 0}/${oppScores.assists || 0}`,
              });
            }
          }

          payload.liveData.allPlayers.forEach((p: any) => {
            const g =
              p.items?.reduce(
                (acc: number, item: any) =>
                  acc + (item.price || 0) * (item.count || 1),
                0,
              ) || 0;
            if (p.team === "ORDER" || p.team === "100" || p.team === 100)
              bT += g;
            else rT += g;
          });
          setBlueGold(bT);
          setRedGold(rT);

          // Detect Recent Players in Match
          if (Object.keys(recentTeammatesMap).length > 0) {
            const detectedValues: any[] = [];

            // Map Summoner Name -> PUUID for precise matching
            const puuidMap: Record<string, string> = {};
            if (payload.gameData?.gameData) {
              const gd = payload.gameData.gameData;
              [...(gd.teamOne || []), ...(gd.teamTwo || [])].forEach(
                (part: any) => {
                  if (part.summonerName && part.puuid)
                    puuidMap[part.summonerName] = part.puuid;
                },
              );
            }

            payload.liveData.allPlayers.forEach((p: any) => {
              const pName = p.summonerName;
              const pRiotId = p.riotId;
              const pPuuid = puuidMap[pName];

              let match = pPuuid ? recentTeammatesMap[pPuuid] : null;
              if (!match) {
                match =
                  Object.values(recentTeammatesMap).find((recent) => {
                    if (pRiotId && recent.riot_id_game_name) {
                      const recentFull = `${recent.riot_id_game_name}#${recent.riot_id_tagline}`;
                      if (recentFull.toLowerCase() === pRiotId.toLowerCase())
                        return true;
                    }
                    if (pName && recent.summoner_name) {
                      if (
                        recent.summoner_name.toLowerCase() ===
                        pName.toLowerCase()
                      )
                        return true;
                    }
                    return false;
                  }) || null;
              }

              if (match) {
                detectedValues.push({
                  puuid: match.puuid,
                  championName: p.championName,
                  summonerName: p.riotId || p.summonerName,
                  team:
                    p.team === "ORDER" || p.team === "100" || p.team === 100
                      ? "BLUE"
                      : "RED",
                  gamesTogether: match.games_together,
                  lastSeen: match.last_seen_at,
                });
              }
            });
            setRecentPlayersInMatch(detectedValues);
          }
        }

        if (payload.liveData.events?.Events) {
          setEvents(payload.liveData.events.Events);
          setRecentEvents(payload.liveData.events.Events.slice(-10));
        }
      }

      // Capture Lobby Data
      if (payload.lobby) {
        const lobby = payload.lobby;
        if (lobby.members) {
          const mapped = lobby.members.map((m: any) => {
            const isMe =
              payload.summoner &&
              (m.summonerId === payload.summoner.summonerId ||
                m.puuid === payload.summoner.puuid);

            if (isMe) {
              return {
                ...m,
                summonerName:
                  payload.summoner.gameName ||
                  payload.summoner.displayName ||
                  m.summonerName,
                gameName: payload.summoner.gameName,
                tagLine: payload.summoner.tagLine,
                profileIconId:
                  payload.summoner.profileIconId || m.summonerIconId,
              };
            }

            return {
              ...m,
              summonerName:
                m.summonerName || m.summonerInternalName || "Invocador",
              profileIconId: m.summonerIconId,
              playedTogetherCount:
                m.puuid && recentTeammatesMap[m.puuid]
                  ? recentTeammatesMap[m.puuid].games_together
                  : 0,
              lastPlayedDate:
                m.puuid && recentTeammatesMap[m.puuid]
                  ? recentTeammatesMap[m.puuid].last_seen_at
                  : undefined,
            };
          });
          setLobbyMembers(mapped);
        }
      }
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, [championMap, currentSessionId, processedMatchIds, recentTeammatesMap]);

  // Jungle Timers Logic
  useEffect(() => {
    const timers: JungleTimer[] = [];

    // 1. Detectar si ya ocurrieron eventos para no duplicar timers iniciales
    const hasDragonKill = events.some((e) => e.EventName === "DragonKill");
    const hasHeraldKill = events.some((e) => e.EventName === "HeraldKill");
    const hasBaronKill = events.some((e) => e.EventName === "BaronKill");

    // 2. Agregar Timers Iniciales (Si no han muerto nunca)
    if (!hasDragonKill) {
      timers.push({
        name: "Dragón",
        respawnTime: 300, // 5:00
        icon: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/dragon-100.png",
        side: "neutral",
      });
    }
    if (!hasHeraldKill) {
      timers.push({
        name: "Heraldo",
        respawnTime: 840, // 14:00
        icon: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/herald-100.png",
        side: "neutral",
      });
    }
    if (!hasBaronKill) {
      timers.push({
        name: "Barón",
        respawnTime: 1200, // 20:00
        icon: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/baron-100.png",
        side: "neutral",
      });
    }

    // 3. Procesar Eventos (Respawns)
    events.forEach((e) => {
      if (e.EventName === "DragonKill") {
        const type = e.DragonType?.toLowerCase() || "";
        let iconFile = "dragon-100.png"; // Default / Hextech / Chemtech fallback
        let displayName = "Dragón";
        let respawnOffset = 300; // 5 minutos por defecto (Elementales)

        if (type === "air" || type === "cloud") {
          iconFile = "air-100.png";
          displayName = "Nube";
        } else if (type === "earth" || type === "mountain") {
          iconFile = "earth-100.png";
          displayName = "Montaña";
        } else if (type === "fire" || type === "infernal") {
          iconFile = "fire-100.png";
          displayName = "Infernal";
        } else if (type === "water" || type === "ocean") {
          iconFile = "water-100.png";
          displayName = "Océano";
        } else if (type === "elder") {
          iconFile = "elder-100.png";
          displayName = "Anciano";
          respawnOffset = 360; // 6 minutos para Elder
        } else if (type === "hextech") {
          displayName = "Hextech";
        } else if (type === "chemtech") {
          displayName = "Quimtech";
        }

        timers.push({
          name: displayName,
          respawnTime: e.EventTime + respawnOffset,
          icon: `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/${iconFile}`,
          side: "neutral",
        });
      } else if (e.EventName === "BaronKill") {
        timers.push({
          name: "Barón",
          respawnTime: e.EventTime + 360, // 6 minutos
          icon: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/baron-100.png",
          side: "neutral",
        });
      } else if (e.EventName === "InhibKilled") {
        timers.push({
          name: "Inhibidor",
          respawnTime: e.EventTime + 300, // 5 minutos
          icon: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-match-history/global/default/inhibitor-100.png",
          side: "neutral",
        });
      }
      // NOTA: Heraldo NO respawnea después de morir (solo aparece a los 14:00 una vez)
    });

    // 4. Ordenar por tiempo restante
    timers.sort((a, b) => a.respawnTime - b.respawnTime);

    setJungleTimers(timers.filter((t) => t.respawnTime > gameTime));
  }, [events, gameTime]);

  return {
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
    recentTeammatesCount: Object.keys(recentTeammatesMap).length
  };
};
