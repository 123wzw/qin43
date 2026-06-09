import { Music, History } from 'lucide-react';
import type { HistoryItem } from '../types';

interface HistoryListProps {
  items: HistoryItem[];
  onItemClick?: (item: HistoryItem) => void;
}

export function HistoryList({ items, onItemClick }: HistoryListProps) {
  if (items.length === 0) {
    return (
      <div className="py-8 text-center">
        <History className="w-12 h-12 mx-auto text-gray-600 mb-3" />
        <p className="text-gray-500 text-sm">暂无识别记录</p>
        <p className="text-gray-600 text-xs mt-1">开始识别后，记录将显示在这里</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2">
        <History className="w-4 h-4" />
        识别历史
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item, index) => (
          <button
            key={item.id}
            onClick={() => onItemClick?.(item)}
            className="bg-glass rounded-xl p-3 flex items-center gap-3 hover:shadow-glow transition-all duration-300 text-left group"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            {item.song.coverUrl ? (
              <img
                src={item.song.coverUrl}
                alt={item.song.title}
                className="w-12 h-12 rounded-lg object-cover flex-shrink-0 group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                <Music className="w-6 h-6 text-neon-purple" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white text-sm truncate">
                {item.song.title}
              </p>
              <p className="text-gray-500 text-xs truncate">
                {item.song.artist}
              </p>
              <p className="text-gray-600 text-xs mt-0.5">
                {formatTime(item.timestamp)} · {Math.round(item.confidence * 100)}%
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins}分钟前`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}小时前`;

  return date.toLocaleDateString();
}
