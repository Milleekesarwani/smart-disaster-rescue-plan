/* @vitest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { vi } from 'vitest';

// Mock socket.io-client before importing App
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

import disasterReducer from '../store/disasterSlice';
import { AppContent } from '../App';
import CommandCenter from '../components/CommandCenter';

// Helper to render with Redux store
const renderWithProviders = (ui, { preloadedState = {} } = {}) => {
  const store = configureStore({
    reducer: { disaster: disasterReducer },
    preloadedState
  });
  return render(<Provider store={store}>{ui}</Provider>);
};

describe('Phase 3.1: React Component & State Management', () => {
  
  test('Should mount the application and render the Sidebar', () => {
    renderWithProviders(<AppContent />);
    expect(screen.getByText(/SDRP Dashboard/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Global Command Center/i })).toBeInTheDocument();
  });

  test('Should render correct initial KPI values from Redux state', () => {
    renderWithProviders(<CommandCenter />);
    
    // Initial state from disasterSlice.js
    // activeUnits: 142, criticalAlerts: 18, peopleRescued: 1204
    expect(screen.getByTestId('kpi-active-units')).toHaveTextContent('142');
    expect(screen.getByTestId('kpi-critical-alerts')).toHaveTextContent('18');
    expect(screen.getByTestId('kpi-people-rescued')).toHaveTextContent('1204');
  });

  test('Should transition state when navigating via Sidebar', () => {
    renderWithProviders(<AppContent />);
    
    expect(screen.getByRole('heading', { name: /Global Command Center/i })).toBeInTheDocument();
    
    const droneLink = screen.getByRole('link', { name: /Drone Monitoring/i });
    fireEvent.click(droneLink);
    
    expect(screen.queryByText(/Last synchronized/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Drone Monitoring' })).toBeInTheDocument();
  });

  test('Should render LiveMap and dynamic markers from Redux', () => {
    renderWithProviders(<CommandCenter />);
    
    const mapContainer = screen.getByTestId('live-map-container');
    expect(mapContainer).toBeInTheDocument();
    
    expect(document.querySelector('.leaflet-container')).toBeInTheDocument();
  });

  test('Should dynamically add new SOS alert when WebSocket receives data', async () => {
    // Render the App which contains the socket listener
    renderWithProviders(<AppContent />);
    
    // Check initial alerts length (we know there are 2 by default from Redux slice)
    const alertItems = screen.getAllByText(/Sector 4|River Basin/);
    expect(alertItems.length).toBeGreaterThan(0);
    
    // Simulate an incoming websocket event
    import('../App').then(({ socket }) => {
      // Create a mock SOS event payload matching Node.js backend expectation
      const mockSOS = {
        userId: "test-user-123",
        location: [-122.410, 37.785],
        type: "SOS"
      };
      
      // We manually trigger the callback for the receive_sos event bound in App.jsx
      // For a real socket connection, we would use socket.emit() from a backend
      const calls = socket.on.mock.calls.filter(call => call[0] === 'receive_sos');
      const receiveCallback = calls[calls.length - 1][1];
      receiveCallback(mockSOS);
    });

    // Wait for Redux to process and React to re-render
    // The text 'Real-time SOS' is what App.jsx uses for incoming WS alerts
    const newAlert = await screen.findByText('Real-time SOS');
    expect(newAlert).toBeInTheDocument();
    
    // Verify the coordinates were mapped correctly
    expect(screen.getByText('Lat: 37.7850, Lng: -122.4100')).toBeInTheDocument();
  });
});
