/* @vitest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import TacticalHeatmap from '../components/TacticalHeatmap';

// 1. Mock Socket.io-client
vi.mock('socket.io-client', () => {
  const mSocket = {
    connect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
    emit: vi.fn(),
  };
  return { io: vi.fn(() => mSocket) };
});

// Mock App socket import
vi.mock('../App', () => {
  const mSocket = {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  };
  return { socket: mSocket };
});

const mockHeatmapPoints = {
  status: 'success',
  points: [
    { id: 't-1', lat: 37.77, lng: -122.41, source: 'mobile_app', type: 'Flood', severity: 'high', intensity: 2, timestamp: new Date().toISOString() },
    { id: 't-2', lat: 37.78, lng: -122.40, source: 'sms', type: 'SOS', severity: 'critical', intensity: 3, timestamp: new Date().toISOString() },
    { id: 't-3', lat: 37.76, lng: -122.42, source: 'drone_ai', type: 'AI Drone: person', severity: 'critical', intensity: 3, timestamp: new Date().toISOString() }
  ]
};

const mockFetch = vi.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve(mockHeatmapPoints)
});
vi.stubGlobal('fetch', mockFetch);

describe('Phase 5.3: Tactical Heatmap Frontend Integration Tests', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('Should mount the Tactical Heatmap console and render Leaflet container', async () => {
    render(<TacticalHeatmap />);
    
    // Renders primary titles
    expect(screen.getByText('Tactical Heatmap Console')).toBeInTheDocument();
    expect(screen.getByText('Filter by Source')).toBeInTheDocument();
    expect(screen.getByText('Filter by Severity')).toBeInTheDocument();

    // Leaflet map container is successfully rendered
    await waitFor(() => {
      expect(document.querySelector('.leaflet-container')).toBeInTheDocument();
    });
  });

  test('Should fetch and display accurate initial aggregated threat metrics', async () => {
    render(<TacticalHeatmap />);

    // Total threats count should reflect fetch resolution (3 points)
    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('3');
      expect(screen.getByTestId('heatmap-critical-threats')).toHaveTextContent('2');
    });
  });

  test('Should dynamically update metrics when toggling source filters', async () => {
    render(<TacticalHeatmap />);

    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('3');
    });

    // Uncheck "Mobile App Reports"
    const mobileCheckbox = screen.getByLabelText('Mobile App Reports');
    fireEvent.click(mobileCheckbox);

    // Total threats count should drop from 3 to 2 (only SMS and Drone AI remain active)
    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('2');
    });

    // Uncheck "SMS Fallback Alerts"
    const smsCheckbox = screen.getByLabelText('SMS Fallback Alerts');
    fireEvent.click(smsCheckbox);

    // Total threats count should drop to 1 (only Drone AI remains active)
    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('1');
    });
  });

  test('Should dynamically filter threat levels when toggling severity checkboxes', async () => {
    render(<TacticalHeatmap />);

    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('3');
    });

    // Uncheck "Critical Emergency"
    const criticalCheckbox = screen.getByLabelText('Critical Emergency');
    fireEvent.click(criticalCheckbox);

    // Threats should drop from 3 to 1 (only t-1 is High severity, others were critical)
    await waitFor(() => {
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('1');
      expect(screen.getByTestId('heatmap-critical-threats')).toHaveTextContent('0');
    });
  });

  test('Should fallback gracefully to realistic mock data on fetch server failure', async () => {
    // Force fetch to reject or throw error
    mockFetch.mockRejectedValueOnce(new Error('Server Offline'));

    render(<TacticalHeatmap />);

    // Sandboxed metrics should fall back to 4 mock items
    await waitFor(() => {
      expect(screen.getByText('Sandbox Offline Mode')).toBeInTheDocument();
      expect(screen.getByTestId('heatmap-total-threats')).toHaveTextContent('4');
      expect(screen.getByTestId('heatmap-critical-threats')).toHaveTextContent('2');
    });
  });

});
