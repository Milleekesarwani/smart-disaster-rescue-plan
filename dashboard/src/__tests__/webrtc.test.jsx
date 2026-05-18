/* @vitest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

// 1. Mock global browser WebRTC and MediaStream APIs for the headless JSDOM environment
const mockAddTrack = vi.fn();
const mockClose = vi.fn();
const mockCreateOffer = vi.fn().mockResolvedValue({ type: 'offer', sdp: 'v=0...' });
const mockCreateAnswer = vi.fn().mockResolvedValue({ type: 'answer', sdp: 'v=0...' });
const mockSetLocalDescription = vi.fn().mockResolvedValue(null);
const mockSetRemoteDescription = vi.fn().mockResolvedValue(null);

class MockRTCPeerConnection {
  constructor() {
    this.addTrack = mockAddTrack;
    this.close = mockClose;
    this.createOffer = mockCreateOffer;
    this.createAnswer = mockCreateAnswer;
    this.setLocalDescription = mockSetLocalDescription;
    this.setRemoteDescription = mockSetRemoteDescription;
    this.onicecandidate = null;
    this.ontrack = null;
  }
}

// Inject JSDOM mocks globally
vi.stubGlobal('RTCPeerConnection', MockRTCPeerConnection);

// Mock HTMLCanvasElement captureStream API
HTMLCanvasElement.prototype.captureStream = vi.fn().mockReturnValue({
  getTracks: vi.fn().mockReturnValue([
    { stop: vi.fn(), kind: 'video', enabled: true }
  ])
});

// Mock HTMLCanvasElement toBlob API
HTMLCanvasElement.prototype.toBlob = vi.fn().mockImplementation((callback) => {
  // Callback with a mock image Blob
  callback(new Blob(['mock-data'], { type: 'image/jpeg' }));
});

// Mock fetch global API to simulate Flask AI detections
const mockDetections = {
  status: 'success',
  detections: [
    { confidence: 0.96, box: [100, 150, 80, 80], class: 'person' }
  ]
};

const mockFetch = vi.fn().mockResolvedValue({
  json: () => Promise.resolve(mockDetections)
});
vi.stubGlobal('fetch', mockFetch);

import DroneMonitoring from '../components/DroneMonitoring';

describe('Phase 5.1: WebRTC Drone Streaming & AI Inference Diagnostics Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('Should render the Drone Console, telemetry charts, and HUD canvas successfully', () => {
    render(<DroneMonitoring />);

    expect(screen.getByRole('heading', { name: /Drone Monitoring/i })).toBeInTheDocument();
    expect(screen.getByTestId('tactical-source-canvas')).toBeInTheDocument();
    expect(screen.getByText(/WebRTC Signaling Uplink/i)).toBeInTheDocument();
    expect(screen.getByText(/YOLO AI Frame Diagnostics/i)).toBeInTheDocument();
  });

  test('Should launch drone, update flight telemetry parameters, and activate loopback uplink', async () => {
    render(<DroneMonitoring />);

    const launchBtn = screen.getByRole('button', { name: /Launch Drone/i });
    expect(screen.getByTestId('telemetry-altitude')).toHaveTextContent('0.0 m');

    // Click Launch
    fireEvent.click(launchBtn);

    // Wait for telemetry parameters to update (flight interval is 500ms, waitFor polls up to 1000ms)
    await waitFor(() => {
      expect(screen.getByText('FLIGHT ACTIVE')).toBeInTheDocument();
      // Altitude should fluctuate and not be 0.0 m
      expect(screen.getByTestId('telemetry-altitude')).not.toHaveTextContent('0.0 m');
    }, { timeout: 1500 });

    // WebRTC connection button is now active
    const p2pBtn = screen.getByTestId('webrtc-action-btn');
    expect(p2pBtn).toBeEnabled();
    expect(p2pBtn).toHaveTextContent('Establish P2P Uplink');
  });

  test('Should establish native WebRTC loopback stream on action button click', async () => {
    render(<DroneMonitoring />);

    // Launch drone to enable connection
    fireEvent.click(screen.getByRole('button', { name: /Launch Drone/i }));
    
    // Click WebRTC pairing action
    const p2pBtn = screen.getByTestId('webrtc-action-btn');
    
    // Trigger loopback handshake using mocked RTCPeerConnection SDP
    fireEvent.click(p2pBtn);

    // Wait for WebRTC states to transition correctly to Connected
    await waitFor(() => {
      expect(screen.getByText('CONNECTED')).toBeInTheDocument();
    }, { timeout: 1500 });
    
    expect(p2pBtn).toHaveTextContent('Disconnect WebRTC Uplink');
    expect(screen.getByTestId('webrtc-video-element')).toBeInTheDocument();
  });

  test('Should dispatch non-blocking frame extraction requests to YOLO AI server and render overlays', async () => {
    render(<DroneMonitoring />);

    // Connect WebRTC stream
    fireEvent.click(screen.getByRole('button', { name: /Launch Drone/i }));
    fireEvent.click(screen.getByTestId('webrtc-action-btn'));

    // Wait for connection to establish
    await waitFor(() => {
      expect(screen.getByText('CONNECTED')).toBeInTheDocument();
    }, { timeout: 1500 });

    // Assert fetch was dispatched immediately to Flask Server API
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5001/api/detect_victims',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData)
        })
      );
    }, { timeout: 1500 });

    // Wait for state rendering of the bounding boxes overlay HUD
    await waitFor(() => {
      expect(screen.getByTestId('bounding-box-overlay')).toBeInTheDocument();
      expect(screen.getByText(/person 96%/i)).toBeInTheDocument();
    }, { timeout: 1500 });

    // Check YOLO latency statistics are updated
    expect(screen.getByText('Inference Latency')).toBeInTheDocument();
  });

  test('Should handle disconnection and cleanup active Peer handshakes cleanly', async () => {
    render(<DroneMonitoring />);

    fireEvent.click(screen.getByRole('button', { name: /Launch Drone/i }));
    fireEvent.click(screen.getByTestId('webrtc-action-btn'));

    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('CONNECTED')).toBeInTheDocument();
    }, { timeout: 1500 });

    // Click disconnect
    fireEvent.click(screen.getByTestId('webrtc-action-btn'));

    // Wait for disconnection state
    await waitFor(() => {
      expect(screen.getByText('DISCONNECTED')).toBeInTheDocument();
    }, { timeout: 1500 });
    
    expect(screen.queryByTestId('bounding-box-overlay')).not.toBeInTheDocument();
  });
});
