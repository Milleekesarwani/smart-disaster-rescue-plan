# SDRP Phased Implementation & Testing Plan

This document outlines the end-to-end implementation roadmap for the **Smart Disaster Rescue Planner (SDRP)** based on the provided PRD. It breaks down the development into logical phases, defining specific steps, step-level testing, and phase-level integration testing.

## Phase 1: Foundation & Backend Setup

Establish the core data infrastructure, API endpoints, and real-time communication systems.

### Steps & Step-Level Testing

1.  **Step 1.1: Database & Storage Setup**
    *   **Action**: Configure MongoDB for flexible disaster data (users, alerts, reports) and Firebase for real-time state synchronization.
    *   **Test**: Write database connection tests; perform CRUD operations to verify schema validation and data integrity.

2.  **Step 1.2: Core API Development (Node.js)**
    *   **Action**: Develop RESTful APIs for authentication, user management, and static data retrieval (shelters, hospitals).
    *   **Test**: Use Jest/Supertest to test API endpoints for expected HTTP status codes, payload structures, and error handling.

3.  **Step 1.3: Real-Time Communication Layer**
    *   **Action**: Implement WebSockets (Socket.io) for live SOS alerts and dashboard updates.
    *   **Test**: Create a mock client script to simulate emitting and receiving WebSocket events; verify latency.

### Phase 1 Testing
*   **Action**: **Backend Integration Test Suite**. Run automated E2E tests simulating a user authenticating, requesting shelter data, and sending an SOS via WebSocket. Verify that the database state updates correctly and broadcasts the event to connected clients.

---

## Phase 2: AI & Python Microservices (Flask)

Develop the AI inference engines for hazard prediction and computer vision.

### Steps & Step-Level Testing

1.  **Step 2.1: Flask Environment & Routing**
    *   **Action**: Set up a Flask server to expose AI model inferences via internal REST APIs.
    *   **Test**: PyTest for route accessibility and input validation (e.g., ensuring image uploads are handled correctly).

2.  **Step 2.2: Victim Detection Model (YOLO)**
    *   **Action**: Integrate pre-trained YOLO models via OpenCV for detecting victims from image payloads.
    *   **Test**: Feed a standardized test dataset of aerial images to the model and assert that bounding box coordinates and confidence thresholds meet minimum requirements (>85% precision).

3.  **Step 2.3: Hazard Prediction Engine**
    *   **Action**: Implement rule-based or time-series prediction logic for flood/fire risk based on historical/mock data.
    *   **Test**: Input known historical disaster data points and verify the output risk scores match expected baselines.

### Phase 2 Testing
*   **Action**: **AI Service Benchmark & Integration Test**. Run a load test against the Flask server simulating incoming drone image frames and environmental data. Ensure response times remain under the 2-second SLA and output formats strictly align with Node.js backend expectations.

---

## Phase 3: Rescue Coordination Dashboard (React)

Transform the static HTML/CSS prototype into a dynamic, data-driven React application for government and rescue authorities.

### Steps & Step-Level Testing

1.  **Step 3.1: Component Architecture & State Management**
    *   **Action**: Convert static UI into React components. Integrate Redux or Context API for managing live disaster state.
    *   **Test**: Jest + React Testing Library to mount components, test state transitions, and verify correct rendering of KPI values.

2.  **Step 3.2: Map Visualization Integration**
    *   **Action**: Implement interactive maps (e.g., Mapbox GL JS) to overlay heatmaps, active field units, and SOS signals.
    *   **Test**: Verify map tiles load correctly and test the rendering logic for dynamic markers using mock geographical data arrays.

3.  **Step 3.3: Real-time Data Binding**
    *   **Action**: Connect the dashboard to the Node.js WebSocket server to ingest live SOS alerts and drone updates.
    *   **Test**: Trigger mock WebSocket events from the terminal and assert that the React UI updates instantly without requiring a page refresh.

### Phase 3 Testing
*   **Action**: **Frontend E2E Test (Cypress)**. Automate browser testing to simulate an authority user logging in, viewing a live heatmap update, interacting with the "Dispatch Team" UI, and acknowledging a new SOS alert.

---

## Phase 4: Mobile App & Offline Functionality (Flutter)

Develop the civilian mobile application with a strict focus on offline-first capabilities.

### Steps & Step-Level Testing

1.  **Step 4.1: UI Navigation & Crowd Reporting**
    *   **Action**: Build the mobile interface for viewing alerts and submitting local disaster reports.
    *   **Test**: Flutter Widget Testing to ensure navigation flows work and form submissions validate user inputs correctly.

2.  **Step 4.2: Offline Maps & Route Generation**
    *   **Action**: Integrate local map caching (e.g., Mapbox offline tiles) and an offline routing algorithm (Dijkstra/A* on local graph data).
    *   **Test**: Force the testing device into Airplane Mode, provide two coordinates, and assert that the app successfully generates a valid route within 3 seconds.

3.  **Step 4.3: Edge AI Integration**
    *   **Action**: Embed TensorFlow Lite models directly into the mobile app for local danger prediction and SMS fallback logic.
    *   **Test**: Pass mock sensor/location data to the local TFLite model and verify the inference output matches the expected risk classification.

### Phase 4 Testing
*   **Action**: **Offline Resilience Test Suite**. Execute a series of manual and automated tests explicitly on a disconnected device. Verify that a user can open the app, view cached maps, calculate an evacuation route, and queue an SOS message that automatically fires off via SMS.

---

## Phase 5: Final Integration & Drone Connectivity

Tie all systems together, including the WebRTC drone streams and feature-phone SMS gateways.

### Steps & Step-Level Testing

1.  **Step 5.1: WebRTC Drone Streaming**
    *   **Action**: Establish WebRTC peer-to-peer connections between the dashboard and a simulated drone video feed.
    *   **Test**: Verify video feed latency is acceptable and that frame extraction sends data to the Flask AI server without blocking the UI thread.

2.  **Step 5.2: SMS Gateway Integration**
    *   **Action**: Integrate Twilio or a local GSM module to parse incoming SMS reports from feature phones and convert them into system alerts.
    *   **Test**: Send a formatted SMS to the test number and assert that the corresponding SOS alert appears in the database and dashboard.

3.  **Step 5.3: Crowd-Sourced Heatmap Aggregation**
    *   **Action**: Finalize the logic that merges mobile app reports, SMS reports, and AI drone detections into a single, cohesive real-time heatmap.
    *   **Test**: Inject multiple concurrent reports from different sources and verify the heatmap severity correctly recalculates and updates the frontend.

### Phase 5 Testing
*   **Action**: **Full System Disaster Simulation**. Conduct a "Chaos Engineering" drill. 
    1. Simulate a network outage (force mobile to offline).
    2. Mobile user generates an offline route and sends an SMS SOS.
    3. SMS Gateway receives SOS and pushes to Backend.
    4. Backend updates Dashboard via WebSocket.
    5. Dashboard operator dispatches a drone (simulated WebRTC).
    6. Drone feed detects a hazard via Flask AI, updating the global Heatmap.
    *Verify all systems interact flawlessly under simulated stress.*
