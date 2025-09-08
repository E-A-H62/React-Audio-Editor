import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import WavEncoder from 'wav-encoder';

/**
 * Audio Clipper component
 * @returns {JSX.Element}
 */
const AudioClipper = () => {
  // Refs for the waveform, wavesurfer, and region
  const waveformRef = useRef(null);
  const wavesurferRef = useRef(null);
  const regionRef = useRef(null);

  // State for the audio URL, is playing, current time, and total time
  const [audioUrl, setAudioUrl] = useState(''); // The URL of the audio file
  const [isPlaying, setIsPlaying] = useState(false); // Whether the audio is playing
  const [currentTime, setCurrentTime] = useState(0); // The current time of the audio
  const [totalTime, setTotalTime] = useState(0); // The total time of the audio

  // Function to destroy the wavesurfer
  const destroyWaveSurfer = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.destroy();
      wavesurferRef.current = null;
    }
  };

  /**
   * Initialize the waveform
   * @param {string} url - The URL of the audio file
   */
  const initWaveform = (url) => {
    destroyWaveSurfer(); // Destroy the wavesurfer

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      // Waveform settings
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

    wavesurferRef.current = ws; // Set the wavesurfer ref
    ws.load(url); // Load the audio file


    // Regions plugin
    const regionsPlugin = ws.registerPlugin(
      RegionsPlugin.create({
        regions: [],
        dragSelection: false,
      })
    );

    ws.on('ready', () => {
      // Get the duration of the audio
      const duration = ws.getDuration();
      setTotalTime(duration.toFixed(2));

      // Add a default region
      const defaultRegion = regionsPlugin.addRegion({
        start: 0,
        end: Math.min(10, duration),
        color: 'rgba(0, 255, 0, 0.3)',
        drag: true,
        resize: true,
      });

      regionRef.current = defaultRegion; // Set the region ref
    });

    ws.on('audioprocess', () => {
      setCurrentTime(ws.getCurrentTime().toFixed(2)); // Set the current time
    });

    ws.on('region-updated', (region) => {
      regionRef.current = region; // Set the region ref
    });
  };

  /**
   * Handle play pause
   */
  const handlePlayPause = () => {
    if (!wavesurferRef.current) return; // If the wavesurfer is not available, return

    if (wavesurferRef.current.isPlaying()) {
      wavesurferRef.current.pause(); // Pause the audio
      setIsPlaying(false);
    } else {
      wavesurferRef.current.play(); // Play the audio
      setIsPlaying(true);
    }
  };

  /**
   * Handle stop
   */
  const handleStop = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.stop(); // Stop the audio
      setIsPlaying(false);
    }
  };

  /**
   * Handle play region
   */
  const handlePlayRegion = () => {
    const ws = wavesurferRef.current; // Get the wavesurfer
    const region = regionRef.current; // Get the region

    if (!ws || !region) { // If the wavesurfer or region is not available, return
      alert("No region available. Please load audio first.");
      return;
    }

    if (region.start >= region.end) { // If the start time is greater than the end time, return
      alert("Invalid region. Start time must be less than end time.");
      return;
    }

    ws.play(region.start, region.end); // Play the region
  };

  /**
   * Handle view audio
   */
  const handleViewAudio = () => {
    const signedUrl = window.SIGNED_URL; // Replaces with actual signed URL
    setAudioUrl(signedUrl); // Set the audio URL
    initWaveform(signedUrl); // Initialize the waveform
  };

  useEffect(() => {
    return () => {
      destroyWaveSurfer(); // Clean up on unmount
    };
  }, []);


  /**
   * Download the region
    * Uses WavEncoder to encode the region to WAV
    * Downloads the region as a WAV file
    * Uses AudioContext to create a new buffer
    * Uses WavEncoder to encode the buffer to WAV
    * Uses Blob to create a new audio blob
    * Uses URL.createObjectURL to create a new audio URL
    * Uses a link element to download the audio
    * Uses URL.revokeObjectURL to revoke the object URL
   */
  const downloadRegion = async () => {
    const ws = wavesurferRef.current; // Get the wavesurfer
    const region = regionRef.current; // Get the region
  
    if (!ws || !region) { // If the wavesurfer or region is not available, return
      alert("Region or wavesurfer not available.");
      return;
    }
  
    const start = region.start; // Get the start time
    const end = region.end; // Get the end time
  
    try {
      const originalBuffer = await ws.getDecodedData(); // Get the decoded data
  
      if (!originalBuffer) {
        alert("Audio buffer not ready."); // If the audio buffer is not ready, return
        return;
      }
  
      const sampleRate = originalBuffer.sampleRate; // Get the sample rate
      const startSample = Math.floor(start * sampleRate); // Get the start sample
      const endSample = Math.floor(end * sampleRate); // Get the end sample
      const length = endSample - startSample; // Get the length
  
      const numberOfChannels = originalBuffer.numberOfChannels; // Get the number of channels
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); // Get the audio context
      const newBuffer = audioCtx.createBuffer(numberOfChannels, length, sampleRate); // Get the new buffer
  
      for (let channel = 0; channel < numberOfChannels; channel++) { // For each channel
        const channelData = originalBuffer.getChannelData(channel).slice(startSample, endSample); // Get the channel data
        newBuffer.copyToChannel(channelData, channel); // Copy the channel data to the new buffer
      }
  
      // Encode to WAV
      const wavData = await WavEncoder.encode({ // Encode to WAV
        sampleRate: newBuffer.sampleRate, // Get the sample rate
        channelData: Array.from({ length: newBuffer.numberOfChannels }, (_, i) =>
          newBuffer.getChannelData(i) // Get the channel data
        ),
      });
  
      const audioBlob = new Blob([wavData], { type: 'audio/wav' }); // Get the audio blob
      const audioUrl = URL.createObjectURL(audioBlob); // Get the audio URL
  
      const a = document.createElement('a'); // Create a link element
      a.href = audioUrl; // Set the href
      a.download = 'region.wav'; // Set the download name
      a.click(); // Click the link
  
      URL.revokeObjectURL(audioUrl); // Revoke the object URL
    } catch (error) {
      console.error("Error downloading region:", error);
      alert("Failed to extract audio region.");
    }
  };



  /**
   * Return the component
   * @returns {JSX.Element}
   */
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

/**
 * Export the component
 * @returns {JSX.Element}
 */
export default AudioClipper;