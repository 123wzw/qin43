export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  durationSeconds?: number;
  genre?: string;
  bpm?: number;
  key?: string;
  energy?: number;
  danceability?: number;
  valence?: number;
}

export interface MatchResult {
  songId: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  confidence: number;
  matchedHashes: number;
  matchTimeMs: number;
}

export interface RecommendedSong {
  song: Song;
  similarity: number;
  reasons: string[];
}

export interface WSMessage {
  type: string;
  data?: any;
  error?: string;
}

export interface MatchResultMessage {
  requestId: string;
  sequence: number;
  results: MatchResult[];
  totalTimeMs: number;
  hashCount: number;
  confirmed: boolean;
  consecutiveMatches: number;
  recommendations?: RecommendedSong[];
}

export interface HistoryItem {
  id: string;
  song: Song;
  confidence: number;
  timestamp: number;
}

export type RecognitionStatus = 'idle' | 'connecting' | 'listening' | 'processing' | 'error';
