import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Custom Marker Icon for Route Preview (Blue Dot instead of Arrow)
const createPreviewUserIcon = (counterRotation) => {
  return L.divIcon({
    className: 'custom-nav-dot',
    html: `
      <div style="filter: drop-shadow(0px 2px 4px rgba(0,0,0,0.4)); transform: rotate(${counterRotation}deg);">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="#1a73e8" stroke="white" stroke-width="3"/>
        </svg>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

// Custom Marker Icon for Active Navigation (Blue Navigation Arrow)
const createNavArrowIcon = () => {
  return L.divIcon({
    className: 'custom-nav-arrow',
    html: `
      <div style="filter: drop-shadow(0px 4px 8px rgba(0,0,0,0.5)); transform: rotate(180deg);">
        <svg width="48" height="48" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 2L34 34L20 28L6 34L20 2Z" fill="#1a73e8" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
        </svg>
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  });
};

// Custom Marker Icon for Other Users (Colored Circle with Initials)
const createOtherUserIcon = (id, index, counterRotation) => {
  // Cycle through some Google-y colors
  const colors = ['#ea4335', '#9c27b0', '#ff9800', '#0f9d58'];
  const color = colors[index % colors.length];
  const initials = id ? id.substring(0, 2).toUpperCase() : 'U';

  return L.divIcon({
    className: 'custom-user-circle',
    html: `
      <div style="
        width: 34px; 
        height: 34px; 
        background-color: ${color}; 
        border: 2px solid white; 
        border-radius: 50%; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        color: white; 
        font-family: inherit;
        font-weight: 700; 
        font-size: 14px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
        transform: rotate(${counterRotation}deg);
      ">
        ${initials}
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
};

// Detects manual map interaction to disable auto-centering
const MapInteractionHandler = ({ setIsAutoCentering, isNavigating }) => {
  useMapEvents({
    dragstart: () => {
      if (isNavigating) setIsAutoCentering(false);
    }
  });
  return null;
};

// Component to handle map bounds and auto-panning
const MapController = ({ users, routeCoordinates, isNavigating, mapBearing, isAutoCentering }) => {
  const map = useMap();

  useEffect(() => {
    if (!users || users.length === 0) return;

    if (isNavigating) {
      if (isAutoCentering) {
        // Find the current user
        const me = users.find(u => u.isMe);
        if (me) {
          // Zoom in close and center EXACTLY on the user during active navigation.
          map.setView([me.lat, me.lng], 18, { animate: true, duration: 0.5 });
        }
      }
    } else {
      // Preview mode: show the whole route and all users
      const latLngs = users.map(u => [u.lat, u.lng]);
      if (routeCoordinates && routeCoordinates.length > 0) {
        latLngs.push(...routeCoordinates);
      }
      
      const bounds = L.latLngBounds(latLngs);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }
    }
    
    // Changing map container size via CSS to 200% means Leaflet needs to re-evaluate its size bounds
    setTimeout(() => {
      map.invalidateSize();
    }, 600); // 600ms to allow CSS transitions to finish

  }, [map, users, routeCoordinates, isNavigating, isAutoCentering]);

  return null;
};

const MapComponent = ({ users = [], route = null, isNavigating = false, mapBearing = 0 }) => {
  const [isAutoCentering, setIsAutoCentering] = useState(true);

  // Automatically resume centering if navigation mode toggles
  useEffect(() => {
    setIsAutoCentering(true);
  }, [isNavigating]);

  // Center roughly on the first user if valid
  const initCenter = users.length > 0 ? [users[0].lat, users[0].lng] : [51.505, -0.09];

  const rotationDegrees = (isNavigating && isAutoCentering) ? Math.round(-mapBearing) : 0;
  
  // Fix CSS Aspect Ratio Centering: margin percentages use *Width*. Absolute top/left percentages use *Height*.
  const mapContainerStyle = (isNavigating && isAutoCentering) ? { 
    position: 'absolute',
    top: '-100%',
    left: '-100%',
    height: '300%',  
    width: '300%',
    transition: 'transform 0.4s ease-in-out',
    WebkitTransition: '-webkit-transform 0.4s ease-in-out',
    transformOrigin: '50% 50%', 
    // In CSS, ordering matters. rotateX tilts the view. rotateZ spins the map on that tilted plane.
    transform: `perspective(1000px) rotateX(45deg) rotateZ(${rotationDegrees}deg)`,
    WebkitTransform: `perspective(1000px) rotateX(45deg) rotateZ(${rotationDegrees}deg)`,
    willChange: 'transform' // Hardware acceleration hint
  } : {
    position: 'absolute',
    top: '0',
    left: '0',
    height: '100%',
    width: '100%',
    transition: 'transform 0.4s ease-in-out',
    WebkitTransition: '-webkit-transform 0.4s ease-in-out',
    transformOrigin: '50% 50%', 
    transform: 'perspective(1000px) rotateX(0deg) rotateZ(0deg)',
    WebkitTransform: 'perspective(1000px) rotateX(0deg) rotateZ(0deg)',
    willChange: 'transform'
  };

  return (
    <div style={{ height: '100%', width: '100%', overflow: 'hidden', backgroundColor: '#e5e3df', position: 'relative' }}>
      <div style={mapContainerStyle}>
        <MapContainer 
          center={initCenter} 
          zoom={isNavigating ? 17 : 14} 
          zoomControl={false} 
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {users.map((user, index) => {
          let icon;
          
          // Elements drawn ON the map will also be rotated by mapContainerStyle.
          // The Navigation Arrow wants to stay pointing "Up" so it doesn't need counter rotation (the map turns beneath it).
          // But Other Users and the Preview Dot should always stay upright, so we counter-rotate them.
          const counterRotate = (isNavigating && isAutoCentering) ? mapBearing : 0;

          if (user.isMe) {
            icon = isNavigating ? createNavArrowIcon() : createPreviewUserIcon(counterRotate);
          } else {
            icon = createOtherUserIcon(user.id, index, counterRotate);
          }

          return (
            <Marker 
              key={user.id} 
              position={[user.lat, user.lng]} 
              icon={icon} 
              zIndexOffset={user.isMe ? 100 : 50} 
            />
          );
        })}

        {route && (
          <Polyline positions={route} color="#1a73e8" weight={8} opacity={0.6} />
        )}
        {route && (
          <Polyline positions={route} color="#1a73e8" weight={4} opacity={1.0} />
        )}

        <MapInteractionHandler setIsAutoCentering={setIsAutoCentering} isNavigating={isNavigating} />
        <MapController users={users} routeCoordinates={route} isNavigating={isNavigating} mapBearing={mapBearing} isAutoCentering={isAutoCentering} />
      </MapContainer>
      </div>

      {/* Floating Re-center Button (stays square to the viewport) */}
      {isNavigating && !isAutoCentering && (
        <button 
          onClick={() => setIsAutoCentering(true)}
          style={{
            position: 'absolute',
            bottom: '120px', // Push up above the bottom sheet
            right: '20px',
            zIndex: 1000,
            backgroundColor: 'white',
            border: 'none',
            borderRadius: '24px',
            padding: '12px 20px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            fontWeight: 'bold',
            color: '#1a73e8',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
        >
          <LocateFixed size={20} />
          Re-center
        </button>
      )}
    </div>
  );
};

export default MapComponent;
