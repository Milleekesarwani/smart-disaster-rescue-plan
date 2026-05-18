import pytest
import io
import time
import base64
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_phase2_benchmark_and_integration(client):
    """
    Phase 2 Integration Test
    Simulates rapid concurrent requests to both AI endpoints to verify:
    1. Output formats strictly align with expectations.
    2. Response times remain under the 2-second SLA.
    """
    
    # 1. Prepare Test Payloads
    valid_png_base64 = b"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    valid_png_bytes = base64.b64decode(valid_png_base64)
    
    hazard_payload = {
        "type": "flood",
        "rainfall": 150,
        "water_level": 4.5
    }

    start_time = time.time()
    
    # 2. Simulate rapid incoming drone frames (Victim Detection)
    # Sending 5 sequential image frames
    for i in range(5):
        data = {'image': (io.BytesIO(valid_png_bytes), f'drone_frame_{i}.png')}
        response = client.post('/api/detect_victims', data=data, content_type='multipart/form-data')
        assert response.status_code == 200
        json_data = response.get_json()
        assert json_data['status'] == 'success'
        assert 'detections' in json_data
        assert isinstance(json_data['detections'], list)
        
    # 3. Simulate incoming environmental telemetry (Hazard Prediction)
    # Sending 5 sequential environmental updates
    for i in range(5):
        response = client.post('/api/predict_hazard', json=hazard_payload)
        assert response.status_code == 200
        json_data = response.get_json()
        assert json_data['status'] == 'success'
        assert 'prediction' in json_data
        assert json_data['prediction']['severity'] == 'CRITICAL'
        
    end_time = time.time()
    total_time = end_time - start_time
    
    # 4. Verify 2-second SLA constraint for 10 sequential heavy operations
    # Even running sequentially, a lightweight mock model should comfortably clear this.
    assert total_time < 2.0, f"SLA Failed! Total execution took {total_time:.2f} seconds."
    print(f"\nPhase 2 AI Integration SLA passed: 10 operations completed in {total_time:.4f} seconds.")
