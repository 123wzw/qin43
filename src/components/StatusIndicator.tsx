import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import type { RecognitionStatus } from '../types';

interface StatusIndicatorProps {
  status: RecognitionStatus;
  isConnected: boolean;
  message?: string | null;
}

export function StatusIndicator({ status, isConnected, message }: StatusIndicatorProps) {
  const getStatusText = () => {
    if (message) return message;

    switch (status) {
      case 'idle':
        return '准备就绪';
      case 'connecting':
        return '连接中...';
      case 'listening':
        return '正在监听...';
      case 'processing':
        return '识别中...';
      case 'error':
        return '发生错误';
      default:
        return '';
    }
  };

  const getStatusColor = () => {
    if (!isConnected) return 'text-gray-500';

    switch (status) {
      case 'idle':
        return 'text-neon-cyan';
      case 'connecting':
      case 'processing':
        return 'text-neon-purple';
      case 'listening':
        return 'text-neon-green animate-pulse';
      case 'error':
        return 'text-neon-pink';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      {status === 'processing' ? (
        <Loader2 className="w-4 h-4 animate-spin text-neon-purple" />
      ) : isConnected ? (
        <Wifi className={`w-4 h-4 ${getStatusColor()}`} />
      ) : (
        <WifiOff className="w-4 h-4 text-gray-500" />
      )}
      <span className={getStatusColor()}>{getStatusText()}</span>
    </div>
  );
}
