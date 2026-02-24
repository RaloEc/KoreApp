interface RankedQueue {
  queueType: string;
  tier: string;
  division: string;
  leaguePoints: number;
  wins: number;
  losses: number;
}

interface RankedData {
  queues: RankedQueue[];
}

interface PlayerCardProps {
  displayName: string;
  tagLine?: string;
  summonerLevel: number;
  profileIconId: number;
  phase: string;
  ranked: RankedData | null;
}

// Utilidades para obtener colores y nombres de tier
function getTierDisplayName(tier: string): string {
  const tierMap: Record<string, string> = {
    IRON: "Hierro",
    BRONZE: "Bronce",
    SILVER: "Plata",
    GOLD: "Oro",
    PLATINUM: "Platino",
    EMERALD: "Esmeralda",
    DIAMOND: "Diamante",
    MASTER: "Maestro",
    GRANDMASTER: "Gran Maestro",
    CHALLENGER: "Retador",
    UNRANKED: "Sin Rango",
  };
  return tierMap[tier.toUpperCase()] || tier;
}

function getRankEmblemUrl(tier: string): string {
  const tierUpper = tier.toUpperCase();
  const tierLower = tier.toLowerCase();

  if (tierUpper === "UNRANKED" || !tier) {
    return "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/unranked.png";
  }

  // URL correcta según la documentación
  return `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/${tierLower}.png`;
}

function getTierColor(tier: string): string {
  const colors: Record<string, string> = {
    IRON: "#a09b8c",
    BRONZE: "#cd7f32",
    SILVER: "#c0c0c0",
    GOLD: "#ffd700",
    PLATINUM: "#e5e4e2",
    EMERALD: "#00cf80",
    DIAMOND: "#b9f2ff",
    MASTER: "#9d4edd",
    GRANDMASTER: "#ff0000",
    CHALLENGER: "#0099ff",
    UNRANKED: "#808080",
  };
  return colors[tier.toUpperCase()] || "#808080";
}

function calculateWinrate(wins: number, losses: number): number {
  const total = wins + losses;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}

function getWinrateColor(winrate: number): string {
  if (winrate >= 55) return "bg-emerald-600";
  if (winrate >= 50) return "bg-emerald-500";
  if (winrate >= 45) return "bg-yellow-500";
  return "bg-red-500";
}

export function PlayerCard({
  displayName,
  tagLine,
  summonerLevel,
  profileIconId,
  ranked,
}: PlayerCardProps) {
  const iconUrl = `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/profile-icons/${profileIconId}.jpg`;

  const soloQ =
    ranked?.queues?.find((q) => q.queueType === "RANKED_SOLO_5x5") || null;
  const flexQ =
    ranked?.queues?.find((q) => q.queueType === "RANKED_FLEX_SR") ||
    ranked?.queues?.find((q) => q.queueType === "RANKED_FLEX_5x5") ||
    null;

  const queueStats = [
    {
      id: "solo",
      label: "Ranked Solo/Duo",
      data: soloQ,
    },
    {
      id: "flex",
      label: "Ranked Flex",
      data: flexQ,
    },
  ].map((queue) => {
    const tier = queue.data?.tier?.toUpperCase() || "UNRANKED";
    const division = queue.data?.division !== "NA" ? queue.data?.division : "";
    const lp = queue.data?.leaguePoints ?? 0;
    const wins = queue.data?.wins ?? 0;
    const losses = queue.data?.losses ?? 0;

    return {
      ...queue,
      tier,
      division,
      lp,
      wins,
      losses,
      tierName: getTierDisplayName(tier),
      tierColor: getTierColor(tier),
      emblemUrl: getRankEmblemUrl(tier),
      winrate: calculateWinrate(wins, losses),
      hasData: tier !== "UNRANKED" || lp > 0 || wins + losses > 0,
    };
  });

  const soloWinrate = queueStats[0].winrate;
  const soloTierColor = queueStats[0].tierColor;

  return (
    <div className="w-full">
      {/* Main Card */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.05] shadow-2xl bg-gradient-to-br from-[#0d0d0f] via-[#080809] to-[#000000]">
        {/* Animated gradient background based on tier */}
        <div
          className="absolute inset-0 opacity-20 animate-pulse"
          style={{
            background: `radial-gradient(ellipse at top left, ${soloTierColor}40 0%, transparent 50%), radial-gradient(ellipse at bottom right, ${soloTierColor}30 0%, transparent 50%)`,
          }}
        ></div>

        <div className="relative z-10 p-6 md:p-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 w-full md:items-center">
            {/* Left: Profile Section */}
            <div className="flex flex-col md:flex-row items-center md:items-center gap-5 md:gap-6 flex-1">
              {/* Profile Icon */}
              <div className="relative flex-shrink-0">
                <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-full border-[3px] border-white/20 shadow-2xl overflow-hidden bg-gray-800">
                  <img
                    src={iconUrl}
                    alt="Ícono del invocador"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/profile-icons/29.jpg";
                    }}
                  />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-black text-white text-xs font-bold px-3 py-1 rounded-full border-2 border-white/30 shadow-xl whitespace-nowrap">
                  Nivel {summonerLevel}
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 text-center md:text-left space-y-3 min-w-0 w-full flex flex-col justify-center">
                <div>
                  <h3 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg truncate">
                    {displayName}
                    <span className="text-gray-500 font-normal ml-2 text-xl md:text-2xl">
                      #{tagLine || "KORE"}
                    </span>
                  </h3>
                  <div className="flex items-center justify-center md:justify-start gap-2 mt-2">
                    <span className="text-sm font-semibold text-gray-400 uppercase tracking-widest">
                      Latinoamérica
                    </span>
                  </div>
                </div>

                {/* Winrate Bar */}
                {soloQ && (
                  <div className="max-w-xs mx-auto md:mx-0">
                    <div className="flex justify-between text-xs mb-1.5 font-bold">
                      <span
                        className={
                          soloWinrate >= 50
                            ? "text-emerald-400"
                            : "text-gray-400"
                        }
                      >
                        Winrate {soloWinrate}%
                      </span>
                      <span className="text-gray-500">
                        {soloQ.wins}V - {soloQ.losses}D
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden bg-white/10">
                      <div
                        className={`h-full rounded-full ${getWinrateColor(
                          soloWinrate,
                        )} shadow-[0_0_12px_rgba(16,185,129,0.4)]`}
                        style={{ width: `${soloWinrate}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Queue Rankings */}
            <div className="w-full md:max-w-sm">
              <div className="grid grid-cols-2 gap-3 w-full">
                {queueStats.map((queue) => (
                  <div
                    key={queue.id}
                    className="relative overflow-hidden rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl px-4 py-4 flex flex-col items-center text-center gap-2 hover:bg-white/10 hover:border-white/20 transition-all duration-300"
                  >
                    {/* Queue Label */}
                    <div className="text-[9px] uppercase tracking-wider text-white/40 font-bold">
                      {queue.id === "solo" ? "Solo/Duo" : "Flex"}
                    </div>

                    {/* Emblem */}
                    <div className="relative w-24 h-24">
                      <img
                        src={queue.emblemUrl}
                        alt={`${queue.label} emblem`}
                        className="w-full h-full object-contain drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/unranked.png";
                        }}
                      />
                    </div>

                    {/* Stats - Tier, Division and LP on same line */}
                    <div className="space-y-1">
                      <p
                        className="text-sm font-bold"
                        style={{ color: queue.tierColor }}
                      >
                        {queue.tierName} {queue.division} - {queue.lp}LP
                      </p>
                      <p className="text-[11px] text-white/50 font-semibold">
                        {queue.hasData ? (
                          <span>
                            {queue.wins}V - {queue.losses}D
                          </span>
                        ) : (
                          <span className="text-white/20">Sin datos</span>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
