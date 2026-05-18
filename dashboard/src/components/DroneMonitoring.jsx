import React, { useState, useEffect, useRef } from 'react';

export default function DroneMonitoring() {
  const [isLaunched, setIsLaunched] = useState(false);
  const [connectionState, setConnectionState] = useState('disconnected'); // disconnected, connecting, connected
  const [isInfrared, setIsInfrared] = useState(false);
  const [metrics, setMetrics] = useState({
    altitude: 0,
    speed: 0,
    battery: 100,
    latency: 0,
    bandwidth: '0.0 Mbps',
  });
  const [detections, setDetections] = useState([]);
  const [aiLatency, setAiLatency] = useState(0);
  const [serverStatus, setServerStatus] = useState('Checking AI Server...');

  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  
  // WebRTC Peer Connection references
  const dronePCRef = useRef(null);
  const dashboardPCRef = useRef(null);
  const animationFrameRef = useRef(null);
  const inferenceIntervalRef = useRef(null);

  // Telemetry loop for simulated flight metrics
  useEffect(() => {
    let interval;
    if (isLaunched) {
      interval = setInterval(() => {
        setMetrics(prev => ({
          altitude: +(40 + Math.sin(Date.now() / 3000) * 3).toFixed(1),
          speed: +(15 + Math.cos(Date.now() / 2000) * 1.5).toFixed(1),
          battery: Math.max(0, +(prev.battery - 0.05).toFixed(2)),
          latency: connectionState === 'connected' ? Math.floor(10 + Math.random() * 8) : 0,
          bandwidth: connectionState === 'connected' ? '4.8 Mbps' : '0.0 Mbps',
        }));
      }, 500);
    } else {
      setMetrics({
        altitude: 0,
        speed: 0,
        battery: 100,
        latency: 0,
        bandwidth: '0.0 Mbps',
      });
    }
    return () => clearInterval(interval);
  }, [isLaunched, connectionState]);

  // Animated Tactical Drone Camera View Generator
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let particleOffset = 0;

    const render = () => {
      // 1. Clear background (Normal dark slate or Thermal Red-Purple Infrared)
      if (isInfrared) {
        ctx.fillStyle = '#2d063a'; // Thermal background
      } else {
        ctx.fillStyle = '#0f172a'; // Deep slate
      }
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Draw tactical scanlines
      ctx.strokeStyle = isInfrared ? 'rgba(239, 68, 68, 0.08)' : 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 0; y < canvas.height; y += 12) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // 3. Draw moving grid contours simulating ground scan
      ctx.strokeStyle = isInfrared ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 1;
      particleOffset = (particleOffset + (isLaunched ? 1.5 : 0)) % 40;
      
      for (let x = -40; x < canvas.width + 40; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + particleOffset, 0);
        ctx.lineTo(x + particleOffset, canvas.height);
        ctx.stroke();
      }
      for (let y = -40; y < canvas.height + 40; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y + particleOffset);
        ctx.lineTo(canvas.width, y + particleOffset);
        ctx.stroke();
      }

      // 4. Draw simulated landscape objects (Flood Zones & survivors)
      // Flooded Area (Translucent blue or bright hot-yellow in IR)
      ctx.fillStyle = isInfrared ? 'rgba(234, 179, 8, 0.35)' : 'rgba(14, 165, 233, 0.25)';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2 + 30, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isInfrared ? '#eab308' : '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Label Flood Zone
      ctx.fillStyle = isInfrared ? '#fef08a' : '#38bdf8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('WARNING: FLOOD THREAT AREA', canvas.width / 2 - 70, canvas.height / 2 + 34);

      // Draw Mock Survivor Silhouettes
      // Survivor 1
      ctx.fillStyle = isInfrared ? '#ef4444' : '#10b981'; // Bright Red (Hot IR) or Emerald Green
      ctx.beginPath();
      ctx.arc(150, 150, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(144, 158, 12, 14);
      // Survivor 2
      ctx.beginPath();
      ctx.arc(320, 220, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(314, 228, 12, 14);

      // 5. HUD Crosshairs and Scan Target
      ctx.strokeStyle = isInfrared ? 'rgba(239, 68, 68, 0.4)' : 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 40, 0, Math.PI * 2);
      ctx.stroke();
      
      // Crosshair center dot
      ctx.fillStyle = isInfrared ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      // Flashing telemetry overlay tags
      if (isLaunched && Math.floor(Date.now() / 500) % 2 === 0) {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('• REC FEED', 20, 25);
      } else if (isLaunched) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('  REC FEED', 20, 25);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '11px monospace';
      ctx.fillText(`UPLINK: ${connectionState.toUpperCase()}`, 20, 42);
      ctx.fillText(`ALT: ${isLaunched ? metrics.altitude : '0.0'}m`, 20, 59);
      ctx.fillText(`SPD: ${isLaunched ? metrics.speed : '0.0'}km/h`, 20, 76);

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isLaunched, isInfrared, connectionState, metrics]);

  // Establish WebRTC loopback stream
  const establishWebRTCConnection = async () => {
    if (connectionState !== 'disconnected') return;
    
    setConnectionState('connecting');

    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Tactical source canvas not active");

      // Capture real-time media stream from the canvas
      const mediaStream = canvas.captureStream(24);

      // Create browser-native WebRTC peer connections
      const dronePC = new RTCPeerConnection();
      const dashboardPC = new RTCPeerConnection();

      dronePCRef.current = dronePC;
      dashboardPCRef.current = dashboardPC;

      // Exchange WebRTC ICE candidates automatically
      dronePC.onicecandidate = (event) => {
        if (event.candidate) {
          dashboardPC.addIceCandidate(event.candidate).catch(e => console.error(e));
        }
      };

      dashboardPC.onicecandidate = (event) => {
        if (event.candidate) {
          dronePC.addIceCandidate(event.candidate).catch(e => console.error(e));
        }
      };

      // Handle receiving tracks at Command Center Peer B
      dashboardPC.ontrack = (event) => {
        if (videoRef.current) {
          videoRef.current.srcObject = event.streams[0];
        }
      };

      // Add transmitter track to Peer A
      mediaStream.getTracks().forEach((track) => {
        dronePC.addTrack(track, mediaStream);
      });

      // P2P SDP Offer / Answer Exchange Negotiation
      const offer = await dronePC.createOffer();
      await dronePC.setLocalDescription(offer);
      await dashboardPC.setRemoteDescription(offer);

      const answer = await dashboardPC.createAnswer();
      await dashboardPC.setLocalDescription(answer);
      await dronePC.setRemoteDescription(answer);

      // Successful WebRTC pairing handshake
      setConnectionState('connected');
      
      // Trigger non-blocking AI frame analysis loop
      startAIFrameInference();
    } catch (err) {
      console.error("WebRTC Connection failed", err);
      setConnectionState('disconnected');
    }
  };

  // Terminate connection
  const disconnectWebRTC = () => {
    if (inferenceIntervalRef.current) {
      clearInterval(inferenceIntervalRef.current);
    }
    
    if (dronePCRef.current) {
      dronePCRef.current.close();
      dronePCRef.current = null;
    }
    if (dashboardPCRef.current) {
      dashboardPCRef.current.close();
      dashboardPCRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setConnectionState('disconnected');
    setDetections([]);
  };

  // Asynchronous Non-Blocking YOLO Detection pipeline
  const runInferenceTick = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Extract frame without blocking main UI thread rendering loop
    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const formData = new FormData();
      formData.append('image', blob, 'drone_frame.jpg');

      const startTime = performance.now();

      try {
        // Attempt real-time POST request to Flask AI YOLO Server
        const response = await fetch('http://localhost:5001/api/detect_victims', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();
        const latency = Math.round(performance.now() - startTime);

        setAiLatency(latency);
        setServerStatus('Active (YOLO v3)');

        if (data.status === 'success') {
          setDetections(data.detections || []);
        }
      } catch (e) {
        // Flask server offline or missing - execute smooth offline fallback to mock detections
        const latency = Math.round(performance.now() - startTime);
        setAiLatency(latency + 3); // minor offset
        setServerStatus('Offline (Graceful UI Mock Fallback)');
        
        // Realistic mock coordinates of 2 detected victims in canvas coordinate spaces
        setDetections([
          { confidence: 0.95, box: [120, 125, 60, 60], class: 'person' },
          { confidence: 0.89, box: [290, 195, 60, 60], class: 'person' }
        ]);
      }
    }, 'image/jpeg', 0.85);
  };

  const startAIFrameInference = () => {
    // Run once immediately so operator doesn't wait
    runInferenceTick();

    if (inferenceIntervalRef.current) {
      clearInterval(inferenceIntervalRef.current);
    }

    inferenceIntervalRef.current = setInterval(runInferenceTick, 1500); // 1.5s interval satisfies non-blocking real-time requirements
  };

  useEffect(() => {
    return () => {
      if (inferenceIntervalRef.current) {
        clearInterval(inferenceIntervalRef.current);
      }
    };
  }, []);

  return (
    <div id="drone-monitoring" className="view-section active">
      <div className="view-header">
        <div>
          <h1>Drone Monitoring</h1>
          <p className="last-updated">Tactical Operations & Real-Time WebRTC P2P Stream Hub</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setIsLaunched(prev => !prev)}
          >
            {isLaunched ? 'Return to Base' : 'Launch Drone'}
          </button>
        </div>
      </div>

      <div className="drone-container">
        {/* Left Side: Video Player & Bounding Boxes */}
        <div className="stream-view">
          {/* Simulated WebRTC Stream Receiver */}
          <video 
            ref={videoRef}
            className="webrtc-video-player"
            autoPlay
            playsInline
            muted
            style={{ display: connectionState === 'connected' ? 'block' : 'none' }}
            data-testid="webrtc-video-element"
          />

          {/* Hidden/Active Source canvas feed */}
          <canvas
            ref={canvasRef}
            width={640}
            height={480}
            className="source-canvas-feed"
            style={{ display: connectionState === 'connected' ? 'none' : 'block' }}
            data-testid="tactical-source-canvas"
          />

          {/* Glowing AI Bounding Box Overlay HUD */}
          {connectionState === 'connected' && (
            <div className="hud-overlay" data-testid="bounding-box-overlay">
              {detections.map((det, index) => {
                const [x, y, w, h] = det.box;
                // Convert 640x480 coordinate space to percentage bounds
                const left = `${(x / 640) * 100}%`;
                const top = `${(y / 480) * 100}%`;
                const width = `${(w / 640) * 100}%`;
                const height = `${(h / 480) * 100}%`;

                return (
                  <div 
                    key={index}
                    className="detection-target"
                    style={{ left, top, width, height }}
                  >
                    <div className="detection-badge">
                      {det.class} {(det.confidence * 100).toFixed(0)}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Uplink & Telemetry Console */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Telemetry Panel */}
          <div className="dark-card" data-testid="telemetry-panel">
            <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '16px', color: '#fff' }}>
              🛰️ Live Flight Telemetry
            </h3>
            <div className="hud-metric-row">
              <span>Drone Status</span>
              <span style={{ color: isLaunched ? '#10b981' : '#64748b' }}>
                {isLaunched ? 'FLIGHT ACTIVE' : 'DOCKED (STANDBY)'}
              </span>
            </div>
            <div className="hud-metric-row">
              <span>Flight Altitude</span>
              <span data-testid="telemetry-altitude">{isLaunched ? `${metrics.altitude} m` : '0.0 m'}</span>
            </div>
            <div className="hud-metric-row">
              <span>Air Speed</span>
              <span data-testid="telemetry-speed">{isLaunched ? `${metrics.speed} km/h` : '0.0 km/h'}</span>
            </div>
            <div className="hud-metric-row">
              <span>Battery Level</span>
              <span style={{ color: metrics.battery < 20 ? '#ef4444' : '#10b981' }}>
                {metrics.battery.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Uplink Panel */}
          <div className="dark-card">
            <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '16px', color: '#fff' }}>
              📡 WebRTC Signaling Uplink
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              <button
                className="btn btn-primary"
                style={{ width: '100%', backgroundColor: connectionState === 'connected' ? '#10b981' : '#2563eb' }}
                disabled={!isLaunched || connectionState === 'connecting'}
                onClick={connectionState === 'connected' ? disconnectWebRTC : establishWebRTCConnection}
                data-testid="webrtc-action-btn"
              >
                {connectionState === 'disconnected' && 'Establish P2P Uplink'}
                {connectionState === 'connecting' && 'Opening ICE Signaling...'}
                {connectionState === 'connected' && 'Disconnect WebRTC Uplink'}
              </button>

              <button
                className="btn btn-danger"
                style={{ width: '100%', backgroundColor: isInfrared ? '#eab308' : '#4b5563' }}
                disabled={!isLaunched}
                onClick={() => setIsInfrared(prev => !prev)}
                data-testid="webrtc-infrared-btn"
              >
                {isInfrared ? 'Infrared Thermal: ON' : 'Toggle Infrared Mode'}
              </button>
            </div>

            <div className="hud-metric-row">
              <span>Uplink Status</span>
              <span style={{ 
                color: connectionState === 'connected' 
                  ? '#10b981' 
                  : (connectionState === 'connecting' ? '#f59e0b' : '#ef4444') 
              }}>
                {connectionState.toUpperCase()}
              </span>
            </div>
            <div className="hud-metric-row">
              <span>Video Resolution</span>
              <span>{connectionState === 'connected' ? '640 x 480 @ 24fps' : '0 x 0'}</span>
            </div>
            <div className="hud-metric-row">
              <span>Uplink Latency</span>
              <span>{metrics.latency} ms</span>
            </div>
            <div className="hud-metric-row">
              <span>WebRTC Bandwidth</span>
              <span>{metrics.bandwidth}</span>
            </div>
          </div>

          {/* AI YOLO Diagnostics Panel */}
          <div className="dark-card">
            <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '16px', color: '#fff' }}>
              🧠 YOLO AI Frame Diagnostics
            </h3>

            <div className="hud-metric-row">
              <span>AI Server Status</span>
              <span style={{ color: serverStatus.includes('Active') ? '#10b981' : '#f59e0b' }}>
                {serverStatus}
              </span>
            </div>
            <div className="hud-metric-row">
              <span>Inference Latency</span>
              <span>{connectionState === 'connected' ? `${aiLatency} ms` : '0 ms'}</span>
            </div>
            <div className="hud-metric-row success-tag">
              <span>Detected Victims</span>
              <span>{connectionState === 'connected' ? detections.length : 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
