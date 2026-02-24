export interface RankedStats {
  wins: number;
  losses: number;
  leaguePoints: number;
  tier?: string;
  rank?: string;
}

export interface SeasonStats {
  wins: number;
  losses: number;
  lp: number;
  tier: string;
  rank: string;
  winRate: number;
}

export interface SessionStats {
  wins: number;
  losses: number;
  lpChange: number;
  sessionStart: Date;
}

export interface GameEvent {
  EventID: number;
  EventName: string;
  EventTime: number;
  KillerName?: string;
  VictimName?: string;
  Assisters?: string[];
  TurretKilled?: string;
  DragonType?: string;
  Stolen?: string;
}

export interface JungleTimer {
  name: string;
  respawnTime: number;
  icon: string;
  side: "blue" | "red" | "neutral";
}

export interface RecentMatch {
  win: boolean;
  championId: number;
  championName: string;
  games: number;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  items: number[];
  spell1Id: number;
  spell2Id: number;
  perkPrimaryStyle: number;
  perkSubStyle: number;
  gameMode: string;
  gameDuration: number;
  lpChange?: number;
  matchId?: string;
}

export interface ProfileInfo {
  displayName: string;
  gameName: string;
  tagLine: string;
}

export interface ChampionStats {
  championId: number;
  championName: string;
  games: number;
  wins: number;
  kills: number;
  deaths: number;
  assists: number;
}

export interface AllyStatus {
  summonerName: string;
  championName: string;
  level: number;
  currentHealth: number;
  maxHealth: number;
  currentMana: number;
  maxMana: number;
  isDead: boolean;
  respawnTimer: number;
  team: string;
  ultimate: {
    displayName: string;
    cooldownSeconds: number;
    abilityLevel: number;
  };
  summonerSpells: {
    displayName: string;
    cooldownSeconds: number;
  }[];
}

export interface OverlayProps {}

export interface LobbyMember {
  summonerId: string;
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
  isReady: boolean;
  isLeader: boolean;
  position?: string;
  firstPositionPreference?: string;
  secondPositionPreference?: string;
  profileIconId?: number;
  summonerLevel?: number;
  rankTier?: string;
  rankDivision?: string;
  rankWins?: number;
  rankLosses?: number;
  rankLp?: number;
  playedTogetherCount?: number;
  lastPlayedDate?: string;
}

