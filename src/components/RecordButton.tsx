import { Mic, Square } from 'lucide-react';

interface RecordButtonProps {
  isRecording: boolean;
  isProcessing?: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export function RecordButton({ isRecording, isProcessing, onClick, disabled }: RecordButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        relative w-28 h-28 md:w-36 md:h-36 rounded-full
        flex items-center justify-center
        transition-all duration-300 ease-out
        focus:outline-none focus:ring-4 focus:ring-neon-purple/30
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-105 active:scale-95'}
        ${isRecording
          ? 'bg-gradient-to-br from-neon-pink to-neon-purple'
          : 'bg-gradient-to-br from-neon-purple to-neon-cyan'
        }
      `}
      style={{
        boxShadow: isRecording
          ? '0 0 60px rgba(236, 72, 153, 0.5), 0 0 100px rgba(139, 92, 246, 0.3)'
          : '0 0 40px rgba(139, 92, 246, 0.4), 0 0 80px rgba(6, 182, 212, 0.2)',
      }}
    >
      {isRecording && (
        <>
          <div
            className="absolute inset-0 rounded-full animate-ping opacity-30"
            style={{
              background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            }}
          />
          <div
            className="absolute -inset-2 rounded-full opacity-20 animate-pulse"
            style={{
              background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            }}
          />
        </>
      )}

      {isProcessing && (
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-white/30 animate-spin" />
      )}

      <div className="relative z-10">
        {isRecording ? (
          <Square className="w-10 h-10 md:w-12 md:h-12 text-white" fill="white" />
        ) : (
          <Mic className="w-10 h-10 md:w-12 md:h-12 text-white" />
        )}
      </div>
    </button>
  );
}
