import React, { useEffect } from 'react';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { store } from './store';
import { addAlert } from './store/disasterSlice';
import { io } from 'socket.io-client';
import Sidebar from './components/Sidebar';
import CommandCenter from './components/CommandCenter';
import DroneMonitoring from './components/DroneMonitoring';
import TacticalHeatmap from './components/TacticalHeatmap';

export const socket = io('http://localhost:5000', { autoConnect: false });

export function AppContent() {
  const activeView = useSelector(state => state.disaster.activeView);
  const dispatch = useDispatch();

  useEffect(() => {
    socket.connect();

    socket.on('receive_sos', (alertData) => {
      const newAlert = {
        id: Date.now(),
        type: 'Real-time SOS',
        location: `Lat: ${alertData.location[1].toFixed(4)}, Lng: ${alertData.location[0].toFixed(4)}`,
        time: 'Just now',
        severity: 'high',
        lat: alertData.location[1],
        lng: alertData.location[0]
      };
      dispatch(addAlert(newAlert));
    });

    return () => {
      socket.disconnect();
      socket.off('receive_sos');
    };
  }, [dispatch]);

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        {activeView === 'command-center' && <CommandCenter />}
        {activeView === 'drone-monitoring' && <DroneMonitoring />}
        {activeView === 'tactical-heatmaps' && <TacticalHeatmap />}
        {activeView !== 'command-center' && activeView !== 'drone-monitoring' && activeView !== 'tactical-heatmaps' && (
          <div className="view-section active">
            <div className="view-header">
              <h1>{activeView.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</h1>
            </div>
            <div className="card">
              <p>Module under construction.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
