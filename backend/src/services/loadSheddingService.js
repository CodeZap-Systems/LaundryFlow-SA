const axios = require('axios');

const ESKOM_API_BASE = 'https://developer.sepush.co.za/business/2.0';
const AREA_ID = 'eskde-10-buccleughsandtonnorth'; // Buccleuch area
const CACHE_DURATION = {
  STAGE: 30 * 60 * 1000, // 30 minutes
  SCHEDULE: 2 * 60 * 60 * 1000, // 2 hours
};

// In-memory cache
let cache = {
  stage: { data: null, timestamp: 0 },
  schedule: { data: null, timestamp: 0 },
};

/**
 * Make API request with error handling
 */
async function makeApiRequest(endpoint, params = {}) {
  try {
    const response = await axios.get(`${ESKOM_API_BASE}${endpoint}`, {
      headers: {
        'Authorization': `Token ${process.env.ESKOM_API_KEY}`,
      },
      params,
    });
    return response.data;
  } catch (error) {
    console.error(`EskomSePush API error on ${endpoint}:`, error.message);
    throw new Error(`Failed to fetch from EskomSePush API: ${error.message}`);
  }
}

/**
 * Get current load shedding stage (0-8)
 * Cached for 30 minutes
 */
exports.getCurrentStage = async () => {
  try {
    const now = Date.now();
    const cached = cache.stage;

    // Return cached data if still valid
    if (cached.data && now - cached.timestamp < CACHE_DURATION.STAGE) {
      console.log('Returning cached stage data');
      return cached.data;
    }

    // Fetch fresh data
    const data = await makeApiRequest('/status');
    const stage = data.status.stage;

    // Update cache
    cache.stage = {
      data: stage,
      timestamp: now,
    };

    console.log(`Current load shedding stage: ${stage}`);
    return stage;
  } catch (error) {
    console.error('Error getting current stage:', error);
    // Return cached data even if expired, or 0 as fallback
    return cache.stage.data || 0;
  }
};

/**
 * Get area schedule for next 7 days
 * Cached for 2 hours
 */
exports.getAreaSchedule = async (areaId = AREA_ID) => {
  try {
    const now = Date.now();
    const cached = cache.schedule;

    // Return cached data if still valid
    if (cached.data && now - cached.timestamp < CACHE_DURATION.SCHEDULE) {
      console.log('Returning cached schedule data');
      return cached.data;
    }

    // Fetch fresh data
    const data = await makeApiRequest('/area', { id: areaId });
    const schedule = data.events || [];

    // Update cache
    cache.schedule = {
      data: schedule,
      timestamp: now,
    };

    console.log(`Fetched schedule for ${areaId}: ${schedule.length} events`);
    return schedule;
  } catch (error) {
    console.error('Error getting area schedule:', error);
    // Return cached data or empty array
    return cache.schedule.data || [];
  }
};

/**
 * Check if there's an outage during a given time window
 * Returns { hasOutage, outageStart, outageEnd, stage }
 */
exports.isOutageDuring = async (startDatetime, endDatetime) => {
  try {
    const schedule = await exports.getAreaSchedule();
    const startTime = new Date(startDatetime).getTime();
    const endTime = new Date(endDatetime).getTime();

    for (const event of schedule) {
      const eventStart = new Date(event.start).getTime();
      const eventEnd = new Date(event.end).getTime();

      // Check for overlap
      if (eventStart < endTime && eventEnd > startTime) {
        return {
          hasOutage: true,
          outageStart: event.start,
          outageEnd: event.end,
          stage: event.stage || 0,
        };
      }
    }

    return {
      hasOutage: false,
      outageStart: null,
      outageEnd: null,
      stage: null,
    };
  } catch (error) {
    console.error('Error checking outage:', error);
    return {
      hasOutage: false,
      outageStart: null,
      outageEnd: null,
      stage: null,
    };
  }
};

/**
 * Get available time slots for a date
 * Generates 2-hour slots from 08:00 to 18:00
 * Marks each as AVAILABLE, OUTAGE, or RISKY (within 1hr of outage)
 */
exports.getAvailableTimeSlots = async (date) => {
  try {
    const schedule = await exports.getAreaSchedule();
    const slots = [];

    // Parse date (format: YYYY-MM-DD or Date object)
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const dateString = dateObj.toISOString().split('T')[0];

    // Generate slots from 08:00 to 18:00 (2-hour intervals)
    const startHour = 8;
    const endHour = 18;

    for (let hour = startHour; hour < endHour; hour += 2) {
      const slotStart = new Date(`${dateString}T${String(hour).padStart(2, '0')}:00:00`);
      const slotEnd = new Date(slotStart.getTime() + 2 * 60 * 60 * 1000); // +2 hours

      let status = 'AVAILABLE';
      let reason = null;
      let conflictingEvent = null;

      // Check against all scheduled outages
      for (const event of schedule) {
        const eventStart = new Date(event.start).getTime();
        const eventEnd = new Date(event.end).getTime();
        const slotStartTime = slotStart.getTime();
        const slotEndTime = slotEnd.getTime();

        // Check for direct overlap (OUTAGE)
        if (eventStart < slotEndTime && eventEnd > slotStartTime) {
          status = 'OUTAGE';
          reason = `Load shedding: ${event.start} to ${event.end}`;
          conflictingEvent = event;
          break;
        }

        // Check if within 1 hour of outage (RISKY)
        const oneHourBefore = eventStart - 60 * 60 * 1000;
        const oneHourAfter = eventEnd + 60 * 60 * 1000;

        if (
          (slotStartTime >= oneHourBefore && slotStartTime < eventStart) ||
          (slotEndTime > eventEnd && slotEndTime <= oneHourAfter)
        ) {
          if (status === 'AVAILABLE') {
            status = 'RISKY';
            reason = `Close to load shedding at ${event.start}`;
            conflictingEvent = event;
          }
        }
      }

      slots.push({
        time: slotStart.toISOString(),
        label: `${String(hour).padStart(2, '0')}:00 - ${String(hour + 2).padStart(2, '0')}:00`,
        status,
        reason,
        outageStart: conflictingEvent?.start,
        outageEnd: conflictingEvent?.end,
      });
    }

    return slots;
  } catch (error) {
    console.error('Error getting available slots:', error);
    // Return all slots as AVAILABLE as fallback
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const dateString = dateObj.toISOString().split('T')[0];
    const slots = [];

    for (let hour = 8; hour < 18; hour += 2) {
      const slotStart = new Date(`${dateString}T${String(hour).padStart(2, '0')}:00:00`);
      slots.push({
        time: slotStart.toISOString(),
        label: `${String(hour).padStart(2, '0')}:00 - ${String(hour + 2).padStart(2, '0')}:00`,
        status: 'AVAILABLE',
        reason: null,
        outageStart: null,
        outageEnd: null,
      });
    }

    return slots;
  }
};

/**
 * Filter time slots to remove outages and mark risky slots
 * Returns cleaned slot array
 */
exports.blockTimeSlotsWithOutages = async (proposedSlots, date) => {
  try {
    // Get all available slots for the date
    const availableSlots = await exports.getAvailableTimeSlots(date);
    const slotMap = new Map(availableSlots.map((s) => [s.time, s]));

    // Filter proposed slots
    const cleanedSlots = proposedSlots
      .map((slot) => {
        const matchingAvailableSlot = slotMap.get(slot.time);
        if (!matchingAvailableSlot) {
          return { ...slot, status: 'UNKNOWN' };
        }

        return {
          ...slot,
          status: matchingAvailableSlot.status,
          reason: matchingAvailableSlot.reason,
          outageStart: matchingAvailableSlot.outageStart,
          outageEnd: matchingAvailableSlot.outageEnd,
        };
      })
      .filter((slot) => slot.status !== 'OUTAGE'); // Remove OUTAGE slots

    return cleanedSlots;
  } catch (error) {
    console.error('Error blocking time slots:', error);
    // Return all proposed slots as-is
    return proposedSlots;
  }
};

/**
 * Clear cache (useful for testing or forcing refresh)
 */
exports.clearCache = () => {
  cache = {
    stage: { data: null, timestamp: 0 },
    schedule: { data: null, timestamp: 0 },
  };
  console.log('Load shedding cache cleared');
};

/**
 * Get cache status (for debugging)
 */
exports.getCacheStatus = () => {
  const now = Date.now();
  return {
    stage: {
      isCached: cache.stage.data !== null,
      age: cache.stage.timestamp ? `${Math.round((now - cache.stage.timestamp) / 1000)}s` : 'never',
      expiresIn: cache.stage.timestamp
        ? `${Math.round((CACHE_DURATION.STAGE - (now - cache.stage.timestamp)) / 1000)}s`
        : 'expired',
    },
    schedule: {
      isCached: cache.schedule.data !== null,
      age: cache.schedule.timestamp ? `${Math.round((now - cache.schedule.timestamp) / 1000)}s` : 'never',
      expiresIn: cache.schedule.timestamp
        ? `${Math.round((CACHE_DURATION.SCHEDULE - (now - cache.schedule.timestamp)) / 1000)}s`
        : 'expired',
    },
  };
};
