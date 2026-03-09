export const searchLocation = async (query) => {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
        // Nominatim requires a user-agent
      }
    });
    
    const results = await response.json();
    if (results && results.length > 0) {
      const bestMatch = results[0];
      return {
        lat: parseFloat(bestMatch.lat),
        lng: parseFloat(bestMatch.lon),
        name: bestMatch.display_name.split(',')[0],
        fullName: bestMatch.display_name
      };
    }
    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
};
