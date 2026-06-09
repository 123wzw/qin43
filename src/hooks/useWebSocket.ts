import { useState, useRef, useCallback, useEffect } from 'react';
import type { WSMessage, MatchResultMessage, HistoryItem } from '../types';

const SESSION_STORAGE_KEY = 'musicid_session_id';

const getWsUrl = (sessionId?: string): string => {
  const baseUrl = import.meta.env.VITE_WS_URL;
  let wsUrl: string;

  if (baseUrl) {
    wsUrl = baseUrl;
  } else {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    wsUrl = `${protocol}//${host}/ws`;
  }

  if (sessionId) {
    const separator = wsUrl.includes('?') ? '&' : '?';
    wsUrl = `${wsUrl}${separator}session_id=${encodeURIComponent(sessionId)}`;
  }

  return wsUrl;
};

interface UseWebSocketReturn {
  isConnected: boolean;
  isResumed: boolean;
  sessionId: string | null;
  sendMessage: (message: WSMessage) => void;
  lastMatchResult: MatchResultMessage | null;
  statusMessage: string | null;
  error: string | null;
  connect: () => void;
  disconnect: () => void;
  serverHistory: HistoryItem[];
}

export function useWebSocket(): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isResumed, setIsResumed] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lastMatchResult, setLastMatchResult] = useState<MatchResultMessage | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverHistory, setServerHistory] = useState<HistoryItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const manualDisconnectRef = useRef(false);

  const getStoredSessionId = (): string | null => {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  };

  const storeSessionId = (id: string): void => {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  };

  const clearStoredSessionId = (): void => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    manualDisconnectRef.current = false;
    setError(null);
    setStatusMessage('连接中...');

    try {
      const storedId = getStoredSessionId();
      const wsUrl = getWsUrl(storedId || undefined);

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as WSMessage;

          switch (message.type) {
            case 'ready':
              setSessionId(message.data.sessionId);
              storeSessionId(message.data.sessionId);
              setIsResumed(message.data.isResumed);
              setStatusMessage(message.data.isResumed ? '已恢复会话' : '已连接');

              if (message.data.recentHistory && message.data.recentHistory.length > 0) {
                setServerHistory(message.data.recentHistory.map((item: any) => ({
                  id: `${item.songId}-${Date.now()}-${Math.random()}`,
                  song: {
                    id: item.songId,
                    title: item.title,
                    artist: item.artist,
                    album: item.album,
                    coverUrl: item.coverUrl,
                  },
                  confidence: item.confidence,
                  timestamp: Date.now(),
                })));
              }

              setTimeout(() => setStatusMessage(null), 1500);
              break;

            case 'match_result':
              setLastMatchResult({
                ...message.data,
                results: message.data.results,
              } as MatchResultMessage);
              setStatusMessage(null);
              break;

            case 'processing':
              setStatusMessage('识别中...');
              break;

            case 'duplicate':
              break;

            case 'error':
              setError(message.error || '未知错误');
              setTimeout(() => setError(null), 3000);
              break;

            default:
              break;
          }
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };

      ws.onclose = (event) => {
        setIsConnected(false);
        setLastMatchResult(null);
        setIsResumed(false);

        if (manualDisconnectRef.current) {
          setStatusMessage(null);
          clearStoredSessionId();
          return;
        }

        if (reconnectAttemptsRef.current < 8) {
          reconnectAttemptsRef.current++;
          const delay = Math.min(1000 * Math.pow(1.5, reconnectAttemptsRef.current - 1), 15000);
          setStatusMessage(`连接断开，${Math.ceil(delay / 1000)}秒后重连...`);

          reconnectTimerRef.current = window.setTimeout(() => {
            connect();
          }, delay);
        } else {
          setError('连接失败，请刷新页面重试');
          clearStoredSessionId();
        }
      };

      ws.onerror = () => {
        setError('WebSocket 连接错误');
      };
    } catch (e) {
      setError('无法创建 WebSocket 连接');
    }
  }, []);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;

    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnected(false);
    setLastMatchResult(null);
    setStatusMessage(null);
    setError(null);
    setIsResumed(false);
    reconnectAttemptsRef.current = 0;
  }, []);

  const sendMessage = useCallback((message: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  useEffect(() => {
    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    isConnected,
    isResumed,
    sessionId,
    sendMessage,
    lastMatchResult,
    statusMessage,
    error,
    connect,
    disconnect,
    serverHistory,
  };
}
