const axios = require('axios');

const ORS_API_KEY = process.env.ORS_API_KEY || 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImI5Y2IzNTVmNTM4NDRjM2U4Njc0N2ZiNzc5MWNjZDg0IiwiaCI6Im11cm11cjY0In0=';
const ORS_BASE_URL = 'https://api.openrouteservice.org';

/**
 * Get driving route and ETA between two points using OpenRouteService
 * @param {number[]} from - [longitude, latitude]
 * @param {number[]} to - [longitude, latitude]
 * @returns {Promise<{distance: number, duration: number, geometry: any}>}
 */
async function getRouteAndEta(from, to) {
  const url = `${ORS_BASE_URL}/v2/directions/driving-car`;
  const headers = {
    Authorization: ORS_API_KEY,
    'Content-Type': 'application/json',
  };
  const body = {
    coordinates: [from, to],
  };
  const response = await axios.post(url, body, { headers });
  const route = response.data.features[0];
  return {
    distance: route.properties.summary.distance, // meters
    duration: route.properties.summary.duration, // seconds
    geometry: route.geometry,
  };
}

/**
 * Get optimal driver for an order based on ETA (Matrix API)
 * @param {Array<{id: string, location: [number, number]}>} drivers
 * @param {[number, number]} orderLocation
 * @returns {Promise<{driverId: string, eta: number, distance: number}>}
 */
async function findOptimalDriver(drivers, orderLocation) {
  if (!drivers.length) throw new Error('No drivers available');
  const locations = drivers.map(d => d.location);
  const url = `${ORS_BASE_URL}/v2/matrix/driving-car`;
  const headers = {
    Authorization: ORS_API_KEY,
    'Content-Type': 'application/json',
  };
  const body = {
    locations: [...locations, orderLocation],
    destinations: [drivers.length], // last index is the order
    sources: drivers.map((_, i) => i),
    metrics: ['duration', 'distance'],
  };
  const response = await axios.post(url, body, { headers });
  const durations = response.data.durations.map(row => row[0]);
  // Find driver with minimum ETA
  let minIdx = 0;
  for (let i = 1; i < durations.length; i++) {
    if (durations[i] < durations[minIdx]) minIdx = i;
  }
  return {
    driverId: drivers[minIdx].id,
    eta: durations[minIdx],
    distance: response.data.distances[minIdx][0],
  };
}

module.exports = {
  getRouteAndEta,
  findOptimalDriver,
};
