import { useState, useRef, useCallback, useEffect } from 'react';

interface UseAudioRecorderReturn {
  isRecording: boolean;
  isPermissionGranted: boolean;
  audioLevel: number;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  getAudioChunk: () => Promise<Float32Array | null>;
  stream: MediaStream | null;
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const audioDataRef = useRef<Float32Array | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 44100,
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      streamRef.current = stream;
      setIsPermissionGranted(true);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      audioDataRef.current = new Float32Array(bufferLength);

      const scriptProcessor = audioContext.createScriptProcessor(2048, 1, 1);
      source.connect(scriptProcessor);
      scriptProcessor.connect(audioContext.destination);
      scriptProcessorRef.current = scriptProcessor;

      setIsRecording(true);

      const updateLevel = () => {
        if (!analyserRef.current || !audioDataRef.current) return;

        analyserRef.current.getFloatTimeDomainData(audioDataRef.current);

        let sum = 0;
        for (let i = 0; i < audioDataRef.current.length; i++) {
          sum += audioDataRef.current[i] * audioDataRef.current[i];
        }
        const rms = Math.sqrt(sum / audioDataRef.current.length);
        setAudioLevel(Math.min(1, rms * 5));

        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (err) {
      console.error('Failed to start recording:', err);
      throw err;
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    audioDataRef.current = null;

    setIsRecording(false);
    setAudioLevel(0);
  }, []);

  const getAudioChunk = useCallback(async (): Promise<Float32Array | null> => {
    if (!analyserRef.current || !audioContextRef.current) return null;

    const sampleRate = audioContextRef.current.sampleRate;
    const duration = 5;
    const totalSamples = sampleRate * duration;

    const audioBuffer = audioContextRef.current.createBuffer(1, totalSamples, sampleRate);
    const bufferData = audioBuffer.getChannelData(0);

    let offset = 0;
    const chunkSize = 2048;

    while (offset < totalSamples) {
      if (!analyserRef.current) break;

      const tempData = new Float32Array(analyserRef.current.fftSize);
      analyserRef.current.getFloatTimeDomainData(tempData);

      const copyLength = Math.min(chunkSize, totalSamples - offset);
      bufferData.set(tempData.slice(0, copyLength), offset);
      offset += copyLength;

      await new Promise(resolve => setTimeout(resolve, chunkSize / sampleRate * 1000));
    }

    return bufferData;
  }, []);

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  return {
    isRecording,
    isPermissionGranted,
    audioLevel,
    startRecording,
    stopRecording,
    getAudioChunk,
    stream: streamRef.current,
  };
}
