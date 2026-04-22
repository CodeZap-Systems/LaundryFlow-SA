const express = require('express');
const router = express.Router();
const {
  getAvailableSlots,
  getCurrentStage,
  getWeeklyOutlook,
  rescheduleAffected,
  checkLoadSheddingAtTime,
} = require('../controllers/schedulingController');

/**
 * GET /api/scheduling/available-slots
 * Get available time slots for a specific date
 * Query: date (YYYY-MM-DD)
 */
router.get('/available-slots', getAvailableSlots);

/**
 * GET /api/scheduling/current-stage
 * Get current load shedding stage (0-8)
 */
router.get('/current-stage', getCurrentStage);

/**
 * GET /api/scheduling/weekly-outlook
 * Get 7-day view of outages for admin dashboard
 */
router.get('/weekly-outlook', getWeeklyOutlook);

/**
 * POST /api/scheduling/reschedule-affected
 * Find and reschedule orders affected by load shedding outages
 * Admin-only endpoint (should be protected with middleware)
 */
router.post('/reschedule-affected', rescheduleAffected);

/**
 * GET /api/scheduling/check-load-shedding
 * Check if load shedding is scheduled during a time window
 * Query: startTime (ISO), endTime (ISO)
 */
router.get('/check-load-shedding', checkLoadSheddingAtTime);

module.exports = router;
