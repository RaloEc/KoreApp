/**
 * Ejemplo de integración del SessionManager en Overlay.tsx
 *
 * Este archivo muestra cómo modificar el Overlay para guardar
 * automáticamente las partidas en la sesión actual.
 */

import { SessionManager } from "../lib/sessionManager";

// ============================================
// 1. AGREGAR ESTADO PARA TRACKING DE SESIÓN
// ============================================

// Agregar estos estados en el componente Overlay:
const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
const [sessionMatchCount, setSessionMatchCount] = useState<number>(0);
const [processedMatches, setProcessedMatches] = useState<Set<string>>(
  new Set(),
);

// ============================================
// 2. INICIALIZAR SESIÓN AL CARGAR
// ============================================

// Agregar este useEffect para obtener/crear la sesión del día
useEffect(() => {
  const initializeSession = async () => {
    if (!profileInfo || !puuid) return;

    // Buscar la cuenta riot para obtener el riot_account_id
    const { data: riotAccount } = await supabase
      .from("linked_accounts_riot")
      .select("id, puuid")
      .eq("game_name", profileInfo.gameName)
      .eq("tag_line", profileInfo.tagLine)
      .maybeSingle();

    if (!riotAccount) {
      console.warn("No se encontró cuenta riot vinculada");
      return;
    }

    // Obtener o crear sesión del día
    const session = await SessionManager.getCurrentSession(
      riotAccount.puuid,
      riotAccount.id,
    );

    if (session) {
      setCurrentSessionId(session.id);

      // Obtener cantidad de partidas ya registradas
      const count = await SessionManager.getSessionMatchCount(session.id);
      setSessionMatchCount(count);

      console.log(`Sesión activa: ${session.id}, Partidas: ${count}`);
    }
  };

  initializeSession();
}, [profileInfo, puuid]);

// ============================================
// 3. GUARDAR PARTIDAS CUANDO TERMINEN
// ============================================

// Modificar el useEffect que procesa matchHistory para guardar partidas
useEffect(() => {
  const saveMatchesToSession = async () => {
    if (!currentSessionId || !payload.matchHistory?.games?.games) return;

    const games = payload.matchHistory.games.games;
    const myPuuid = payload.summoner?.puuid || puuid;

    if (!myPuuid) return;

    // Procesar solo partidas nuevas
    for (let i = 0; i < Math.min(games.length, 5); i++) {
      const game = games[i];
      const matchId = game.gameId?.toString() || `match_${game.gameCreation}`;

      // Verificar si ya procesamos esta partida
      if (processedMatches.has(matchId)) continue;

      // Verificar si la partida ya está en la sesión
      const alreadyInSession = await SessionManager.isMatchInSession(
        currentSessionId,
        matchId,
      );

      if (alreadyInSession) {
        setProcessedMatches((prev) => new Set(prev).add(matchId));
        continue;
      }

      // Guardar la partida en la sesión
      const matchOrder = sessionMatchCount + i + 1;
      const saved = await SessionManager.saveMatchToSession(
        currentSessionId,
        matchId,
        matchOrder,
      );

      if (saved) {
        console.log(
          `✅ Partida ${matchId} guardada en sesión (orden: ${matchOrder})`,
        );
        setProcessedMatches((prev) => new Set(prev).add(matchId));
        setSessionMatchCount((prev) => prev + 1);
      }
    }
  };

  saveMatchesToSession();
}, [payload.matchHistory, currentSessionId, sessionMatchCount]);

// ============================================
// 4. MOSTRAR PARTIDAS DE LA SESIÓN EN EL UI
// ============================================

// Agregar este componente para mostrar las partidas de la sesión
const SessionMatchesWidget = () => {
  const [sessionMatches, setSessionMatches] = useState<any[]>([]);

  useEffect(() => {
    const loadSessionMatches = async () => {
      if (!currentSessionId || !puuid) return;

      const matches = await SessionManager.getSessionMatches(
        currentSessionId,
        puuid,
      );
      setSessionMatches(matches);
    };

    loadSessionMatches();
  }, [currentSessionId, sessionMatchCount]);

  if (sessionMatches.length === 0) return null;

  return (
    <div className="bg-[#0b0b0e] p-1.5 rounded-none shadow-lg">
      <h4 className="text-[8px] uppercase font-bold text-gray-500 tracking-wider mb-1">
        Partidas de Hoy ({sessionMatches.length})
      </h4>
      <div className="space-y-1">
        {sessionMatches.slice(0, 5).map((match, idx) => (
          <div
            key={idx}
            className={`flex items-center gap-1.5 p-1 rounded ${
              match.win ? "bg-white/5" : "bg-white/2"
            }`}
          >
            {/* Champion Avatar */}
            <img
              src={`https://ddragon.leagueoflegends.com/cdn/15.2.1/img/champion/${match.champion_name}.png`}
              alt={match.champion_name}
              className="w-6 h-6 rounded"
            />

            {/* KDA */}
            <div className="flex-1 min-w-0">
              <div className="text-[9px] font-bold text-white leading-none">
                {match.kills}/{match.deaths}/{match.assists}
              </div>
              <div className="text-[7px] text-gray-500">
                {match.kda.toFixed(1)} KDA
              </div>
            </div>

            {/* Win/Loss Badge */}
            <div
              className={`text-[7px] font-bold px-1.5 py-0.5 rounded ${
                match.win ? "bg-white text-black" : "bg-gray-600 text-white"
              }`}
            >
              {match.win ? "W" : "L"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================
// 5. AGREGAR WIDGET AL RENDER DEL LOBBY
// ============================================

// En la sección de render del Lobby, después de "Últimas Partidas", agregar:
{
  currentSessionId && <SessionMatchesWidget />;
}

// ============================================
// 6. EJEMPLO DE USO DE ESTADÍSTICAS MENSUALES
// ============================================

// Componente para mostrar estadísticas del mes
const MonthlyStatsWidget = () => {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const loadStats = async () => {
      if (!puuid) return;
      const monthlyStats = await SessionManager.getMonthlyStats(puuid);
      setStats(monthlyStats);
    };

    loadStats();
  }, [puuid]);

  if (!stats) return null;

  return (
    <div className="bg-[#0b0b0e] p-1.5 rounded-none shadow-lg">
      <h4 className="text-[8px] uppercase font-bold text-gray-500 tracking-wider mb-1">
        Estadísticas del Mes
      </h4>
      <div className="grid grid-cols-2 gap-1 text-center">
        <div>
          <div className="text-[10px] font-black text-white">
            {stats.total_matches}
          </div>
          <div className="text-[7px] text-gray-500">Partidas</div>
        </div>
        <div>
          <div className="text-[10px] font-black text-white">
            {stats.win_rate}%
          </div>
          <div className="text-[7px] text-gray-500">Win Rate</div>
        </div>
        <div>
          <div
            className={`text-[10px] font-black ${stats.total_lp_change >= 0 ? "text-green-400" : "text-red-400"}`}
          >
            {stats.total_lp_change > 0 ? "+" : ""}
            {stats.total_lp_change}
          </div>
          <div className="text-[7px] text-gray-500">LP Total</div>
        </div>
        <div>
          <div className="text-[10px] font-black text-white">
            {stats.avg_lp_per_session.toFixed(1)}
          </div>
          <div className="text-[7px] text-gray-500">LP/Día</div>
        </div>
      </div>
    </div>
  );
};

// ============================================
// NOTAS IMPORTANTES
// ============================================

/**
 * IMPORTANTE: Para que esto funcione correctamente, necesitas:
 *
 * 1. Asegurarte de que las partidas se estén guardando en la tabla `matches`
 *    con el match_id correcto
 *
 * 2. Que la tabla `match_participants` tenga los datos del jugador
 *
 * 3. Que el PUUID del jugador coincida entre todas las tablas
 *
 * 4. Considerar agregar un debounce o throttle para evitar guardar
 *    la misma partida múltiples veces
 *
 * 5. Manejar casos edge como:
 *    - Partidas que terminan después de medianoche
 *    - Reconexiones a partidas en progreso
 *    - Partidas remakes
 */
