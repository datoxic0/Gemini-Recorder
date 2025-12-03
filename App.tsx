import React, { useState, useRef, useCallback, useEffect } from 'react';
import { AppState, RecordingConfig } from './types';
import { RecorderView } from './components/RecorderView';
import { ReviewView } from './components/ReviewView';
import { Video, Zap, Download } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    });
  };

  const startRecording = useCallback(async (config: RecordingConfig) => {
    try {
      // 1. Get Screen Stream
      // CRITICAL FIX: Explicitly disable audio processing. 
      // Browsers default echoCancellation to TRUE, which causes system audio (music/games) to fade out.
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: config.fps,
        },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          // @ts-ignore - Google specific constraint to prevent auto-ducking
          googAutoGainControl: false, 
        } as any 
      });

      // Double-check: Apply constraints to the track itself to ensure the browser respects it
      const audioTrack = displayStream.getAudioTracks()[0];
      if (audioTrack) {
        try {
          await audioTrack.applyConstraints({
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          });
        } catch (err) {
          console.log("Could not apply audio constraints to system track:", err);
        }
      }

      // 2. Get Mic Stream (only if requested and available)
      let micStream: MediaStream | null = null;
      if (config.includeMic) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
             audio: {
               echoCancellation: false,
               noiseSuppression: false,
               autoGainControl: false,
             }
          });
        } catch (err) {
          console.warn("Mic permission denied or not found - proceeding with system audio only", err);
        }
      }

      // 3. Audio Mixing with AudioContext
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const destination = audioContext.createMediaStreamDestination();
      
      // Master Compressor to maximize volume (limit peaks while boosting low signals)
      // This ensures the audio feels "always at 100%" regardless of source level.
      const compressor = audioContext.createDynamicsCompressor();
      compressor.threshold.value = -20; 
      compressor.knee.value = 30;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;
      
      // Connect compressor to destination
      compressor.connect(destination);

      const hasSystemAudio = displayStream.getAudioTracks().length > 0;
      const hasMicAudio = micStream && micStream.getAudioTracks().length > 0;
      let hasMixedAudio = false;

      if (hasSystemAudio) {
        const sysSource = audioContext.createMediaStreamSource(displayStream);
        const sysGain = audioContext.createGain();
        
        // BOOST SYSTEM AUDIO:
        // Use user configuration or default to 2.0 (200%)
        sysGain.gain.value = config.systemAudioVolume || 2.0; 
        
        sysSource.connect(sysGain).connect(compressor);
        hasMixedAudio = true;
      }

      if (hasMicAudio && micStream) {
        const micSource = audioContext.createMediaStreamSource(micStream);
        const micGain = audioContext.createGain();
        micGain.gain.value = 1.2; // Slight boost for mic
        
        micSource.connect(micGain).connect(compressor);
        hasMixedAudio = true;
      }

      // 4. Combine Tracks
      // If we have mixed audio, use that. Otherwise fallback to raw tracks (though mixing is safer).
      const tracks = [
        ...displayStream.getVideoTracks(),
        ...(hasMixedAudio ? destination.stream.getAudioTracks() : [])
      ];
      
      const combinedStream = new MediaStream(tracks);

      // 5. Init Recorder
      const mimeTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus', 
        'video/webm'
      ];
      const selectedMime = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: selectedMime,
        videoBitsPerSecond: config.bitsPerSecond,
      });

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const fullBlob = new Blob(chunksRef.current, { type: selectedMime });
        setVideoBlob(fullBlob);
        setAppState(AppState.REVIEW);
        
        // Cleanup all streams
        combinedStream.getTracks().forEach(track => track.stop());
        displayStream.getTracks().forEach(track => track.stop());
        if (micStream) micStream.getTracks().forEach(track => track.stop());
        
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }

        if (timerRef.current) clearInterval(timerRef.current);
      };

      // Handle user stopping via browser UI (e.g. "Stop Sharing" button)
      displayStream.getVideoTracks()[0].onended = () => {
         stopRecording();
      };

      recorder.start(1000); // Collect chunks every second
      setAppState(AppState.RECORDING);
      setDuration(0);
      
      timerRef.current = window.setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Error starting recording:", err);
      alert("Failed to start recording. Please ensure permissions are granted.");
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const handleDiscard = () => {
    setVideoBlob(null);
    setAppState(AppState.IDLE);
    setDuration(0);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Video className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Gemini Recorder</h1>
              <p className="text-xs text-slate-400 font-medium">Smart Screen Capture</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {installPrompt && (
              <button 
                onClick={handleInstallClick}
                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-full text-xs font-medium text-white transition-colors shadow-lg shadow-indigo-500/20"
              >
                <Download className="w-3 h-3" />
                Install App
              </button>
            )}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 rounded-full border border-indigo-500/20">
              <Zap className="w-3 h-3 text-indigo-400 fill-indigo-400" />
              <span className="text-xs font-medium text-indigo-300">Powered by Gemini 2.5 Flash</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {appState === AppState.IDLE && (
          <div className="animate-in fade-in zoom-in duration-300">
            <RecorderView 
              isRecording={false}
              onStartRecording={startRecording}
              onStopRecording={() => {}}
              duration={0}
            />
          </div>
        )}

        {appState === AppState.RECORDING && (
          <RecorderView 
            isRecording={true}
            onStartRecording={() => {}}
            onStopRecording={stopRecording}
            duration={duration}
          />
        )}

        {appState === AppState.REVIEW && videoBlob && (
          <ReviewView 
            videoBlob={videoBlob}
            onDiscard={handleDiscard}
          />
        )}
      </main>
    </div>
  );
};

export default App;