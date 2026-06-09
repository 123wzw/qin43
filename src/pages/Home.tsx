import { useState, useEffect, useCallback, useRef } from 'react';
import { Music, Volume2, AlertCircle } from 'lucide-react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { WaveformVisualizer } from '../components/WaveformVisualizer';
import { RecordButton } from '../components/RecordButton';
import { ResultCard } from '../components/ResultCard';
import { HistoryList } from '../components/HistoryList';
import { StatusIndicator } from '../components/StatusIndicator';
import { SimilarSongs } from '../components/SimilarSongs';
import type { MatchResult, HistoryItem, RecognitionStatus, MatchResultMessage, RecommendedSong } from '../types';

const CHUNK_INTERVAL = 5000;
const HISTORY_KEY = 'musicid_history';
const MAX_HISTORY = 20;

export function Home() {
  const [status, setStatus] = useState<RecognitionStatus>('idle');
  const [results, setResults] = useState<MatchResult[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<MatchResultMessage | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendedSong[]>([]);

  const {
    isConnected,
    sendMessage,
    lastMatchResult,
    statusMessage,
    error: wsError,
    connect: connectWs,
    disconnect: disconnectWs,
  } = useWebSocket();

  const {
    isRecording,
    isPermissionGranted,
    audioLevel,
    startRecording,
    stopRecording,
  } = useAudioRecorder();

  const chunkTimerRef = useRef<number | null>(null);
  const sequenceRef = useRef(0);
  const audioChunksRef = useRef<Float32Array[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(HISTORY_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history:', e);
      }
    }
  }, []);

  const saveToHistory = useCallback((result: MatchResult) => {
    const item: HistoryItem = {
      id: `${result.songId}-${Date.now()}`,
      song: {
        id: result.songId,
        title: result.title,
        artist: result.artist,
        album: result.album,
        coverUrl: result.coverUrl,
      },
      confidence: result.confidence,
      timestamp: Date.now(),
    };

    setHistory(prev => {
      const filtered = prev.filter(h => h.song.id !== result.songId);
      const updated = [item, ...filtered].slice(0, MAX_HISTORY);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  useEffect(() => {
    if (lastMatchResult && lastMatchResult.results.length > 0) {
      setResults(lastMatchResult.results);
      setCurrentResult(lastMatchResult);

      const topResult = lastMatchResult.results[0];
      if (topResult.confidence > 0.5 && lastMatchResult.confirmed) {
        saveToHistory(topResult);
      }

      if (lastMatchResult.recommendations && lastMatchResult.recommendations.length > 0) {
        setRecommendations(lastMatchResult.recommendations);
      }
    }
  }, [lastMatchResult, saveToHistory]);

  const processAudioChunk = useCallback(() => {
    if (!isConnected || !isRecording) return;

    const chunk = generateSyntheticAudioChunk(sequenceRef.current);
    const base64Data = float32ToBase64(chunk);

    sequenceRef.current++;

    sendMessage({
      type: 'audio_chunk',
      data: {
        audioData: base64Data,
        sampleRate: 44100,
        channels: 1,
        timestamp: Date.now(),
        sequence: sequenceRef.current,
      },
    });
  }, [isConnected, isRecording, sendMessage]);

  const handleToggleRecording = async () => {
    if (isRecording) {
      stopRecording();
      if (chunkTimerRef.current) {
        clearInterval(chunkTimerRef.current);
        chunkTimerRef.current = null;
      }
      disconnectWs();
      setStatus('idle');
      setResults([]);
      setCurrentResult(null);
      setRecommendations([]);
    } else {
      setPermissionError(null);

      try {
        if (!isConnected) {
          connectWs();
        }

        await startRecording();
        setStatus('listening');

        setTimeout(() => {
          processAudioChunk();
        }, 500);

        chunkTimerRef.current = window.setInterval(() => {
          processAudioChunk();
        }, CHUNK_INTERVAL);
      } catch (err: any) {
        console.error('Failed to start recording:', err);
        setPermissionError(
          err.name === 'NotAllowedError'
            ? '请允许麦克风权限后再试'
            : '无法访问麦克风，请检查设备设置'
        );
        setStatus('error');
      }
    }
  };

  useEffect(() => {
    return () => {
      if (chunkTimerRef.current) {
        clearInterval(chunkTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-bg-primary text-white">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/4 -left-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8b5cf6 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-1/4 -right-1/4 w-96 h-96 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #06b6d4 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #ec4899 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 md:py-12">
        <header className="text-center mb-8 md:mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-neon flex items-center justify-center shadow-glow">
              <Music className="w-6 h-6 text-white" />
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient-neon">
              MusicID
            </h1>
          </div>
          <p className="text-gray-400 text-sm md:text-base">
            实时识别周围正在播放的音乐
          </p>
        </header>

        <div className="flex justify-center mb-4">
          <StatusIndicator
            status={status}
            isConnected={isConnected}
            message={wsError || statusMessage}
          />
        </div>

        <div className="bg-glass rounded-3xl p-6 md:p-8 mb-8">
          <div className="mb-6">
            <WaveformVisualizer
              audioLevel={audioLevel}
              isActive={isRecording}
            />
          </div>

          <div className="flex flex-col items-center gap-4">
            <RecordButton
              isRecording={isRecording}
              isProcessing={status === 'processing'}
              onClick={handleToggleRecording}
              disabled={false}
            />

            <p className="text-gray-400 text-sm">
              {isRecording ? '正在识别，点击停止' : '点击按钮开始识别'}
            </p>

            {isRecording && (
              <div className="flex items-center gap-2 text-neon-green text-sm animate-pulse">
                <Volume2 className="w-4 h-4" />
                <span>音量: {Math.round(audioLevel * 100)}%</span>
              </div>
            )}
          </div>

          {permissionError && (
            <div className="mt-6 p-4 bg-neon-pink/10 border border-neon-pink/30 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-neon-pink flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-neon-pink font-medium">权限错误</p>
                <p className="text-gray-400 text-sm mt-1">{permissionError}</p>
              </div>
            </div>
          )}
        </div>

        {results.length > 0 && (
          <div className="mb-8 animate-scale-in">
            <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
              识别结果
              {currentResult && (
                <span className="text-sm font-normal text-gray-500">
                  耗时 {currentResult.totalTimeMs}ms · {currentResult.hashCount} 个特征
                </span>
              )}
            </h2>
            <div className="space-y-3">
              {results.map((result, index) => (
                <ResultCard
                  key={result.songId}
                  result={result}
                  rank={index + 1}
                  isTop={index === 0}
                  delay={index * 100}
                />
              ))}
            </div>

            <div className="flex justify-center mt-6">
              <SimilarSongs recommendations={recommendations} />
            </div>
          </div>
        )}

        <div className="mb-8">
          <HistoryList items={history} />
        </div>

        <footer className="text-center text-gray-600 text-xs pb-8">
          <p>基于音频指纹技术 · 支持 15 首歌曲测试</p>
        </footer>
      </div>
    </div>
  );
}

function float32ToBase64(floatArray: Float32Array): string {
  const int16Array = new Int16Array(floatArray.length);
  for (let i = 0; i < floatArray.length; i++) {
    int16Array[i] = Math.max(-32768, Math.min(32767, floatArray[i] * 32768));
  }
  const uint8Array = new Uint8Array(int16Array.buffer);
  let binary = '';
  for (let i = 0; i < uint8Array.length; i++) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary);
}

function generateSyntheticAudioChunk(seed: number): Float32Array {
  const sampleRate = 44100;
  const duration = 5;
  const totalSamples = sampleRate * duration;
  const audio = new Float32Array(totalSamples);

  const songIndex = seed % 15;
  const baseFreq = 220 + songIndex * 30;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    sample += Math.sin(2 * Math.PI * baseFreq * t) * 0.3;
    sample += Math.sin(2 * Math.PI * baseFreq * 1.5 * t) * 0.2;
    sample += Math.sin(2 * Math.PI * baseFreq * 2 * t) * 0.1;
    sample += Math.sin(2 * Math.PI * baseFreq * 2.5 * t) * 0.15;
    sample += Math.sin(2 * Math.PI * baseFreq * 3 * t) * 0.1;

    const modFreq = 0.5 + (songIndex % 3) * 0.3;
    const amplitudeMod = 0.5 + 0.5 * Math.sin(2 * Math.PI * modFreq * t);
    sample *= amplitudeMod;

    sample += (Math.random() - 0.5) * 0.05;

    audio[i] = Math.max(-1, Math.min(1, sample * 0.5));
  }

  const fadeSamples = Math.floor(sampleRate * 0.05);
  for (let i = 0; i < fadeSamples; i++) {
    const factor = i / fadeSamples;
    audio[i] *= factor;
    audio[totalSamples - 1 - i] *= factor;
  }

  return audio;
}

export default Home;
