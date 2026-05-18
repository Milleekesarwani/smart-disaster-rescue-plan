const mongoose = require('mongoose');

const droneDetectionSchema = new mongoose.Schema({
  droneId: {
    type: String,
    required: true,
    default: 'alpha-1'
  },
  class: {
    type: String,
    enum: ['person', 'hazard', 'fire', 'flood'],
    default: 'person'
  },
  confidence: {
    type: Number,
    required: true,
    min: 0,
    max: 1
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true
    }
  }
}, {
  timestamps: true
});

droneDetectionSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('DroneDetection', droneDetectionSchema);
