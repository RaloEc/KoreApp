import { supabase } from './supabase';

export interface RecentTeammate {
  puuid: string;
  summoner_name: string;
  riot_id_game_name: string;
  riot_id_tagline: string;
  games_together: number;
  last_seen_at: string;
}

/**
 * Busca jugadores con los que se ha jugado recientemente.
 * 
 * @param puuid - PUUID del jugador actual
 * @param limit - Número de partidas recientes a analizar (default: 500 para mayor estabilidad)
 */
export async function getRecentTeammates(puuid: string, limit: number = 500): Promise<Record<string, RecentTeammate>> {
  try {
    console.log(`📡 [getRecentTeammates] Buscando conocidos para PUUID: ${puuid} (Límite: ${limit} partidas)`);
    
    // Optimizamos usando RPC o una consulta más directa si es posible, 
    // pero para mantener compatibilidad sin crear funciones PostgreSQL nuevas,
    // usaremos una estrategia de dos pasos optimizada.
    
    // 1. Obtener los IDs de las últimas N partidas
    const { data: userMatches, error: matchesError } = await supabase
      .from('match_participants')
      .select('match_id')
      .eq('puuid', puuid)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (matchesError || !userMatches || userMatches.length === 0) {
      return {};
    }

    const matchIds = userMatches.map(m => m.match_id);

    // 2. Obtener estadísticas agrupadas de los compañeros en esas partidas
    // Nota: Supabase / PostgREST no soporta GROUP BY directamente en la sintaxis de select,
    // así que traemos los datos necesarios y agrupamos en memoria, pero con menos datos.
    const { data: participants, error: participantsError } = await supabase
      .from('match_participants')
      .select(`
        puuid,
        summoner_name,
        riot_id_game_name,
        riot_id_tagline,
        match_id,
        matches!inner (
          game_creation
        )
      `)
      .in('match_id', matchIds)
      .not('puuid', 'eq', puuid);

    if (participantsError || !participants) {
      console.error('Error fetching recent participants:', participantsError);
      return {};
    }

    const teammatesMap: Record<string, RecentTeammate> = {};

    participants.forEach((p: any) => {
      if (!p.puuid) return;

      const gameCreation = p.matches?.game_creation 
        ? new Date(Number(p.matches.game_creation)).toISOString()
        : new Date().toISOString();

      if (!teammatesMap[p.puuid]) {
        teammatesMap[p.puuid] = {
          puuid: p.puuid,
          summoner_name: p.summoner_name || '',
          riot_id_game_name: p.riot_id_game_name || '',
          riot_id_tagline: p.riot_id_tagline || '',
          games_together: 1,
          last_seen_at: gameCreation
        };
      } else {
        teammatesMap[p.puuid].games_together += 1;
        if (new Date(gameCreation) > new Date(teammatesMap[p.puuid].last_seen_at)) {
          teammatesMap[p.puuid].last_seen_at = gameCreation;
          // Actualizar nombres por si cambiaron
          if (p.summoner_name) teammatesMap[p.puuid].summoner_name = p.summoner_name;
          if (p.riot_id_game_name) teammatesMap[p.puuid].riot_id_game_name = p.riot_id_game_name;
          if (p.riot_id_tagline) teammatesMap[p.puuid].riot_id_tagline = p.riot_id_tagline;
        }
      }
    });

    return teammatesMap;
  } catch (error) {
    console.error('Error in getRecentTeammates:', error);
    return {};
  }
}

/**
 * Registra una partida y sus participantes en la base de datos si no existe.
 */
export async function recordRecentMatch(matchData: any) {
  try {
    const matchId = matchData.platformId 
      ? `${matchData.platformId}_${matchData.gameId}` 
      : `LA1_${matchData.gameId}`;

    // 1. Verificar si la partida ya existe
    const { data: existing, error: checkError } = await supabase
      .from('matches')
      .select('match_id')
      .eq('match_id', matchId)
      .maybeSingle();

    if (checkError) {
      console.error(`❌ [recordRecentMatch] Error al verificar partida ${matchId}:`, checkError);
      return false;
    }

    if (existing) {
      return true; // Ya existe, no hacemos nada
    }

    console.log(`📥 [recordRecentMatch] Sincronizando nueva partida: ${matchId}`);

    // 2. Insertar en la tabla matches
    const { error: matchInsertError } = await supabase.from('matches').insert({
      match_id: matchId,
      game_creation: matchData.gameCreation,
      game_duration: matchData.gameDuration,
      game_mode: matchData.gameMode,
      queue_id: matchData.queueId,
      full_json: { info: { participants: matchData.participants.map((p: any) => {
        const identity = matchData.participantIdentities.find((id: any) => id.participantId === p.participantId);
        return {
          ...p.stats,
          puuid: identity?.player?.puuid,
          summonerName: identity?.player?.summonerName,
          championId: p.championId,
          championName: p.championName || "Unknown",
          teamId: p.teamId
        };
      }) } }
    });

    if (matchInsertError) {
      console.error(`❌ [recordRecentMatch] Error al insertar partida ${matchId}:`, matchInsertError);
      return false;
    }

    // 3. Preparar participantes para match_participants
    const participants = matchData.participants.map((p: any) => {
      const identity = matchData.participantIdentities.find((id: any) => id.participantId === p.participantId);
      const stats = p.stats || {};
      
      return {
        match_id: matchId,
        puuid: identity?.player?.puuid,
        summoner_name: identity?.player?.summonerName,
        riot_id_game_name: identity?.player?.gameName,
        riot_id_tagline: identity?.player?.tagLine,
        champion_id: p.championId,
        win: stats.win,
        kills: stats.kills,
        deaths: stats.deaths,
        assists: stats.assists,
        total_minions_killed: stats.totalMinionsKilled || 0,
        neutral_minions_killed: stats.neutralMinionsKilled || 0,
        item0: stats.item0,
        item1: stats.item1,
        item2: stats.item2,
        item3: stats.item3,
        item4: stats.item4,
        item5: stats.item5,
        item6: stats.item6,
        summoner1_id: p.spell1Id,
        summoner2_id: p.spell2Id
      };
    }).filter((p: any) => p.puuid); // Evitar nulos

    if (participants.length === 0) return true;

    // 4. Insertar participantes
    const { error: partError } = await supabase.from('match_participants').insert(participants);

    if (partError) {
      console.error(`❌ [recordRecentMatch] Error al insertar participantes de ${matchId}:`, partError);
      return false;
    }

    console.log(`✅ [recordRecentMatch] Sincronizada partida ${matchId} con ${participants.length} participantes.`);
    return true;
  } catch (error) {
    console.error('❌ [recordRecentMatch] Error inesperado:', error);
    return false;
  }
}

