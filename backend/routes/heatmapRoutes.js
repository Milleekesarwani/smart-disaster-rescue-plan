const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const Alert = require('../models/Alert');
const DroneDetection = require('../models/DroneDetection');
const User = require('../models/User');

/**
 * @route   POST /api/heatmap/reports
 * @desc    Submit crowd-sourced civilian report from mobile application
 */
router.post('/reports', async (req, res, next) => {
  try {
    const { phone, disasterType, description, coordinates } = req.body;

    if (!phone || !disasterType || !description || !coordinates || coordinates.length !== 2) {
      return res.status(400).json({ error: "Missing required fields (phone, disasterType, description, coordinates)" });
    }

    // 1. Find or create civilian user
    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({
        name: `Civilian ${phone.slice(-4)}`,
        phone,
        role: 'civilian',
        location: {
          type: 'Point',
          coordinates
        }
      });
    }

    // 2. Save the crowd report
    const report = await Report.create({
      user: user._id,
      disasterType,
      description,
      location: {
        type: 'Point',
        coordinates
      },
      status: 'Pending'
    });

    // 3. Emit real-time updates via WebSocket
    const io = req.app.get('io');
    if (io) {
      // Broadcast receiving alert to sync CommandCenter list
      io.emit('receive_sos', {
        id: report._id,
        userId: user._id,
        location: coordinates,
        type: disasterType,
        severity: 'medium',
        title: `${disasterType} Report`,
        description
      });
      // Broadcast heatmap recalculated update
      io.emit('heatmap_update', { trigger: 'report_added', reportId: report._id });
    }

    res.status(201).json({
      status: 'success',
      message: 'Mobile crowd report submitted successfully.',
      report
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/heatmap/drone-detections
 * @desc    Submit real-time drone telemetry detection from AI YOLO frames
 */
router.post('/drone-detections', async (req, res, next) => {
  try {
    const { droneId, className, confidence, coordinates } = req.body;

    if (!className || !confidence || !coordinates || coordinates.length !== 2) {
      return res.status(400).json({ error: "Missing required fields (className, confidence, coordinates)" });
    }

    // Save AI drone detection
    const detection = await DroneDetection.create({
      droneId: droneId || 'alpha-1',
      class: className,
      confidence,
      location: {
        type: 'Point',
        coordinates
      }
    });

    // Emit real-time WebSockets update
    const io = req.app.get('io');
    if (io) {
      io.emit('receive_drone_update', {
        droneId: droneId || 'alpha-1',
        status: 'scanning',
        detectionsCount: 1,
        latestDetection: {
          class: className,
          confidence,
          coordinates
        }
      });
      io.emit('heatmap_update', { trigger: 'drone_detection_added', detectionId: detection._id });
    }

    res.status(201).json({
      status: 'success',
      message: 'AI drone detection registered successfully.',
      detection
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/heatmap
 * @desc    Fetch merged, cohesive crowd-sourced heatmap points from all sources
 */
router.get('/', async (req, res, next) => {
  try {
    // 1. Fetch from all three database sources
    const [reports, alerts, detections] = await Promise.all([
      Report.find().populate('user'),
      Alert.find().populate('user'),
      DroneDetection.find()
    ]);

    const heatmapPoints = [];

    // 2. Map and normalize reports from mobile app
    reports.forEach(report => {
      if (report.location && report.location.coordinates) {
        // Map disaster types to standard weights (1 to 3)
        let intensity = 1;
        let severity = 'medium';
        const type = report.disasterType.toLowerCase();
        if (type.includes('flood') || type.includes('fire') || type.includes('earthquake')) {
          intensity = 2;
          severity = 'high';
        }

        heatmapPoints.push({
          id: report._id,
          lat: report.location.coordinates[1],
          lng: report.location.coordinates[0],
          source: 'mobile_app',
          type: report.disasterType,
          severity,
          intensity,
          description: report.description,
          timestamp: report.createdAt
        });
      }
    });

    // 3. Map and normalize alerts (includes mobile app SOS and SMS gateway reports)
    alerts.forEach(alert => {
      if (alert.location && alert.location.coordinates) {
        let intensity = 2;
        let severity = 'high';
        if (alert.status === 'Active') {
          intensity = 3;
          severity = 'critical';
        }

        heatmapPoints.push({
          id: alert._id,
          lat: alert.location.coordinates[1],
          lng: alert.location.coordinates[0],
          source: alert.user && alert.user.name && alert.user.name.startsWith('Civilian ') ? 'sms' : 'mobile_app',
          type: alert.type || 'SOS Alert',
          severity,
          intensity,
          description: `Emergency emergency alert triggered: Type is ${alert.type || 'SOS'}. Status: ${alert.status}.`,
          timestamp: alert.createdAt
        });
      }
    });

    // 4. Map and normalize AI drone detections
    detections.forEach(det => {
      if (det.location && det.location.coordinates) {
        let intensity = 1;
        let severity = 'info';
        if (det.confidence >= 0.9) {
          intensity = 3;
          severity = 'critical';
        } else if (det.confidence >= 0.7) {
          intensity = 2;
          severity = 'high';
        }

        heatmapPoints.push({
          id: det._id,
          lat: det.location.coordinates[1],
          lng: det.location.coordinates[0],
          source: 'drone_ai',
          type: `AI Drone: ${det.class}`,
          severity,
          intensity,
          description: `AI detected threat of class '${det.class}' with confidence ${(det.confidence * 100).toFixed(0)}%.`,
          timestamp: det.createdAt
        });
      }
    });

    // Respond with unified payload
    res.status(200).json({
      status: 'success',
      count: heatmapPoints.length,
      points: heatmapPoints
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
