import React, { useState, useEffect } from 'react';
import { Settings, Mic, MicOff, Monitor, Disc, Volume2, AlertTriangle } from 'lucide-react';
import { RecordingConfig, PRESETS } from '../types';
import { Button } from './Button';

interface RecorderViewProps {
  onStartRecording: (config: RecordingConfig) => void;
  isRecording: boolean;
  onStopRecording: () => void;
  duration: number;
}

export const RecorderView: React.FC<RecorderViewProps> = ({
  onStartRecording,
  isRecording,
  onStopRecording,
  duration,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('ULTRA_LOW');
  const [includeMic, setIncludeMic] = useState(true);
  const [systemVolume, setSystemVolume] = useState(2.0); // Default 200%
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);

  useEffect(() => {
    // Check mic permission initially
    navigator.permissions.query({ name: 'microphone' as PermissionName })
      .then(permissionStatus => {
        setHasMicPermission(permissionStatus.state === 'granted');
      })
      .catch(() => setHasMicPermission(null));
  }, []);

  const handleStart = () => {
    const preset = PRESETS[selectedPreset];
    onStartRecording({
      ...preset,
      includeMic,
      systemAudioVolume: systemVolume,
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getVolumeColor = (val: number) => {
    if (val <= 2.0) return 'text-emerald-400';
    if (val <= 4.0) return 'text-indigo-400';
    return 'text-amber-500';
  };

  if (isRecording) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-8 animate-in fade-in duration-500">
        <div className="relative">
          <div className="w-32 h-32 rounded-full border-4 border-slate-700 flex items-center justify-center relative">
             <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-pulse opacity-50"></div>
             <div className="text-4xl font-mono font-bold text-white tracking-wider">
               {formatDuration(duration)}
             </div>
          </div>
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-red-400 font-semibold uppercase tracking-widest text-sm animate-pulse">
            Recording
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <p className="text-slate-400 text-sm">Capturing screen {includeMic && '& audio'}...</p>
        </div>

        <Button 
          variant="danger" 
          onClick={onStopRecording}
          className="w-48 h-14 text-lg"
          icon={<div className="w-4 h-4 bg-white rounded-sm" />}
        >
          Stop Recording
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 max-w-md mx-auto w-full">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-indigo-500/20 mb-6">
          <Monitor className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-white">Start New Recording</h2>
        <p className="text-slate-400">Choose your compression settings and capture.</p>
      </div>

      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 space-y-6">
        {/* Preset Selection */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
            <Settings className="w-4 h-4" /> Compression Mode
          </label>
          <div className="grid gap-3">
            {Object.entries(PRESETS).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setSelectedPreset(key)}
                className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                  selectedPreset === key
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{config.name}</span>
                  <span className="text-xs opacity-70">
                    {config.fps} FPS • {Math.round(config.bitsPerSecond / 1000)} kbps
                  </span>
                </div>
                {selectedPreset === key && <div className="w-3 h-3 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />}
              </button>
            ))}
          </div>
        </div>

        {/* Audio Controls */}
        <div className="space-y-4 pt-2 border-t border-slate-700">
           {/* Mic Toggle */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
              <Mic className="w-4 h-4" /> Microphone
            </label>
            <button
              onClick={() => setIncludeMic(!includeMic)}
              className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                includeMic
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-100'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                {includeMic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                {includeMic ? 'Microphone On' : 'Microphone Off'}
              </span>
              <div className={`w-10 h-5 rounded-full relative transition-colors ${includeMic ? 'bg-emerald-500' : 'bg-slate-600'}`}>
                <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all duration-200 ${includeMic ? 'left-6' : 'left-1'}`} />
              </div>
            </button>
          </div>

          {/* System Audio Boost */}
          <div className="space-y-3">
             <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Volume2 className="w-4 h-4" /> System Volume Boost
                </label>
                <span className={`text-xs font-bold font-mono ${getVolumeColor(systemVolume)}`}>
                  {Math.round(systemVolume * 100)}%
                </span>
             </div>
             
             <div className="relative pt-1">
               <input
                 type="range"
                 min="0"
                 max="8" 
                 step="0.1"
                 value={systemVolume}
                 onChange={(e) => setSystemVolume(parseFloat(e.target.value))}
                 className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
               />
               <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                 <span>0%</span>
                 <span>100%</span>
                 <span>200%</span>
                 <span>400%</span>
                 <span>800%</span>
               </div>
             </div>

             {systemVolume > 4.0 && (
               <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                 <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                 <p className="text-xs text-amber-200/80">
                   <strong>Warning:</strong> Levels above 400% may cause significant audio distortion even with the safety limiter active.
                 </p>
               </div>
             )}
          </div>
        </div>
      </div>

      <Button 
        onClick={handleStart} 
        className="w-full h-12 text-lg font-semibold"
        icon={<Disc className="w-5 h-5 animate-pulse" />}
      >
        Start Recording
      </Button>
    </div>
  );
};