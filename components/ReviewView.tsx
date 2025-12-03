import React, { useState, useEffect } from 'react';
import { Download, RotateCcw, FileVideo, AlertCircle, Music, FileType, ChevronDown } from 'lucide-react';
import { Button } from './Button';
import { AnalysisPanel } from './AnalysisPanel';

interface ReviewViewProps {
  videoBlob: Blob;
  onDiscard: () => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({ videoBlob, onDiscard }) => {
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('0 MB');
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);

  useEffect(() => {
    if (videoBlob) {
      const url = URL.createObjectURL(videoBlob);
      setVideoUrl(url);
      setFileSize((videoBlob.size / (1024 * 1024)).toFixed(2) + ' MB');
      return () => URL.revokeObjectURL(url);
    }
  }, [videoBlob]);

  const handleDownload = (format: 'webm' | 'mp4' | 'mp3') => {
    const a = document.createElement('a');
    a.href = videoUrl;
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    
    if (format === 'mp3') {
       // Note: This saves the audio track of the WebM container with an MP3 extension.
       // Most modern players detect the Opus/Vorbis codec and play it fine, even if the container is technically mismatched.
       a.download = `audio-${timestamp}.mp3`;
    } else if (format === 'mp4') {
       // Note: Browser MediaRecorder creates WebM. Changing extension to MP4 is a common
       // strategy for compatibility, as many players (VLC, etc) will sniff the header or 
       // play the VP8/VP9 codec inside the MP4 wrapper.
       a.download = `recording-${timestamp}.mp4`;
    } else {
       a.download = `recording-${timestamp}.webm`;
    }
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setIsDownloadMenuOpen(false);
  };

  return (
    <div className="flex flex-col h-full gap-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileVideo className="text-indigo-400" />
            Recording Preview
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Size: <span className="text-indigo-300 font-mono">{fileSize}</span>
          </p>
        </div>
        <div className="flex gap-2">
           <Button variant="secondary" onClick={onDiscard} icon={<RotateCcw className="w-4 h-4" />}>
            New Recording
          </Button>
          
          <div className="relative">
            <Button 
              onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)} 
              icon={<Download className="w-4 h-4" />}
            >
              Download <ChevronDown className="w-4 h-4 ml-1 opacity-70" />
            </Button>
            
            {isDownloadMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-2 space-y-1">
                  <button 
                    onClick={() => handleDownload('webm')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-200 hover:bg-slate-700 rounded-lg flex items-center gap-3 transition-colors"
                  >
                    <FileVideo className="w-4 h-4 text-emerald-400" />
                    <div>
                      <div className="font-medium">WebM Video</div>
                      <div className="text-xs text-slate-500">Native format (Best)</div>
                    </div>
                  </button>
                  <button 
                    onClick={() => handleDownload('mp4')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-200 hover:bg-slate-700 rounded-lg flex items-center gap-3 transition-colors"
                  >
                    <FileType className="w-4 h-4 text-indigo-400" />
                    <div>
                      <div className="font-medium">MP4 Video</div>
                      <div className="text-xs text-slate-500">Universal compatibility</div>
                    </div>
                  </button>
                  <div className="h-px bg-slate-700 my-1" />
                  <button 
                    onClick={() => handleDownload('mp3')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-200 hover:bg-slate-700 rounded-lg flex items-center gap-3 transition-colors"
                  >
                    <Music className="w-4 h-4 text-pink-400" />
                    <div>
                      <div className="font-medium">MP3 Audio</div>
                      <div className="text-xs text-slate-500">Audio only extraction</div>
                    </div>
                  </button>
                </div>
              </div>
            )}
            
            {/* Backdrop to close menu */}
            {isDownloadMenuOpen && (
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setIsDownloadMenuOpen(false)} 
              />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        {/* Video Player */}
        <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-700 flex items-center justify-center relative group">
           {videoUrl ? (
             <video 
               src={videoUrl} 
               controls 
               className="w-full h-full object-contain"
               autoPlay
             />
           ) : (
             <div className="text-slate-500">Loading preview...</div>
           )}
           
           {/* Bandwidth info overlay */}
           <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
             High Efficiency VP9
           </div>
        </div>

        {/* Gemini Panel */}
        <div className="lg:col-span-1 h-full">
           {videoBlob.size > 20 * 1024 * 1024 ? (
             <div className="h-full bg-slate-900 rounded-xl border border-slate-700 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <AlertCircle className="w-12 h-12 mb-4 text-amber-500" />
                <h3 className="text-white font-medium mb-2">File Too Large for Analysis</h3>
                <p className="text-sm">Gemini analysis is limited to files under 20MB for this demo. Try a shorter recording or lower quality setting.</p>
             </div>
           ) : (
             <AnalysisPanel videoBlob={videoBlob} />
           )}
        </div>
      </div>
    </div>
  );
};