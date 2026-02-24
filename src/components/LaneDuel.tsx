import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

// ============ INTERFACES ============
interface Participant {
  puuid: string;
  participantId: number;
  summonerName: string;
  championName: string;
  teamId: number;
  kills: number;
  deaths: number;
  assists: number;
  totalDamageDealtToChampions: number;
  goldEarned: number;
  visionScore: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  individualPosition?: string;
}

interface LaneDuelProps {
  focusPlayer: Participant;
  opponent: Participant;
  gameDuration: number;
  version: string;
  timeline?: any;
}

interface TimelineEvent {
  type: "kill" | "death" | "assist" | "objective";
  description: string;
  icon: string;
}

interface MinuteStat {
  minute: number;
  goldDiff: number;
  xpDiff: number;
  csDiff: number;
  events: TimelineEvent[];
}

// ============ FUNCIONES AUXILIARES ============
function getChampionImageUrl(championName: string, version: string): string {
  const fixes: Record<string, string> = {
    fiddlesticks: "Fiddlesticks",
    "cho'gath": "Chogath",
    "kai'sa": "Kaisa",
    "kha'zix": "Khazix",
    "vel'koz": "Velkoz",
    "bel'veth": "Belveth",
    "k'sante": "KSante",
    "rek'sai": "RekSai",
    "kog'maw": "KogMaw",
    masteryi: "MasterYi",
    twistedfate: "TwistedFate",
    xinzhao: "XinZhao",
    missfortune: "MissFortune",
    drmundo: "DrMundo",
    aurelionsol: "AurelionSol",
    tahmkench: "TahmKench",
    leblanc: "Leblanc",
    chogath: "Chogath",
    kaisa: "Kaisa",
    khazix: "Khazix",
    velkoz: "Velkoz",
    monkeyking: "MonkeyKing",
    wukong: "MonkeyKing",
    renataglasc: "Renata",
    renata: "Renata",
    nunu: "Nunu",
    nunuwillump: "Nunu",
    "nunu&willump": "Nunu",
  };

  const lower = championName.toLowerCase();
  const normalized = lower.replace(/['\s&.]/g, "");

  if (fixes[lower])
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${fixes[lower]}.png`;
  if (fixes[normalized])
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${fixes[normalized]}.png`;

  const defaultFixed = championName.replace(/['\s]/g, "");
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${defaultFixed}.png`;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value.toLocaleString()}` : value.toLocaleString();
}

// Procesador de datos REALES del timeline
function processTimelineData(
  timeline: any,
  focusId: number,
  opponentId: number,
  opponentName: string,
  version: string,
): MinuteStat[] {
  if (!timeline || !timeline.info || !timeline.info.frames) return [];

  const ICON_DRAGON = `http://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/28.png`;
  const ICON_TOWER = `http://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/3379.png`;

  return timeline.info.frames.map((frame: any, minute: number) => {
    const focusFrame = frame.participantFrames[focusId];
    const opponentFrame = frame.participantFrames[opponentId];

    const goldDiff = focusFrame
      ? focusFrame.totalGold - opponentFrame.totalGold
      : 0;
    const xpDiff = focusFrame ? focusFrame.xp - opponentFrame.xp : 0;
    const csDiff = focusFrame
      ? focusFrame.minionsKilled +
        focusFrame.jungleMinionsKilled -
        (opponentFrame.minionsKilled + opponentFrame.jungleMinionsKilled)
      : 0;

    // Procesar eventos de este minuto
    const events: TimelineEvent[] = [];
    frame.events.forEach((event: any) => {
      // Kills/Muertes del duelo
      if (event.type === "CHAMPION_KILL") {
        if (event.killerId === focusId && event.victimId === opponentId) {
          events.push({
            type: "kill",
            description: `Asesinaste a ${opponentName}`,
            icon: getChampionImageUrl(opponentName, version),
          });
        } else if (
          event.killerId === opponentId &&
          event.victimId === focusId
        ) {
          events.push({
            type: "death",
            description: `Moriste contra ${opponentName}`,
            icon: getChampionImageUrl(opponentName, version),
          });
        } else if (
          event.victimId === opponentId &&
          event.assistingParticipantIds?.includes(focusId)
        ) {
          events.push({
            type: "assist",
            description: `Asistencia contra ${opponentName}`,
            icon: getChampionImageUrl(opponentName, version),
          });
        }
      }

      // Objetivos (Simplificado)
      if (event.type === "ELITE_MONSTER_KILL" && event.killerId === focusId) {
        events.push({
          type: "objective",
          description: `Aseguraste ${event.monsterType}`,
          icon: ICON_DRAGON,
        });
      }
      if (event.type === "BUILDING_KILL" && event.killerId === focusId) {
        events.push({
          type: "objective",
          description: `Destruiste ${event.buildingType}`,
          icon: ICON_TOWER,
        });
      }
    });

    return {
      minute,
      goldDiff,
      xpDiff,
      csDiff,
      events,
    };
  });
}

// Generador de datos simulados (Fallback)
function generateMockTimelineData(
  focus: Participant,
  opponent: Participant,
  duration: number,
  version: string,
): MinuteStat[] {
  const minutes = Math.floor(duration / 60);
  const data: MinuteStat[] = [];

  let currentGoldDiff = 0;
  let currentXpDiff = 0;
  let currentCsDiff = 0;

  // Tendencia final por minuto
  const goldSlope = (focus.goldEarned - opponent.goldEarned) / minutes;
  const csSlope =
    (focus.totalMinionsKilled - opponent.totalMinionsKilled) / minutes;

  // Distribuir eventos aleatoriamente para demo
  const eventsBucket: { [key: number]: TimelineEvent[] } = {};

  // URLs para iconos de objetivos (usando iconos de invocador o items como proxy visual)
  const ICON_DRAGON = `http://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/28.png`; // Minion icon como placeholder
  const ICON_TOWER = `http://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/3379.png`; // Icono de estructura/torre (approx)

  // 1. Simular Kills (Icono del jugador)
  for (let i = 0; i < focus.kills; i++) {
    const min = Math.floor(Math.random() * (minutes - 3)) + 2;
    if (!eventsBucket[min]) eventsBucket[min] = [];
    eventsBucket[min].push({
      type: "kill",
      description: `Asesinaste a ${opponent.championName}`,
      icon: getChampionImageUrl(opponent.championName, version),
    });
  }

  // 2. Simular Muertes (Icono del rival)
  for (let i = 0; i < focus.deaths; i++) {
    const min = Math.floor(Math.random() * (minutes - 3)) + 2;
    if (!eventsBucket[min]) eventsBucket[min] = [];
    eventsBucket[min].push({
      type: "death",
      description: `Moriste contra ${opponent.championName}`,
      icon: getChampionImageUrl(opponent.championName, version),
    });
  }

  // 3. Simular Asistencias
  // Distribuir assists principalmente en mid/late game
  for (let i = 0; i < focus.assists; i++) {
    const min = Math.floor(Math.random() * (minutes - 10)) + 10; // Minuto 10+
    if (!eventsBucket[min]) eventsBucket[min] = [];
    // Solo agregar si no hay demasiados eventos en este minuto para no saturar tooltip
    if (eventsBucket[min].length < 3) {
      eventsBucket[min].push({
        type: "assist",
        description: `Asistencia contra enemigo`,
        // Usamos icono del rival como referencia visual
        icon: getChampionImageUrl(opponent.championName, version),
      });
      // Ajuste visual: cambiamos la descripción para que sea más clara
      eventsBucket[min][eventsBucket[min].length - 1].description =
        "Asististe en una eliminación";
      eventsBucket[min][eventsBucket[min].length - 1].icon =
        getChampionImageUrl(opponent.championName, version); // Simplificación: asiste contra el laner
    }
  }

  // 4. Simular Objetivos (Torres y Dragones)
  // Si hizo daño a objetivos, simulamos que tiró alguna torre
  if (focus.totalDamageDealtToChampions > 5000) {
    // Usamos daño general como proxy de actividad
    const towerMin = Math.floor(Math.random() * (minutes - 14)) + 14; // Min 14+ (placas caen)
    if (!eventsBucket[towerMin]) eventsBucket[towerMin] = [];
    eventsBucket[towerMin].push({
      type: "objective",
      description: "Destruiste Torre Exterior",
      icon: ICON_TOWER, // Icono representativo
    });
  }

  // Simular algún dragón aleatorio si ganó línea o tiene assists
  if (focus.kills > focus.deaths || focus.assists > 5) {
    const dragonMin = Math.floor(Math.random() * (minutes - 8)) + 6;
    if (!eventsBucket[dragonMin]) eventsBucket[dragonMin] = [];
    eventsBucket[dragonMin].push({
      type: "objective",
      description: "Aseguraste Dragón",
      icon: ICON_DRAGON,
    });
  }

  for (let i = 0; i <= minutes; i++) {
    const noise = (Math.random() - 0.5) * 200;

    // Impacto de eventos en el oro instantáneo
    if (eventsBucket[i]) {
      eventsBucket[i].forEach((e) => {
        if (e.type === "kill") currentGoldDiff += 300;
        if (e.type === "death") currentGoldDiff -= 300;
        if (e.type === "assist") currentGoldDiff += 150;
        if (e.type === "objective") currentGoldDiff += 200; // Torre local/global
      });
    }

    currentGoldDiff += goldSlope + noise;
    currentCsDiff += csSlope;
    currentXpDiff += (Math.random() - 0.5) * 50;

    if (i < 2) currentGoldDiff = 0;

    data.push({
      minute: i,
      goldDiff: Math.round(currentGoldDiff),
      xpDiff: Math.round(currentXpDiff + i * 10),
      csDiff: Math.round(currentCsDiff),
      events: eventsBucket[i] || [],
    });
  }

  return data;
}

// ============ COMPONENTE DE TOOLTIP (EXTERNO) ============
const CustomTooltip = ({ active, payload, label, maxMinutes }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as MinuteStat;

    // Lógica de posicionamiento ROBUSTA basada en el tiempo
    const isRightSide = Number(label) > maxMinutes / 2;

    return (
      <div
        className={`bg-[#0f1419]/95 border border-white/10 p-3 rounded-lg shadow-2xl backdrop-blur-md min-w-[220px] z-50 ring-1 ring-white/5 transition-transform duration-75 ${
          isRightSide ? "-translate-x-[105%]" : "translate-x-4"
        }`}
      >
        <p className="text-[10px] font-bold text-gray-400 border-b border-white/10 pb-2 mb-2 flex justify-between">
          <span className="uppercase tracking-widest text-white/60">
            Minuto {label}
          </span>
          <span className="text-[9px] lowercase text-gray-500 font-normal">
            Lane Duel
          </span>
        </p>

        <div className="space-y-px mb-3">
          <div className="flex justify-between items-center h-5">
            <span className="text-[10px] text-amber-400 font-bold uppercase">
              Oro
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                data.goldDiff > 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {formatSigned(data.goldDiff)}
            </span>
          </div>
          <div className="flex justify-between items-center h-5">
            <span className="text-[10px] text-blue-400 font-bold uppercase">
              XP
            </span>
            <span className="text-xs font-mono font-medium text-gray-300">
              {formatSigned(data.xpDiff)}
            </span>
          </div>
          <div className="flex justify-between items-center h-5">
            <span className="text-[10px] text-gray-400 font-bold uppercase">
              CS
            </span>
            <span className="text-xs font-mono font-medium text-gray-300">
              {formatSigned(data.csDiff)}
            </span>
          </div>
        </div>

        {data.events.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-white/10 max-h-[160px] overflow-y-auto custom-scrollbar pr-1">
            {data.events.map((event, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-white/5 p-1.5 rounded transition-colors hover:bg-white/10"
              >
                <img
                  src={event.icon}
                  className="w-5 h-5 rounded-full border border-white/20 shrink-0"
                  alt="icon"
                />
                <span className="text-[10px] text-gray-300 leading-tight">
                  {event.description}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  return null;
};

// ============ COMPONENTE PRINCIPAL ============
export function LaneDuel({
  focusPlayer,
  opponent,
  gameDuration,
  version,
  timeline,
}: LaneDuelProps) {
  // Calcular estadísticas comparativas
  const stats = useMemo(() => {
    const focusCs =
      focusPlayer.totalMinionsKilled + focusPlayer.neutralMinionsKilled;
    const opponentCs =
      opponent.totalMinionsKilled + opponent.neutralMinionsKilled;

    const minutes = gameDuration / 60;
    const goldDiff = focusPlayer.goldEarned - opponent.goldEarned;
    const csDiff = focusCs - opponentCs;
    const killsDiff = focusPlayer.kills - opponent.kills;
    const deathsDiff = focusPlayer.deaths - opponent.deaths;
    const damageDiff =
      focusPlayer.totalDamageDealtToChampions -
      opponent.totalDamageDealtToChampions;
    const visionDiff = focusPlayer.visionScore - opponent.visionScore;

    const focusKda =
      (focusPlayer.kills + focusPlayer.assists) /
      Math.max(1, focusPlayer.deaths);
    const opponentKda =
      (opponent.kills + opponent.assists) / Math.max(1, opponent.deaths);

    // Determinar ganador de línea
    const laneScore =
      (goldDiff > 0 ? 1 : -1) +
      (csDiff > 0 ? 0.5 : -0.5) +
      (killsDiff > 0 ? 0.5 : -0.5) +
      (deathsDiff < 0 ? 0.5 : -0.5);

    const wonLane = laneScore > 0;

    return {
      focusCs,
      opponentCs,
      focusCsPerMin: focusCs / minutes,
      opponentCsPerMin: opponentCs / minutes,
      goldDiff,
      csDiff,
      killsDiff,
      deathsDiff,
      damageDiff,
      visionDiff,
      focusKda,
      opponentKda,
      wonLane,
      minutes,
    };
  }, [focusPlayer, opponent, gameDuration]);

  // Generar datos del gráfico
  const chartData = useMemo(() => {
    if (timeline) {
      return processTimelineData(
        timeline,
        focusPlayer.participantId,
        opponent.participantId,
        opponent.championName,
        version,
      );
    }
    return generateMockTimelineData(
      focusPlayer,
      opponent,
      gameDuration,
      version,
    );
  }, [focusPlayer, opponent, gameDuration, version, timeline]);

  // Calcular offset para gradiente (verde arriba de 0, rojo abajo)
  const gradientOffset = () => {
    const dataMax = Math.max(...chartData.map((i) => i.goldDiff));
    const dataMin = Math.min(...chartData.map((i) => i.goldDiff));

    if (dataMax <= 0) return 0;
    if (dataMin >= 0) return 1;

    return dataMax / (dataMax - dataMin);
  };

  const off = gradientOffset();

  return (
    <div className="bg-white/2 border border-white/10 rounded-xl overflow-visible animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-white/1 rounded-t-xl">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-purple-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-300">
            Fase de Líneas
          </h3>
        </div>
        <div
          className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider ${
            stats.wonLane
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-rose-500/20 text-rose-400"
          }`}
        >
          {stats.wonLane ? "Ganada" : "Perdida"}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* Columna Izquierda: Head to Head & Stats */}
        <div className="lg:col-span-1 border-b lg:border-b-0 lg:border-r border-white/5 p-4 flex flex-col gap-6">
          {/* Head to Head Visual */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-center gap-2">
              <div className="relative group">
                <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-emerald-500/50 shadow-lg relative z-10">
                  <img
                    src={getChampionImageUrl(focusPlayer.championName, version)}
                    alt={focusPlayer.championName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-black border border-emerald-500/50 flex items-center justify-center text-[10px] font-bold text-white z-20">
                  {focusPlayer.kills}
                </div>
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-white">
                  {focusPlayer.championName}
                </p>
                <p className="text-[10px] text-emerald-400 font-mono">
                  {formatSigned(stats.goldDiff)}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1 px-4">
              <span className="text-xl font-black text-white/10 italic">
                VS
              </span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="relative group">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-rose-500/50 shadow-lg grayscale-[0.3]">
                  <img
                    src={getChampionImageUrl(opponent.championName, version)}
                    alt={opponent.championName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-black border border-rose-500/50 flex items-center justify-center text-[10px] font-bold text-white z-20">
                  {opponent.kills}
                </div>
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-gray-400">
                  {opponent.championName}
                </p>
                <p className="text-[10px] text-rose-400 font-mono">Rival</p>
              </div>
            </div>
          </div>

          {/* Mini Stats */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/3 rounded p-2 text-center">
              <div className="text-[9px] text-gray-500 uppercase">KDA</div>
              <div className="text-sm font-bold text-white">
                {stats.focusKda.toFixed(2)}
              </div>
            </div>
            <div className="bg-white/3 rounded p-2 text-center">
              <div className="text-[9px] text-gray-500 uppercase">CS/min</div>
              <div className="text-sm font-bold text-white">
                {stats.focusCsPerMin.toFixed(1)}
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Gráfico */}
        <div className="lg:col-span-2 p-4 flex flex-col overflow-visible">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-bold text-white/40 bg-white/5 px-2 py-1 rounded uppercase tracking-wider">
              Ventaja de Oro (Duelo)
            </span>
          </div>

          <div className="relative w-full h-[200px] overflow-visible">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset={off} stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset={off} stopColor="#f43f5e" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#ffffff10"
                  vertical={false}
                />
                <XAxis
                  dataKey="minute"
                  tick={{ fontSize: 10, fill: "#525252" }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis hide domain={["auto", "auto"]} />
                <Tooltip
                  content={<CustomTooltip maxMinutes={stats.minutes} />}
                  allowEscapeViewBox={{ x: true, y: true }}
                />
                <ReferenceLine y={0} stroke="#ffffff20" strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="goldDiff"
                  stroke="#64748b"
                  strokeWidth={2}
                  fill="url(#splitColor)"
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
