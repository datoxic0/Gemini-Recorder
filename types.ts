export interface RecordingConfig {
  fps: number;
  bitsPerSecond: number;
  includeMic: boolean;
  systemAudioVolume: number;
  name: string;
}

export enum AppState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  REVIEW = 'REVIEW',
}

export interface AnalysisMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export const PRESETS: Record<string, Omit<RecordingConfig, 'systemAudioVolume'>> = {
  ULTRA_LOW: {
    name: 'Ultra Low (~1MB/min)',
    fps: 15,
    bitsPerSecond: 150000, // ~150kbps
    includeMic: true,
  },
  BALANCED: {
    name: 'Balanced (Social Media)',
    fps: 24,
    bitsPerSecond: 1000000, // ~1Mbps
    includeMic: true,
  },
  HIGH_QUALITY: {
    name: 'High Quality',
    fps: 30,
    bitsPerSecond: 2500000, // ~2.5Mbps
    includeMic: true,
  },
};