import React from 'react';
import { useSelector } from 'react-redux';
import LiveMap from './LiveMap';

export default function CommandCenter() {
  const kpi = useSelector(state => state.disaster.kpi);
  const alerts = useSelector(state => state.disaster.alerts);

  return (
    <div id="command-center" className="view-section active">
      <div className="view-header">
        <div>
          <h1>Global Command Center</h1>
          <p className="last-updated">Last synchronized: Just now</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => window.open('http://localhost:5000/api/reports', '_blank')}>Export Report</button>
          <button className="btn btn-danger" id="trigger-sos-btn">Broadcast SOS</button>
        </div>
      </div>

      <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '32px' }}>
        <div className="kpi-card card">
          <div className="kpi-title">Active Field Units</div>
          <div className="kpi-value" data-testid="kpi-active-units">{kpi.activeUnits}</div>
          <div className="kpi-trend trend-up">↑ 12% from yesterday</div>
        </div>
        <div className="kpi-card card">
          <div className="kpi-title">Critical SOS Alerts</div>
          <div className="kpi-value" data-testid="kpi-critical-alerts" style={{ color: 'var(--danger)' }}>{kpi.criticalAlerts}</div>
          <div className="kpi-trend trend-up">↑ 3 new in last hour</div>
        </div>
        <div className="kpi-card card">
          <div className="kpi-title">People Rescued</div>
          <div className="kpi-value" data-testid="kpi-people-rescued" style={{ color: 'var(--success)' }}>{kpi.peopleRescued}</div>
          <div className="kpi-trend trend-up">↑ 45 since morning</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <div className="card-title">Live Resource Map</div>
          </div>
          <div id="map-container" style={{ height: '400px', backgroundColor: '#e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
            <LiveMap />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Incoming Alerts</div>
          </div>
          <div className="alert-list" id="alert-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {alerts.map(alert => (
              <div key={alert.id} className={`alert-item ${alert.severity}`} style={{ padding: '12px', borderLeft: `4px solid ${alert.severity === 'high' ? 'var(--danger)' : 'var(--warning)'}`, backgroundColor: '#f8fafc', borderRadius: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <strong style={{ fontSize: '0.85rem' }}>{alert.type}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{alert.time}</span>
                </div>
                <div style={{ fontSize: '0.85rem' }}>{alert.location}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
