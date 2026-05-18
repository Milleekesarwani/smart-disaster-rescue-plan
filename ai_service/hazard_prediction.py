def predict_hazard_risk(data):
    """
    Predicts the risk score for flood or fire based on environmental data.
    Uses rule-based logic as a baseline proxy for a time-series ML model.
    
    Expected data payload:
    {
        "type": "flood" | "fire",
        "temperature": float (Celsius),
        "humidity": float (Percentage),
        "rainfall": float (mm),
        "water_level": float (meters)
    }
    """
    hazard_type = data.get("type", "unknown").lower()
    
    if hazard_type == "flood":
        rainfall = data.get("rainfall", 0)
        water_level = data.get("water_level", 0)
        
        # Simple risk calculation for floods
        risk_score = min(100.0, (rainfall * 0.5) + (water_level * 10))
        
        if risk_score > 80:
            severity = "CRITICAL"
        elif risk_score > 50:
            severity = "HIGH"
        elif risk_score > 20:
            severity = "MODERATE"
        else:
            severity = "LOW"
            
        return {"risk_score": round(risk_score, 2), "severity": severity, "type": "flood"}
        
    elif hazard_type == "fire":
        temp = data.get("temperature", 25)
        humidity = data.get("humidity", 50)
        
        # High temp + low humidity = high fire risk
        temp_factor = max(0, temp - 30) * 2  # Exponential risk above 30C
        humidity_factor = max(0, 40 - humidity) * 1.5 # Exponential risk below 40% humidity
        
        risk_score = min(100.0, temp_factor + humidity_factor + (temp * 0.5))
        
        if risk_score > 85:
            severity = "CRITICAL"
        elif risk_score > 60:
            severity = "HIGH"
        elif risk_score > 30:
            severity = "MODERATE"
        else:
            severity = "LOW"
            
        return {"risk_score": round(risk_score, 2), "severity": severity, "type": "fire"}
        
    else:
        raise ValueError("Invalid or missing hazard type. Must be 'flood' or 'fire'.")
