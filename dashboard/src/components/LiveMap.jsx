import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useSelector } from 'react-redux';

// Fix for default marker icons in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function LiveMap() {
  const alerts = useSelector(state => state.disaster.alerts);
  const defaultPosition = [37.7749, -122.4194]; // San Francisco center

  return (
    <div data-testid="live-map-container" style={{ height: '100%', width: '100%' }}>
      <MapContainer center={defaultPosition} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '8px' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        {/* Mock field units */}
        <Marker position={[37.7849, -122.4094]}>
          <Popup>Rescue Unit Alpha</Popup>
        </Marker>
        <Marker position={[37.7649, -122.4294]}>
          <Popup>Rescue Unit Bravo</Popup>
        </Marker>

        {/* Render SOS alerts dynamically from Redux */}
        {alerts.map(alert => (
          <Marker 
            key={alert.id} 
            position={[alert.lat || defaultPosition[0], alert.lng || defaultPosition[1]]} 
            icon={alert.severity === 'high' ? redIcon : new L.Icon.Default()}
          >
            <Popup>
              <strong>{alert.type}</strong><br/>
              Severity: {alert.severity}<br/>
              Location: {alert.location}
            </Popup>
            {alert.severity === 'high' && (
              <Circle 
                center={[alert.lat || defaultPosition[0], alert.lng || defaultPosition[1]]} 
                radius={800} 
                pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.2 }} 
              />
            )}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
