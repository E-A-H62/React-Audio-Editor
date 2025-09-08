import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import WavEncoder from 'wav-encoder';

const AudioClipper = () => {
  const waveformRef = useRef(null);
  const wavesurferRef = useRef(null);
  const regionRef = useRef(null);

  const [audioUrl, setAudioUrl] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);

  // Cleanup previous instance
  const destroyWaveSurfer = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.destroy();
      wavesurferRef.current = null;
    }
  };

  const initWaveform = (url) => {
    destroyWaveSurfer();

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: 'violet',
      progressColor: 'purple',
      cursorColor: 'navy',
      cursorWidth: 2,
      height: 150,
      barWidth: 2,
      responsive: true,
      interact: true,
      // plugins: [
      //   RegionsPlugin.create({
      //     dragSelection: false,
      //   }),
      // ],
    });

    wavesurferRef.current = ws;

    ws.load(url);


    const regionsPlugin = ws.registerPlugin(
      RegionsPlugin.create({
        regions: [],
        dragSelection: false,
      })
    );

    ws.on('ready', () => {
      const duration = ws.getDuration();
      setTotalTime(duration.toFixed(2));

      const defaultRegion = regionsPlugin.addRegion({
        start: 0,
        end: Math.min(10, duration),
        color: 'rgba(0, 255, 0, 0.3)',
        drag: true,
        resize: true,
      });

      regionRef.current = defaultRegion;
    });

    ws.on('audioprocess', () => {
      setCurrentTime(ws.getCurrentTime().toFixed(2));
    });

    ws.on('region-updated', (region) => {
      regionRef.current = region;
    });
  };

  const handlePlayPause = () => {
    if (!wavesurferRef.current) return;

    if (wavesurferRef.current.isPlaying()) {
      wavesurferRef.current.pause();
      setIsPlaying(false);
    } else {
      wavesurferRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.stop();
      setIsPlaying(false);
    }
  };

  const handlePlayRegion = () => {
    const ws = wavesurferRef.current;
    const region = regionRef.current;

    if (!ws || !region) {
      alert("No region available. Please load audio first.");
      return;
    }

    if (region.start >= region.end) {
      alert("Invalid region. Start time must be less than end time.");
      return;
    }

    ws.play(region.start, region.end);
  };

  const handleViewAudio = () => {
    const signedUrl = window.SIGNED_URL; // Replace with actual signed URL
    setAudioUrl(signedUrl);
    initWaveform(signedUrl);
  };

  useEffect(() => {
    return () => {
      destroyWaveSurfer(); // Clean up on unmount
    };
  }, []);


  const downloadRegion = async () => {
    const ws = wavesurferRef.current;
    const region = regionRef.current;
  
    if (!ws || !region) {
      alert("Region or wavesurfer not available.");
      return;
    }
  
    const start = region.start;
    const end = region.end;
  
    try {
      const originalBuffer = await ws.getDecodedData();
  
      if (!originalBuffer) {
        alert("Audio buffer not ready.");
        return;
      }
  
      const sampleRate = originalBuffer.sampleRate;
      const startSample = Math.floor(start * sampleRate);
      const endSample = Math.floor(end * sampleRate);
      const length = endSample - startSample;
  
      const numberOfChannels = originalBuffer.numberOfChannels;
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const newBuffer = audioCtx.createBuffer(numberOfChannels, length, sampleRate);
  
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const channelData = originalBuffer.getChannelData(channel).slice(startSample, endSample);
        newBuffer.copyToChannel(channelData, channel);
      }
  
      // Encode to WAV
      const wavData = await WavEncoder.encode({
        sampleRate: newBuffer.sampleRate,
        channelData: Array.from({ length: newBuffer.numberOfChannels }, (_, i) =>
          newBuffer.getChannelData(i)
        ),
      });
  
      const audioBlob = new Blob([wavData], { type: 'audio/wav' });
      const audioUrl = URL.createObjectURL(audioBlob);
  
      const a = document.createElement('a');
      a.href = audioUrl;
      a.download = 'region.wav';
      a.click();
  
      URL.revokeObjectURL(audioUrl);
    } catch (error) {
      console.error("Error downloading region:", error);
      alert("Failed to extract audio region.");
    }
  };
  






  return (
    <div style={{ padding: '20px' }}>
      <h1>Audio Clipper with WaveSurfer</h1>

      <div style={{ marginBottom: '20px', backgroundColor: '#f0f0f0', padding: '10px', borderRadius: '5px' }}>
        <p><strong>Instructions:</strong></p>
        <ul>
          <li>Click "View Audio" to load audio</li>
          <li>Drag region handles to resize, drag region body to move</li>
          <li>Click "Play Selected Region" to play only the selected segment</li>
        </ul>
      </div>

      <div>
        <button onClick={handleViewAudio}>View Audio</button>
      </div>

      <div ref={waveformRef} id="waveform" style={{
        width: '100%',
        height: '150px',
        marginTop: '20px',
        border: '1px solid #ccc',
        position: 'relative',
      }}></div>

      <div id="controls" style={{ marginTop: '20px' }}>
        <button onClick={handlePlayPause}>{isPlaying ? 'Pause' : 'Play'}</button>
        <button onClick={handleStop}>Stop</button>
        <button onClick={handlePlayRegion}>Play Selected Region</button>
        <button onClick={downloadRegion}>Download Region</button>
      </div>

      <div id="time-display" style={{ marginTop: '10px' }}>
        Current Time: <span>{currentTime}</span> / <span>{totalTime}</span>
      </div>
    </div>
  );
};

export default AudioClipper;
