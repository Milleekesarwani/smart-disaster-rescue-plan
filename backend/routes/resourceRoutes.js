const express = require('express');
const router = express.Router();

// Mock static data for shelters and hospitals
const resources = {
  shelters: [
    { id: 1, name: 'Central High School', capacity: 500, location: [-122.41, 37.77] },
    { id: 2, name: 'Community Center', capacity: 200, location: [-122.42, 37.78] }
  ],
  hospitals: [
    { id: 1, name: 'General Hospital', bedsAvailable: 45, location: [-122.43, 37.76] },
    { id: 2, name: 'City Medical', bedsAvailable: 12, location: [-122.40, 37.79] }
  ]
};

// @route   GET /api/resources/shelters
// @desc    Get all shelters
// @access  Public
router.get('/shelters', (req, res) => {
  res.json(resources.shelters);
});

// @route   GET /api/resources/hospitals
// @desc    Get all hospitals
// @access  Public
router.get('/hospitals', (req, res) => {
  res.json(resources.hospitals);
});

module.exports = router;
