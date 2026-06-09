import type { RecommendedSong as RecommendedSongType } from '../types';

interface SimilarSongsProps {
  recommendations: RecommendedSongType[];
}

export function SimilarSongs({ recommendations }: SimilarSongsProps) {
  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 w-full max-w-md">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-6 bg-gradient-to-b from-cyan-400 to-purple-500 rounded-full" />
        <h3 className="text-lg font-bold text-white">
          相似歌曲推荐
        </h3>
        <span className="text-xs text-cyan-400/70 ml-auto">
          基于流派 · BPM · 调性
        </span>
      </div>

      <div className="space-y-3">
        {recommendations.map((rec, index) => (
          <div
            key={rec.song.id}
            className="relative group bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-3 hover:bg-white/10 hover:border-cyan-400/30 transition-all duration-300 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                <img
                  src={rec.song.coverUrl}
                  alt={rec.song.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute bottom-1 left-1 text-[10px] font-bold text-white/80">
                  #{index + 1}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-white text-sm truncate">
                    {rec.song.title}
                  </h4>
                  <span className="flex-shrink-0 px-1.5 py-0.5 text-[10px] font-medium bg-cyan-500/20 text-cyan-300 rounded-full">
                    {Math.round(rec.similarity * 100)}% 匹配
                  </span>
                </div>
                <p className="text-xs text-white/50 truncate mt-0.5">
                  {rec.song.artist}
                </p>
              </div>
            </div>

            {rec.reasons && rec.reasons.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {rec.reasons.map((reason, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-purple-500/15 text-purple-300 rounded-full border border-purple-500/20"
                  >
                    <span className="w-1 h-1 rounded-full bg-purple-400" />
                    {reason}
                  </span>
                ))}
              </div>
            )}

            {rec.song.bpm && (
              <div className="mt-2 flex items-center gap-3 text-[10px] text-white/40">
                <span>BPM: {rec.song.bpm}</span>
                {rec.song.key && <span>调: {rec.song.key}</span>}
                {rec.song.genre && <span>流派: {rec.song.genre}</span>}
              </div>
            )}

            <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-purple-500/5 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[10px] text-white/30 text-center">
        推荐基于音频特征相似度，仅供参考
      </p>
    </div>
  );
}
