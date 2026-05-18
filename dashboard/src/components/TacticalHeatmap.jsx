import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Circle, Popup, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { socket } from '../App';

// Fix Leaflet marker icons issues
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Curated Harmonious Colored Icons
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const orangeIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const blueIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function TacticalHeatmap() {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter states
  const [sources, setSources] = useState({
    mobile_app: true,
    sms: true,
    drone_ai: true
  });
  
  const [severities, setSeverities] = useState({
    critical: true,
    high: true,
    info: true,
    medium: true
  });

  const defaultPosition = [37.7749, -122.4194]; // San Francisco Base Center

  // Load cohesive points from REST API
  const fetchHeatmapData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/heatmap');
      if (!response.ok) {
        throw new Error('Failed to reach cohesive Heatmap Aggregator server.');
      }
      const data = await response.json();
      if (data.status === 'success') {
        setPoints(data.points || []);
      }
      setLoading(false);
    } catch (e) {
      setError(e.message);
      setLoading(false);
      // Premium Graceful Offline UI Mock Fallback for local sandbox isolation
      setPoints([
        { id: 'mock-1', lat: 37.7749, lng: -122.4194, source: 'mobile_app', type: 'Flood', severity: 'high', intensity: 2, description: 'Flood report: water entering baseline floors.' },
        { id: 'mock-2', lat: 37.7858, lng: -122.4008, source: 'sms', type: 'SOS', severity: 'critical', intensity: 3, description: 'SMS Rescue required: high ground shelter flood trapped.' },
        { id: 'mock-3', lat: 37.7602, lng: -122.4208, source: 'drone_ai', type: 'AI Drone: person', severity: 'critical', intensity: 3, description: 'AI detected 2 survivor shapes on high building rooftop.' },
        { id: 'mock-4', lat: 37.7649, lng: -122.4294, source: 'mobile_app', type: 'Fire', severity: 'high', intensity: 2, description: 'Electrical fire close to industrial gas tanks.' }
      ]);
    }
  };

  useEffect(() => {
    fetchHeatmapData();

    // Bind real-time WebSockets update listeners
    socket.on('heatmap_update', () => {
      fetchHeatmapData();
    });

    socket.on('receive_sos', () => {
      fetchHeatmapData();
    });

    return () => {
      socket.off('heatmap_update');
      socket.off('receive_sos');
    };
  }, []);

  // Filtered heatmap points
  const filteredPoints = points.filter(p => {
    const isSourceActive = sources[p.source];
    const isSeverityActive = severities[p.severity.toLowerCase()];
    return isSourceActive && isSeverityActive;
  });

  // Recalculated dynamic KPI metrics
  const totalThreats = filteredPoints.length;
  const criticalThreats = filteredPoints.filter(p => p.severity.toLowerCase() === 'critical').length;
  
  // Calculate highest threat center quadrant based on average coords of critical points
  let highestThreatCenter = 'N/A';
  if (filteredPoints.length > 0) {
    const criticalPoints = filteredPoints.filter(p => p.severity.toLowerCase() === 'critical' || p.severity.toLowerCase() === 'high');
    if (criticalPoints.length > 0) {
      const avgLat = criticalPoints.reduce((acc, curr) => acc + curr.lat, 0) / criticalPoints.length;
      highestThreatCenter = avgLat > 37.77 ? 'Sector 4 (North Ridge)' : 'Sector 7 (South Basin)';
    } else {
      highestThreatCenter = 'Sector 4 (North Ridge)';
    }
  }

  // Map intensity styling helpers
  const getCircleOptions = (severity) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return { color: '#ef4444', fillColor: '#ef4444', radius: 850, opacity: 0.8, fillOpacity: 0.35, className: 'pulse-circle' };
      case 'high':
        return { color: '#f97316', fillColor: '#f97316', radius: 600, opacity: 0.6, fillOpacity: 0.25 };
      default:
        return { color: '#38bdf8', fillColor: '#38bdf8', radius: 350, opacity: 0.4, fillOpacity: 0.18 };
    }
  };

  const getMarkerIcon = (severity) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return redIcon;
      case 'high':
        return orangeIcon;
      default:
        return blueIcon;
    }
  };

  return (
    <div id="tactical-heatmaps" className="view-section active">
      {/* Header bar */}
      <div className="view-header">
        <div>
          <h1>Tactical Heatmap Console</h1>
          <p className="last-updated">Real-Time Cohesive Hazard Aggregator & Threat Intelligence</p>
        </div>
        {loading && <div className="loading-badge">Syncing Grid Live...</div>}
        {error && <div className="warning-badge" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>Sandbox Offline Mode</div>}
      </div>

      {/* Grid Content */}
      <div className="drone-container" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '20px', height: 'calc(100vh - 140px)' }}>
        
        {/* Left Side Panel: HUD Filters & Recalculated KPI stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto' }}>
          
          {/* Real-time KPI Card */}
          <div className="card glass-card" style={{ padding: '20px' }}>
            <div className="card-title">Threat Recalculator Stats</div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
              <div className="metric-box" style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Total Threats</div>
                <div data-testid="heatmap-total-threats" style={{ fontSize: '24px', fontWeight: 'bold', color: '#38bdf8', marginTop: '4px' }}>{totalThreats}</div>
              </div>
              <div className="metric-box" style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Critical Active</div>
                <div data-testid="heatmap-critical-threats" style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444', marginTop: '4px' }}>{criticalThreats}</div>
              </div>
            </div>

            <div style={{ marginTop: '16px', background: 'rgba(255, 255, 255, 0.03)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>Highest Danger Cluster</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#eab308', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="pulse-dot yellow" style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#eab308', display: 'inline-block' }}></span>
                {highestThreatCenter}
              </div>
            </div>
          </div>

          {/* Source filters Card */}
          <div className="card glass-card" style={{ padding: '20px' }}>
            <div className="card-title">Filter by Source</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={sources.mobile_app} 
                  onChange={(e) => setSources(prev => ({ ...prev, mobile_app: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                />
                <span>Mobile App Reports</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={sources.sms} 
                  onChange={(e) => setSources(prev => ({ ...prev, sms: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                />
                <span>SMS Fallback Alerts</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={sources.drone_ai} 
                  onChange={(e) => setSources(prev => ({ ...prev, drone_ai: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                />
                <span>AI Drone Detections</span>
              </label>
            </div>
          </div>

          {/* Severity filters Card */}
          <div className="card glass-card" style={{ padding: '20px' }}>
            <div className="card-title">Filter by Severity</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={severities.critical} 
                  onChange={(e) => setSeverities(prev => ({ ...prev, critical: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#ef4444' }}
                />
                <span style={{ color: '#ef4444', fontWeight: '500' }}>Critical Emergency</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={severities.high} 
                  onChange={(e) => setSeverities(prev => ({ ...prev, high: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#f97316' }}
                />
                <span style={{ color: '#f97316', fontWeight: '500' }}>High Threat</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={severities.info || severities.medium} 
                  onChange={(e) => setSeverities(prev => ({ ...prev, info: e.target.checked, medium: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                />
                <span style={{ color: '#38bdf8', fontWeight: '500' }}>Informational / Mid</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Side Panel: Interactive Map */}
        <div className="stream-view" style={{ background: '#0f172a', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', height: '100%', position: 'relative' }}>
          <MapContainer 
            center={defaultPosition} 
            zoom={13} 
            style={{ height: '100%', width: '100%', position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            {/* Render cohesive, multi-source dynamic threat zones */}
            {filteredPoints.map((point) => {
              const circleOpts = getCircleOptions(point.severity);
              const markerIcon = getMarkerIcon(point.severity);

              return (
                <React.Fragment key={point.id}>
                  {/* Glowing overlapping circular heatmaps */}
                  <Circle
                    center={[point.lat, point.lng]}
                    radius={circleOpts.radius}
                    pathOptions={{
                      color: circleOpts.color,
                      fillColor: circleOpts.fillColor,
                      opacity: circleOpts.opacity,
                      fillOpacity: circleOpts.fillOpacity
                    }}
                  />
                  {/* Distinct Map Marker pinpoint with details popup */}
                  <Marker
                    position={[point.lat, point.lng]}
                    icon={markerIcon}
                  >
                    <Popup>
                      <div className="glass-popup" style={{ color: '#0f172a', minWidth: '180px' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '14px', color: circleOpts.color, textTransform: 'uppercase' }}>
                          {point.type}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', textTransform: 'capitalize' }}>
                          Source: <strong>{point.source.replace('_', ' ')}</strong>
                        </div>
                        <hr style={{ border: '0', borderTop: '1px solid rgba(0,0,0,0.1)', margin: '8px 0' }} />
                        <div style={{ fontSize: '12px', color: '#334155', lineHeight: '1.4' }}>
                          {point.description}
                        </div>
                        <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '6px', textAlign: 'right' }}>
                          {new Date(point.timestamp || Date.now()).toLocaleTimeString()}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}
          </MapContainer>
        </div>

      </div>
    </div>
  );
}
