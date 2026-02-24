import { supabase } from './supabase';

/**
 * Tipos para el sistema de sesiones
 */
export interface SessionStats {
  total_sessions: number;
  total_matches: number;
  total_wins: number;
  total_losses: number;
  total_lp_change: number;
  avg_lp_per_session: number;
  avg_matches_per_session: number;
  win_rate: number;
  best_session_lp: number;
  worst_session_lp: number;
}

export interface SessionHistory {
  session_id: string;
  session_date: string;
  session_wins: number;
  session_losses: number;
  lp_change: number;
  initial_tier: string;
  final_tier: string;
  session_duration: string;
  matches: Array<{
    match_id: string;
    match_order: number;
    played_at: string;
  }>;
}

export interface SessionMatch {
  match_order: number;
  played_at: string;
  match_id: string;
  game_mode: string;
  game_duration: number;
  champion_name: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  items: number[];
}

/**
 * Clase para gestionar sesiones de ranked
 */
export class SessionManager {
  /**
   * Obtiene la sesión del día actual (solo lectura)
   */
  static async getCurrentSession(puuid: string) {
    const today = new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabase
      .from('ranked_session_history')
      .select('*')
      .eq('puuid', puuid)
      .eq('session_date', today)
      .maybeSingle();
      
    if (error) {
      console.error('Error fetching current session:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Obtiene o crea una sesión basada en inactividad
   * Si no existe una sesión activa, la crea con valores iniciales
   * 
   * @param puuid - PUUID del jugador
   * @param riotAccountId - ID de la cuenta Riot
   * @param inactivityThresholdHours - Horas de inactividad para considerar sesión terminada (default: 3)
   */
  static async getOrCreateSession(
    puuid: string, 
    riotAccountId: string,
    inactivityThresholdHours: number = 3
  ) {
    try {
      // 1. Buscar sesión activa reciente (menos de X horas de inactividad)
      const thresholdDate = new Date();
      thresholdDate.setHours(thresholdDate.getHours() - inactivityThresholdHours);

      const { data: activeSessions, error: searchError } = await supabase
        .from('ranked_session_history')
        .select('*')
        .eq('puuid', puuid)
        .eq('is_active', true)
        .gte('last_activity', thresholdDate.toISOString())
        .order('last_activity', { ascending: false })
        .limit(1);

      if (searchError) {
        console.error('Error buscando sesión activa:', searchError);
      }

      // 2. Si existe una sesión activa, retornarla
      if (activeSessions && activeSessions.length > 0) {
        const session = activeSessions[0];
        const minutesInactive = Math.floor(
          (Date.now() - new Date(session.last_activity).getTime()) / 60000
        );
        
        console.log(
          `✅ Sesión activa encontrada: ${session.id} (Inactiva por ${minutesInactive} minutos)`
        );
        
        return session;
      }

      // 3. Cerrar sesiones antiguas del usuario (marcar como inactivas)
      await supabase
        .from('ranked_session_history')
        .update({ 
          is_active: false,
          session_end: new Date().toISOString()
        })
        .eq('puuid', puuid)
        .eq('is_active', true);

      // 4. Crear nueva sesión
      const now = new Date().toISOString();
      const { data: newSession, error: createError } = await supabase
        .from('ranked_session_history')
        .insert({
          riot_account_id: riotAccountId,
          puuid: puuid,
          session_date: new Date().toISOString().split('T')[0], // Mantener por compatibilidad
          initial_wins: 0,
          initial_losses: 0,
          initial_lp: 0,
          initial_tier: 'UNRANKED',
          initial_rank: '',
          final_wins: 0,
          final_losses: 0,
          final_lp: 0,
          final_tier: 'UNRANKED',
          final_rank: '',
          session_start: now,
          last_activity: now,
          is_active: true,
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creando nueva sesión:', createError);
        return null;
      }

      console.log(
        `🆕 Nueva sesión creada: ${newSession.id} (Umbral de inactividad: ${inactivityThresholdHours}h)`
      );
      
      return newSession;
    } catch (error) {
      console.error('Error en getOrCreateSession:', error);
      return null;
    }
  }

  /**
   * Actualiza la última actividad de una sesión
   */
  static async updateSessionActivity(sessionId: string) {
    const { error } = await supabase
      .from('ranked_session_history')
      .update({ 
        last_activity: new Date().toISOString() 
      })
      .eq('id', sessionId);

    if (error) {
      console.error('Error actualizando actividad de sesión:', error);
    }
  }

  /**
   * Cierra una sesión manualmente (marca como inactiva)
   */
  static async closeSession(sessionId: string) {
    const { error } = await supabase
      .from('ranked_session_history')
      .update({ 
        is_active: false,
        session_end: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      console.error('Error cerrando sesión:', error);
      return false;
    }

    console.log(`🔒 Sesión cerrada: ${sessionId}`);
    return true;
  }

  /**
   * Guarda una partida en la sesión actual
   */
  static async saveMatchToSession(
    sessionId: string,
    matchId: string,
    matchOrder: number
  ) {
    const { data, error } = await supabase
      .from('session_matches')
      .insert({
        session_id: sessionId,
        match_id: matchId,
        match_order: matchOrder,
        played_at: new Date().toISOString()
      })
      .select()
      .single();
      
    if (error) {
      console.error('Error saving match to session:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Obtiene todas las partidas de una sesión
   */
  static async getSessionMatches(
    sessionId: string,
    puuid: string
  ): Promise<SessionMatch[]> {
    const { data, error } = await supabase
      .from('session_matches')
      .select(`
        match_order,
        played_at,
        match_id,
        matches (
          game_mode,
          game_duration,
          match_participants!inner (
            champion_name,
            win,
            kills,
            deaths,
            assists,
            kda,
            item0, item1, item2, item3, item4, item5
          )
        )
      `)
      .eq('session_id', sessionId)
      .eq('matches.match_participants.puuid', puuid)
      .order('match_order', { ascending: true });
      
    if (error) {
      console.error('Error fetching session matches:', error);
      return [];
    }
    
    // Transformar los datos al formato esperado
    return data?.map((item: any) => ({
      match_order: item.match_order,
      played_at: item.played_at,
      match_id: item.match_id,
      game_mode: item.matches?.game_mode || '',
      game_duration: item.matches?.game_duration || 0,
      champion_name: item.matches?.match_participants?.[0]?.champion_name || '',
      win: item.matches?.match_participants?.[0]?.win || false,
      kills: item.matches?.match_participants?.[0]?.kills || 0,
      deaths: item.matches?.match_participants?.[0]?.deaths || 0,
      assists: item.matches?.match_participants?.[0]?.assists || 0,
      kda: item.matches?.match_participants?.[0]?.kda || 0,
      items: [
        item.matches?.match_participants?.[0]?.item0,
        item.matches?.match_participants?.[0]?.item1,
        item.matches?.match_participants?.[0]?.item2,
        item.matches?.match_participants?.[0]?.item3,
        item.matches?.match_participants?.[0]?.item4,
        item.matches?.match_participants?.[0]?.item5,
      ].filter(id => id && id > 0)
    })) || [];
  }

  /**
   * Obtiene estadísticas mensuales de un jugador
   */
  static async getMonthlyStats(
    puuid: string,
    targetMonth?: Date
  ): Promise<SessionStats | null> {
    const { data, error } = await supabase
      .rpc('get_monthly_stats', {
        player_puuid: puuid,
        target_month: targetMonth || new Date()
      });
      
    if (error) {
      console.error('Error fetching monthly stats:', error);
      return null;
    }
    
    return data?.[0] || null;
  }

  /**
   * Obtiene el historial de sesiones
   */
  static async getSessionHistory(
    puuid: string,
    daysBack: number = 30
  ): Promise<SessionHistory[]> {
    const { data, error } = await supabase
      .rpc('get_session_history', {
        player_puuid: puuid,
        days_back: daysBack
      });
      
    if (error) {
      console.error('Error fetching session history:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Obtiene la progresión de LP en un rango de días
   */
  static async getLPProgression(puuid: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const { data, error } = await supabase
      .from('ranked_session_history')
      .select('session_date, lp_change, final_lp, session_wins, session_losses')
      .eq('puuid', puuid)
      .gte('session_date', startDate.toISOString().split('T')[0])
      .order('session_date', { ascending: true });
      
    if (error) {
      console.error('Error fetching LP progression:', error);
      return [];
    }
    
    return data?.map(session => ({
      date: session.session_date,
      lpChange: session.lp_change,
      totalLP: session.final_lp,
      wins: session.session_wins,
      losses: session.session_losses,
      winRate: session.session_wins + session.session_losses > 0
        ? Math.round((session.session_wins / (session.session_wins + session.session_losses)) * 100)
        : 0
    })) || [];
  }

  /**
   * Obtiene las mejores sesiones por LP ganado
   */
  static async getBestSessions(puuid: string, limit: number = 10) {
    const { data, error } = await supabase
      .from('ranked_session_history')
      .select('*')
      .eq('puuid', puuid)
      .order('lp_change', { ascending: false })
      .limit(limit);
      
    if (error) {
      console.error('Error fetching best sessions:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Cuenta las partidas jugadas en la sesión actual
   */
  static async getSessionMatchCount(sessionId: string): Promise<number> {
    const { count, error } = await supabase
      .from('session_matches')
      .select('*', { count: 'exact', head: true })
      .eq('session_id', sessionId);
      
    if (error) {
      console.error('Error counting session matches:', error);
      return 0;
    }
    
    return count || 0;
  }

  /**
   * Verifica si una partida ya está registrada en la sesión
   */
  static async isMatchInSession(sessionId: string, matchId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('session_matches')
      .select('id')
      .eq('session_id', sessionId)
      .eq('match_id', matchId)
      .maybeSingle();
      
    if (error) {
      console.error('Error checking match in session:', error);
      return false;
    }
    
    return !!data;
  }
}
