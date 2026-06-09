import { Music, Clock, Disc } from 'lucide-react';
import type { MatchResult } from '../types';

interface ResultCardProps {
  result: MatchResult;
  rank?: number;
  isTop?: boolean;
  delay?: number;
}

export function ResultCard({ result, rank = 1, isTop = false, delay = 0 }: ResultCardProps) {
  const confidencePercent = Math.round(result.confidence * 100);

  const getConfidenceColor = (conf: number) => {
    if (conf >= 0.7) return 'from-neon-green to-emerald-400';
    if (conf >= 0.4) return 'from-neon-cyan to-neon-purple';
    return 'from-gray-500 to-gray-400';
  };

  return (
    <div
      className={`
        relative bg-glass rounded-2xl p-4 md:p-5
        transition-all duration-300
        hover:shadow-glow hover:scale-[1.02]
        animate-fade-in-up
        ${isTop ? 'ring-2 ring-neon-purple/50' : ''}
      `}
      style={{ animationDelay: `${delay}ms` }}
    >
      {isTop && (
        <div className="absolute -top-2 -left-2 w-8 h-8 bg-gradient-to-br from-neon-purple to-neon-pink rounded-full flex items-center justify-center text-sm font-bold text-white shadow-lg">
          {rank}
        </div>
      )}

      <div className="flex gap-4">
        <div className="relative flex-shrink-0">
          {result.coverUrl ? (
            <img
              src={result.coverUrl}
              alt={result.title}
              className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover shadow-lg"
            />
          ) : (
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl bg-bg-tertiary flex items-center justify-center">
              <Music className="w-8 h-8 text-neon-purple" />
            </div>
          )}
          {isTop && (
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-neon-green rounded-full flex items-center justify-center">
              <Disc className="w-3 h-3 text-white" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-white text-base md:text-lg truncate">
            {result.title}
          </h3>
          <p className="text-gray-400 text-sm truncate mt-0.5">
            {result.artist}
          </p>
          {result.album && (
            <p className="text-gray-500 text-xs truncate mt-0.5">
              {result.album}
            </p>
          )}

          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span>置信度</span>
              <span className="font-mono text-white">{confidencePercent}%</span>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${getConfidenceColor(result.confidence)} rounded-full transition-all duration-1000 ease-out`}
                style={{ width: `${confidencePercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {result.matchTimeMs.toFixed(0)}ms
            </span>
            <span>
              匹配 {result.matchedHashes} 个特征点
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
