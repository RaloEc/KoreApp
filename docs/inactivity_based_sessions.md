# 📊 Sistema de Sesiones por Inactividad

## 🎯 Concepto

Las sesiones ahora se definen por **inactividad** en lugar de por día calendario. Una sesión es un periodo continuo de juego que termina cuando pasas **3 horas** sin jugar.

## 🔄 Cómo Funciona

### **Escenario 1: Sesión Continua de Madrugada**

```
19 enero 20:00 - Empiezas a jugar
19 enero 23:30 - Sigues jugando
────────── [Medianoche] ──────────
20 enero 00:15 - Sigues jugando (MISMA sesión ✅)
20 enero 03:00 - Terminas
```

**Resultado:** 1 sesión continua (20:00 - 03:00)

### **Escenario 2: Nueva Sesión Después de Pausa**

```
20 enero 03:00 - Terminas de jugar
──── [7 horas de pausa] ────
20 enero 10:00 - Vuelves a jugar (NUEVA sesión ✅)
```

**Resultado:** 2 sesiones diferentes

### **Escenario 3: Sesión Corta con Pausas**

```
20 enero 14:00 - Juegas 1 partida
20 enero 15:30 - Juegas otra (MISMA sesión, <3h)
20 enero 17:00 - Juegas otra (MISMA sesión, <3h)
──── [4 horas de pausa] ────
20 enero 21:00 - Vuelves a jugar (NUEVA sesión ✅)
```

**Resultado:** 2 sesiones (14:00-17:00 y 21:00-...)

---

## 🗄️ Estructura de Base de Datos

### **Tabla: `ranked_session_history`**

#### **Columnas Nuevas:**

- `last_activity` (timestamptz): Timestamp de la última partida
- `is_active` (boolean): Si la sesión está actualmente activa

#### **Campos Existentes:**

- `session_start` (timestamptz): Inicio de la sesión
- `session_end` (timestamptz): Fin de la sesión (cuando se cierra)
- `session_date` (date): Fecha de inicio (mantener por compatibilidad)

### **Índice:**

```sql
idx_ranked_session_active ON (puuid, is_active, last_activity DESC)
WHERE is_active = true
```

Optimiza la búsqueda de sesiones activas.

---

## 🔧 API del SessionManager

### **1. getOrCreateSession**

```typescript
SessionManager.getOrCreateSession(
  puuid: string,
  riotAccountId: string,
  inactivityThresholdHours: number = 3
)
```

**Comportamiento:**

1. Busca sesiones activas con `last_activity` < 3 horas
2. Si encuentra una, la retorna
3. Si no, cierra las sesiones antiguas y crea una nueva

**Ejemplo:**

```typescript
const session = await SessionManager.getOrCreateSession(
  "tu_puuid",
  "riot_account_id",
  3, // 3 horas de umbral
);
```

### **2. updateSessionActivity**

```typescript
SessionManager.updateSessionActivity(sessionId: string)
```

**Cuándo llamar:** Cada vez que se guarda una partida

**Ejemplo:**

```typescript
await SessionManager.updateSessionActivity(currentSessionId);
```

### **3. closeSession**

```typescript
SessionManager.closeSession(sessionId: string)
```

**Cuándo llamar:** Manualmente si quieres cerrar una sesión

**Ejemplo:**

```typescript
await SessionManager.closeSession(sessionId);
```

---

## 📊 Consultas Útiles

### **Ver Sesiones Activas**

```sql
SELECT
  id,
  session_start,
  last_activity,
  EXTRACT(EPOCH FROM (NOW() - last_activity))::integer / 60 as minutes_inactive,
  is_active
FROM ranked_session_history
WHERE is_active = true
ORDER BY last_activity DESC;
```

### **Ver Sesiones de un Jugador**

```sql
SELECT
  id,
  session_start,
  session_end,
  last_activity,
  session_wins,
  session_losses,
  lp_change,
  is_active,
  EXTRACT(EPOCH FROM (session_end - session_start))::integer / 3600 as duration_hours
FROM ranked_session_history
WHERE puuid = 'tu_puuid'
ORDER BY session_start DESC
LIMIT 10;
```

### **Estadísticas por Sesión**

```sql
SELECT
  DATE(session_start) as date,
  COUNT(*) as num_sessions,
  SUM(session_wins + session_losses) as total_games,
  SUM(session_wins) as total_wins,
  ROUND(AVG(EXTRACT(EPOCH FROM (session_end - session_start))::integer / 3600), 2) as avg_hours_per_session
FROM ranked_session_history
WHERE puuid = 'tu_puuid'
  AND is_active = false  -- Solo sesiones cerradas
GROUP BY DATE(session_start)
ORDER BY date DESC;
```

---

## 🎮 Flujo de Usuario

### **Al Abrir la App:**

```
1. Overlay.tsx inicializa
2. Busca cuenta Riot del jugador
3. Llama a getOrCreateSession()
   ├─ Si hay sesión activa (<3h) → Continúa esa sesión
   └─ Si no → Crea nueva sesión
4. Guarda session_id en estado
```

### **Al Jugar una Partida:**

```
1. Partida aparece en historial
2. Se detecta en Overlay
3. Se guarda en session_matches
4. Se actualiza last_activity de la sesión
```

### **Al Cerrar la App:**

```
1. La sesión permanece activa en BD
2. Si vuelves en <3h → Continúa la misma sesión
3. Si vuelves en >3h → Nueva sesión se crea
```

---

## ⚙️ Configuración

### **Cambiar Umbral de Inactividad:**

**En el Overlay:**

```typescript
const session = await SessionManager.getOrCreateSession(
  riotAccount.puuid,
  riotAccount.id,
  4, // Cambiar a 4 horas
);
```

**Valores Recomendados:**

- 2 horas: Para sesiones muy definidas
- 3 horas: Balance (DEFAULT) ✅
- 4 horas: Más flexible

---

## 🔍 Debugging

### **Logs a Buscar:**

**Sesión activa encontrada:**

```
✅ Sesión activa encontrada: [uuid] (Inactiva por X minutos)
```

**Nueva sesión creada:**

```
🆕 Nueva sesión creada: [uuid] (Umbral de inactividad: 3h)
```

**Partida guardada + actividad actualizada:**

```
✅ Partida LA1_xxxxxxx guardada en sesión (orden: X)
```

---

## 📈 Ventajas del Nuevo Sistema

### ✅ **Refleja la Realidad:**

- Las sesiones representan períodos reales de juego
- No importa si cruzas medianoche
- Más natural y intuitivo

### ✅ **Estadísticas Más Precisas:**

- "En esta sesión gané 3 partidas" tiene más sentido
- Puedes ver cuántas sesiones juegas por día
- Duración real de cada sesión de grindeo

### ✅ **Flexibilidad:**

- Ajustable (2h, 3h, 4h según preferencia)
- Soporta diferentes estilos de juego
- No penaliza a jugadores nocturnos

### ✅ **Mejor UX:**

- Sesiones continúan automáticamente si vuelves rápido
- No se pierden datos al cruzar medianoche
- Cierre automático de sesiones viejas

---

## 🚀 Migración de Datos Antiguos

Las sesiones existentes se actualizaron automáticamente:

- `last_activity` = `session_end` o `updated_at`
- `is_active` = `false` (todas cerradas)
- Se mantiene compatibilidad con `session_date`

---

## 💡 Casos de Uso

### **Ver Cuánto Tiempo Jugaste Hoy:**

```sql
SELECT
  SUM(EXTRACT(EPOCH FROM (COALESCE(session_end, NOW()) - session_start))::integer / 3600) as hours_played
FROM ranked_session_history
WHERE puuid = 'tu_puuid'
  AND DATE(session_start) = CURRENT_DATE;
```

### **Racha de Sesiones Positivas:**

```sql
SELECT
  session_start,
  lp_change,
  session_wins,
  session_losses
FROM ranked_session_history
WHERE puuid = 'tu_puuid'
  AND lp_change > 0
ORDER BY session_start DESC
LIMIT 5;
```

---

## 🎯 Próximos Pasos Posibles

1. **UI para visualizar sesiones** - Mostrar todas las sesiones del día
2. **Estadísticas de tiempo jugado** - Gráficos de horas por día
3. **Notificaciones** - "Llevas 4 horas jugando, toma un descanso"
4. **Análisis de rendimiento** - "Juegas mejor en la primera hora de cada sesión"
