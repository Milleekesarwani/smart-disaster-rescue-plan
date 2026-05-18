import pytest
import io
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_health_check(client):
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.get_json() == {"status": "healthy"}

def test_detect_victims_missing_file(client):
    response = client.post('/api/detect_victims')
    assert response.status_code == 400
    assert "Missing 'image' file" in response.get_json()['error']

def test_detect_victims_empty_file(client):
    data = {
        'image': (io.BytesIO(b""), '')
    }
    response = client.post('/api/detect_victims', data=data, content_type='multipart/form-data')
    assert response.status_code == 400
    assert "No selected file" in response.get_json()['error']

def test_detect_victims_success(client):
    import base64
    valid_png_base64 = b"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    valid_png_bytes = base64.b64decode(valid_png_base64)
    data = {
        'image': (io.BytesIO(valid_png_bytes), 'test.png')
    }
    response = client.post('/api/detect_victims', data=data, content_type='multipart/form-data')
    assert response.status_code == 200
    json_data = response.get_json()
    assert json_data['status'] == 'success'
    assert json_data['count'] == 2
    assert len(json_data['detections']) == 2

def test_predict_hazard_flood(client):
    data = {
        "type": "flood",
        "rainfall": 120,
        "water_level": 3.5
    }
    response = client.post('/api/predict_hazard', json=data)
    assert response.status_code == 200
    json_data = response.get_json()
    assert json_data['status'] == 'success'
    assert json_data['prediction']['type'] == 'flood'
    assert json_data['prediction']['risk_score'] > 80
    assert json_data['prediction']['severity'] == 'CRITICAL'

def test_predict_hazard_fire(client):
    data = {
        "type": "fire",
        "temperature": 45,
        "humidity": 5
    }
    response = client.post('/api/predict_hazard', json=data)
    assert response.status_code == 200
    json_data = response.get_json()
    assert json_data['status'] == 'success'
    assert json_data['prediction']['type'] == 'fire'
    assert json_data['prediction']['severity'] == 'CRITICAL'

def test_predict_hazard_invalid(client):
    data = {
        "type": "earthquake",
    }
    response = client.post('/api/predict_hazard', json=data)
    assert response.status_code == 400
    assert "Invalid or missing hazard type" in response.get_json()['error']
