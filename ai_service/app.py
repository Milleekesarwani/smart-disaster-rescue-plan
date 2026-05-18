from flask import Flask, request, jsonify
from werkzeug.exceptions import BadRequest
from yolo_inference import detect_objects
from hazard_prediction import predict_hazard_risk

app = Flask(__name__)

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"}), 200

@app.route('/api/detect_victims', methods=['POST'])
def detect_victims():
    if 'image' not in request.files:
        raise BadRequest("Missing 'image' file in request")
    
    file = request.files['image']
    if file.filename == '':
        raise BadRequest("No selected file")
        
    image_bytes = file.read()
    
    try:
        detections = detect_objects(image_bytes)
    except Exception as e:
        raise BadRequest(f"Image processing failed: {str(e)}")
    
    return jsonify({
        "status": "success",
        "detections": detections,
        "count": len(detections)
    }), 200

@app.route('/api/predict_hazard', methods=['POST'])
def predict_hazard():
    data = request.get_json()
    if not data:
        raise BadRequest("Missing JSON body")
        
    try:
        prediction = predict_hazard_risk(data)
        return jsonify({
            "status": "success",
            "prediction": prediction
        }), 200
    except ValueError as e:
        raise BadRequest(str(e))

@app.errorhandler(BadRequest)
def handle_bad_request(e):
    return jsonify({"error": str(e)}), 400

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
