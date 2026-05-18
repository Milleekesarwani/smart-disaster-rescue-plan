const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Alert = require('../models/Alert');

/**
 * @route   POST /api/sms/incoming
 * @desc    Incoming SMS webhook (Twilio / GSM) that parses pipe-delimited offline SOS packages
 *          Format: SDRP_SOS:<id>|<lat>|<lng>|<type>|<severity>|<title>|<description>
 * @access  Public (Webhook)
 */
router.post('/incoming', async (req, res, next) => {
  try {
    const { From, Body } = req.body;

    if (!From || !Body) {
      return res.status(400).json({ error: "Missing 'From' or 'Body' parameters" });
    }

    console.log(`[SMS Gateway Received] From: ${From}, Body: ${Body}`);

    // Validate custom SDRP offline SMS packet prefix
    if (!Body.startsWith('SDRP_SOS:')) {
      return res.status(400).json({ error: "Invalid SMS payload. Must start with 'SDRP_SOS:'" });
    }

    // Extract the raw payload values
    const payload = Body.substring('SDRP_SOS:'.length);
    const parts = payload.split('|');

    if (parts.length < 5) {
      return res.status(400).json({ error: "Invalid SMS payload format. Insufficient parts." });
    }

    const [alertId, latStr, lngStr, typeRaw, severityRaw, title, description] = parts;
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: "Invalid coordinates in SMS payload." });
    }

    // Map raw packet type to Alert enum ['SOS', 'Medical', 'Evacuation']
    let alertType = 'SOS';
    if (typeRaw) {
      const typeLower = typeRaw.toLowerCase();
      if (typeLower.includes('medical')) {
        alertType = 'Medical';
      } else if (typeLower.includes('evac')) {
        alertType = 'Evacuation';
      }
    }

    // 1. Find or create the civilian user by their phone number
    let user = await User.findOne({ phone: From });
    if (!user) {
      user = await User.create({
        name: `Civilian ${From.slice(-4)}`,
        phone: From,
        role: 'civilian',
        location: {
          type: 'Point',
          coordinates: [lng, lat]
        }
      });
    }

    // 2. Create the Alert linked to this User
    const alert = await Alert.create({
      user: user._id,
      type: alertType,
      status: 'Active',
      location: {
        type: 'Point',
        coordinates: [lng, lat] // Mongo GeoJSON uses [longitude, latitude]
      }
    });

    // 3. Emit real-time dashboard updates via socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('receive_sos', {
        userId: user._id,
        location: [lng, lat],
        type: alertType,
        severity: severityRaw ? severityRaw.toLowerCase() : 'high',
        title: title || 'SMS Emergency SOS',
        description: description || 'Offline civilian rescue request received via SMS Carrier Fallback.'
      });
    }

    // Return JSON success (can be used for custom GSM units and supertest assertions)
    res.status(201).json({
      status: 'success',
      message: 'SMS SOS Alert processed and broadcasted successfully.',
      alert: {
        id: alert._id,
        user: alert.user,
        type: alert.type,
        status: alert.status,
        coordinates: alert.location.coordinates
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
