import polyline from '@mapbox/polyline';

// OSRM Public Demo server API URL base
const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';

export const fetchRoute = async (startPos, endPos) => {
  try {
    const startStr = `${startPos.lng},${startPos.lat}`;
    const endStr = `${endPos.lng},${endPos.lat}`;
    
    // Added steps=true to get turn-by-turn maneuvers
    const url = `${OSRM_BASE_URL}/${startStr};${endStr}?overview=full&geometries=polyline&steps=true`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.code === 'Ok' && data.routes.length > 0) {
      const routeData = data.routes[0];
      const encodedPolyline = routeData.geometry;
      // Mapbox polyline decodes to array of [lat, lng]
      const decodedPoints = polyline.decode(encodedPolyline);
      
      return {
        path: decodedPoints,
        encodedPath: encodedPolyline,
        distance: routeData.distance, // in meters
        duration: routeData.duration, // in seconds
        // Extract maneuvers from legs
        steps: routeData.legs[0]?.steps || []
      };
    }
    
    throw new Error('No route found from OSRM');
  } catch (error) {
    console.error("OSRM Routing error:", error);
    return null;
  }
};
