# 📊 Sistema de Seguimiento de Sesiones

## Estructura de Base de Datos

### Tablas Principales

#### 1. `ranked_session_history`

Almacena estadísticas agregadas de cada sesión diaria.

**Campos clave:**

- `session_date`: Fecha de la sesión (una por día por jugador)
- `session_wins`, `session_losses`: Calculados automáticamente
- `lp_change`: Cambio de LP durante la sesión
- `initial_tier/rank` → `final_tier/rank`: Progresión de rango

#### 2. `session_matches` ✨ NUEVA

Vincula partidas individuales con sesiones diarias.

**Campos clave:**

- `session_id`: FK a `ranked_session_history`
- `match_id`: FK a `matches`
- `match_order`: Orden de la partida en la sesión (1, 2, 3...)
- `played_at`: Timestamp exacto de la partida

#### 3. `matches`

Contiene datos completos de cada partida.

#### 4. `match_participants`

Detalles de cada jugador en cada partida.

---

## 📈 Consultas Útiles

### 1. Estadísticas del Mes Actual

```sql
SELECT * FROM get_monthly_stats('tu_puuid', CURRENT_DATE);
```

**Retorna:**

- `total_sessions`: Días que jugaste
- `total_matches`: Total de partidas
- `total_wins`, `total_losses`: Victorias y derrotas
- `total_lp_change`: LP ganado/perdido en el mes
- `avg_lp_per_session`: Promedio de LP por día
- `win_rate`: Porcentaje de victorias
- `best_session_lp`, `worst_session_lp`: Mejor y peor día

### 2. Historial de Sesiones (últimos 30 días)

```sql
SELECT * FROM get_session_history('tu_puuid', 30);
```

**Retorna:** Cada sesión con:

- Estadísticas de la sesión
- Array JSON con todas las partidas del día
- Duración de la sesión

### 3. Partidas de una Sesión Específica

```sql
SELECT
  sm.match_order,
  sm.played_at,
  m.game_mode,
  m.game_duration,
  mp.champion_name,
  mp.win,
  mp.kills,
  mp.deaths,
  mp.assists,
  mp.kda
FROM session_matches sm
JOIN matches m ON sm.match_id = m.match_id
JOIN match_participants mp ON m.match_id = mp.match_id
WHERE sm.session_id = 'session_uuid'
  AND mp.puuid = 'tu_puuid'
ORDER BY sm.match_order;
```

### 4. Sesiones con Mejor Rendimiento

```sql
SELECT
  session_date,
  session_wins,
  session_losses,
  lp_change,
  ROUND((session_wins::numeric / (session_wins + session_losses)::numeric) * 100, 2) as win_rate
FROM ranked_session_history
WHERE puuid = 'tu_puuid'
  AND session_date >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY lp_change DESC
LIMIT 10;
```

### 5. Racha de Días Positivos/Negativos

```sql
WITH daily_results AS (
  SELECT
    session_date,
    lp_change,
    CASE
      WHEN lp_change > 0 THEN 1
      WHEN lp_change < 0 THEN -1
      ELSE 0
    END as result
  FROM ranked_session_history
  WHERE puuid = 'tu_puuid'
  ORDER BY session_date DESC
)
SELECT
  session_date,
  lp_change,
  result,
  SUM(CASE WHEN result != LAG(result, 1, result) OVER (ORDER BY session_date DESC)
           THEN 1 ELSE 0 END)
    OVER (ORDER BY session_date DESC) as streak_group
FROM daily_results;
```

---

## 🔧 Integración con el Overlay

### Guardar una Partida en la Sesión

```typescript
// En Overlay.tsx, después de que termine una partida
async function saveMatchToSession(
  sessionId: string,
  matchId: string,
  matchOrder: number,
) {
  const { error } = await supabase.from("session_matches").insert({
    session_id: sessionId,
    match_id: matchId,
    match_order: matchOrder,
    played_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Error saving match to session:", error);
  }
}
```

### Obtener Sesión Actual

```typescript
async function getCurrentSession(puuid: string) {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("ranked_session_history")
    .select("id, session_wins, session_losses, lp_change")
    .eq("puuid", puuid)
    .eq("session_date", today)
    .maybeSingle();

  return data;
}
```

### Obtener Partidas de la Sesión Actual

```typescript
async function getTodayMatches(sessionId: string, puuid: string) {
  const { data, error } = await supabase
    .from("session_matches")
    .select(
      `
      match_order,
      played_at,
      matches (
        match_id,
        game_mode,
        game_duration,
        match_participants!inner (
          champion_name,
          win,
          kills,
          deaths,
          assists,
          item0, item1, item2, item3, item4, item5
        )
      )
    `,
    )
    .eq("session_id", sessionId)
    .eq("matches.match_participants.puuid", puuid)
    .order("match_order", { ascending: true });

  return data;
}
```

---

## 📊 Ejemplos de Estadísticas

### Dashboard Mensual

```typescript
interface MonthlyStats {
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

async function getMonthlyDashboard(puuid: string): Promise<MonthlyStats> {
  const { data, error } = await supabase.rpc("get_monthly_stats", {
    player_puuid: puuid,
    target_month: new Date(),
  });

  return data[0];
}
```

### Gráfico de Progresión de LP

```typescript
async function getLPProgression(puuid: string, days: number = 30) {
  const { data } = await supabase
    .from("ranked_session_history")
    .select("session_date, lp_change, final_lp")
    .eq("puuid", puuid)
    .gte(
      "session_date",
      new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
    )
    .order("session_date", { ascending: true });

  return data?.map((session) => ({
    date: session.session_date,
    lpChange: session.lp_change,
    totalLP: session.final_lp,
  }));
}
```

---

## 🎯 Próximos Pasos

1. **Modificar `Overlay.tsx`** para guardar partidas en `session_matches`
2. **Crear página de estadísticas** que use las funciones SQL
3. **Implementar gráficos** de progresión de LP y win rate
4. **Agregar filtros** por rango de fechas, campeones, etc.

---

## 🔐 Seguridad (RLS)

Las políticas de Row Level Security están habilitadas:

- Los usuarios solo pueden ver sus propias sesiones y partidas
- Las políticas se basan en `auth.uid()` vinculado a `linked_accounts_riot`
