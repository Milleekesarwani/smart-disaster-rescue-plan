import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setActiveView } from '../store/disasterSlice';

export default function Sidebar() {
  const dispatch = useDispatch();
  const activeView = useSelector(state => state.disaster.activeView);

  const navItems = [
    { id: 'command-center', label: 'Command Center' },
    { id: 'multi-disaster-data', label: 'Multi-Disaster Data' },
    { id: 'tactical-heatmaps', label: 'Tactical Heatmaps' },
    { id: 'drone-monitoring', label: 'Drone Monitoring' },
    { id: 'rescue-coordination', label: 'Rescue Coordination' }
  ];

  return (
    <div className="sidebar">
      <div className="logo">
        <div className="logo-icon"></div>
        <h2>SDRP Dashboard</h2>
      </div>

      <nav>
        <div className="nav-section-title">Core Operations</div>
        {navItems.map(item => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              dispatch(setActiveView(item.id));
            }}
          >
            <span className="icon"></span>
            {item.label}
          </a>
        ))}
      </nav>

      <div style={{ marginTop: 'auto' }}>
        <div className="nav-section-title">System Status</div>
        <div className="status-item">
          <span>AI Inference</span>
          <span className="status-dot green"></span>
        </div>
        <div className="status-item">
          <span>Drone Uplink</span>
          <span className="status-dot green"></span>
        </div>
      </div>
    </div>
  );
}
