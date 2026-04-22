'use client';

import React, { useState, useEffect } from 'react';

interface TimeSlot {
  time: string;
  available: boolean;
  booked?: boolean;
}

interface StylistAvailability {
  stylistId: string;
  stylistName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export const StylistCalendar: React.FC<{
  stylistId: string;
  selectedDate: Date;
  onSelectSlot: (time: string) => void;
}> = ({ stylistId, selectedDate, onSelectSlot }) => {
  const [availability, setAvailability] = useState<StylistAvailability | null>(null);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        const dayOfWeek = selectedDate.getDay();
        const response = await fetch(
          `/api/beautyflow/stylists/${stylistId}/availability?dayOfWeek=${dayOfWeek}`
        );

        if (!response.ok) throw new Error('Failed to fetch availability');

        const data = await response.json();
        setAvailability(data.availability);

        // Generate time slots
        if (data.availability) {
          const slots = generateTimeSlots(data.availability.startTime, data.availability.endTime);
          setTimeSlots(slots);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load availability');
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [stylistId, selectedDate]);

  const generateTimeSlots = (startTime: string, endTime: string): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const current = new Date();
    current.setHours(startHour, startMin, 0);

    const end = new Date();
    end.setHours(endHour, endMin, 0);

    while (current < end) {
      const hours = String(current.getHours()).padStart(2, '0');
      const minutes = String(current.getMinutes()).padStart(2, '0');
      slots.push({
        time: `${hours}:${minutes}`,
        available: true,
        booked: false,
      });

      current.setMinutes(current.getMinutes() + 30); // 30-minute slots
    }

    return slots;
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Loading availability...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        <p>{error}</p>
      </div>
    );
  }

  if (!availability || timeSlots.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No availability for the selected day</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-purple-50 p-4 rounded-lg">
        <p className="text-sm text-gray-600">
          Available: {availability.startTime} - {availability.endTime}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {timeSlots.map((slot) => (
          <button
            key={slot.time}
            onClick={() => onSelectSlot(slot.time)}
            disabled={!slot.available || slot.booked}
            className={`py-2 px-3 rounded text-sm font-semibold transition-colors ${
              slot.booked
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : slot.available
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {slot.time}
          </button>
        ))}
      </div>
    </div>
  );
};

/**
 * Stylist availability management component (for stylists to set hours)
 */
export const StylistAvailabilityManager: React.FC<{ stylistId: string }> = ({ stylistId }) => {
  const [availability, setAvailability] = useState<Record<number, { start: string; end: string }>>({
    0: { start: '10:00', end: '18:00' },
    1: { start: '09:00', end: '18:00' },
    2: { start: '09:00', end: '18:00' },
    3: { start: '09:00', end: '18:00' },
    4: { start: '09:00', end: '18:00' },
    5: { start: '09:00', end: '18:00' },
    6: { start: '10:00', end: '16:00' },
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const slots = Object.entries(availability).map(([day, times]) => ({
        dayOfWeek: parseInt(day),
        startTime: times.start,
        endTime: times.end,
      }));

      const response = await fetch(`/api/beautyflow/stylists/${stylistId}/availability`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slots }),
      });

      if (!response.ok) throw new Error('Failed to save availability');

      setMessage({ type: 'success', text: 'Availability updated successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-4">
      <h3 className="text-lg font-bold text-gray-800">Work Schedule</h3>

      {message && (
        <div
          className={`px-4 py-3 rounded ${
            message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-3">
        {days.map((day, index) => (
          <div key={index} className="flex items-center gap-4">
            <label className="w-24 font-semibold text-gray-700">{day}</label>
            <div className="flex gap-2 items-center">
              <input
                type="time"
                value={availability[index].start}
                onChange={(e) =>
                  setAvailability({
                    ...availability,
                    [index]: { ...availability[index], start: e.target.value },
                  })
                }
                className="px-2 py-1 border border-gray-300 rounded"
              />
              <span className="text-gray-500">to</span>
              <input
                type="time"
                value={availability[index].end}
                onChange={(e) =>
                  setAvailability({
                    ...availability,
                    [index]: { ...availability[index], end: e.target.value },
                  })
                }
                className="px-2 py-1 border border-gray-300 rounded"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-blue-600 text-white font-semibold py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Schedule'}
      </button>
    </div>
  );
};

export default StylistCalendar;
