import React, { useState, useEffect, useRef } from 'react';
import { Share2, X, Navigation, Info } from 'lucide-react';
import './BottomSheet.css';

const BottomSheet = ({ tripId, destination, routeData, onShare, hasRoute, isNavigating, onStartNavigation, otherUsers = [], arrivalTime = null, routeProgress = 0 }) => {
  const [expanded, setExpanded] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [nearestUser, setNearestUser] = useState(null);
  const [convoyUsers, setConvoyUsers] = useState([]);

  // Use a ref to keep the artificial offset consistent during the trip demo
  const userOffsetRef = useRef(null);

  useEffect(() => {
    let interval;
    if (isNavigating) {
      setCurrentSpeed(24);
      
      // Initialize a random distance offset if not set
      if (userOffsetRef.current === null) {
         // Fake remote user is either 5-15% ahead or behind
         const sign = Math.random() > 0.5 ? 1 : -1;
         userOffsetRef.current = sign * (Math.floor(Math.random() * 10) + 5);
      }

      interval = setInterval(() => {
        // Adjust speed slightly
        setCurrentSpeed(prev => {
          const change = Math.floor(Math.random() * 3) - 1;
          const newSpeed = prev + change;
          return Math.min(Math.max(newSpeed, 22), 28);
        });
        
        // Find nearest user logic
        const usersToCheck = (otherUsers && otherUsers.length > 0) 
            ? otherUsers 
            : [{ id: 'sim_user', isSimulated: true }];
            
        // Compute pseudo-realistic data based on our actual mapping progress
        const myProgress = routeProgress;
        
        const mappedUsers = usersToCheck.map((u, i) => {
          // Calculate an artificial offset based on their index if they don't have one
          const offset = i === 0 ? userOffsetRef.current : (i * 10 - 5);
          const theirProgress = Math.min(100, Math.max(0, myProgress + offset));
          const isAhead = offset > 0;
          const distanceKm = (Math.abs(offset) * 0.2).toFixed(1);
          
          // Their "actual" simulated speed varies from 20-30 slightly adjusted by their progress
          const actualSpeed = Math.floor(Math.random() * 5) + 22; // 22-26 mph
          const suggestedSpeed = isAhead ? 24 + Math.abs(offset) : 24 - Math.abs(offset);
          const clampedSuggested = Math.min(Math.max(suggestedSpeed, 15), 45); // Keep between 15 and 45 mph
          
          return {
            ...u,
            actualSpeed: actualSpeed,
            suggestedSpeed: clampedSuggested,
            completion: theirProgress,
            distanceKm: distanceKm,
            isAhead: isAhead,
            offset: offset
          };
        });
        
        setConvoyUsers(mappedUsers);
        
        // Nearest user is the one with smallest absolute offset
        const nearest = [...mappedUsers].sort((a,b) => Math.abs(a.offset) - Math.abs(b.offset))[0];
        setNearestUser(nearest);
        
      }, 2000);
    } else {
      setCurrentSpeed(0);
      setNearestUser(null);
    }
    return () => clearInterval(interval);
  }, [isNavigating, otherUsers]);

  // Formatting helpers
  const formatMeters = (m) => (m / 1609.34).toFixed(1) + ' mi';
  const formatMinutes = (s) => Math.ceil(s / 60) + ' min'; // Back to minutes only as requested
  const formatTime = (dateObj) => {
    if (!dateObj) return '--:--';
    return dateObj.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  // Ensure otherUsers is an array
  const usersArray = Array.isArray(otherUsers) ? otherUsers : [];

  // Group ETA is roughly the max ETA of anyone
  const myDuration = routeData ? routeData.duration : 0;
  // Use length of usersArray to add artificial delay for demo, but don't hardcode 4 elements if there's only 1 remote user.
  const maxDuration = usersArray.length > 0 
    ? Math.max(myDuration, ...usersArray.map((_, i) => myDuration + ((i + 1) * 60)))
    : myDuration;

  if (!isNavigating) {
    // If not navigating, show a modern "Start" panel
    return (
      <div className="bottom-panel-inactive floating-panel">
        <div className="inactive-content">
          <div className="title-area">
            <h2 className="inactive-title">{destination ? destination.name : "Explore Map"}</h2>
            <p className="inactive-subtitle">Collaborative Navigation Demo</p>
          </div>
          <button 
            className={`start-nav-btn primary-btn ${hasRoute ? 'pulse-btn' : ''}`} 
            onClick={hasRoute ? onStartNavigation : undefined}
            style={{ opacity: hasRoute ? 1 : 0.5, cursor: hasRoute ? 'pointer' : 'not-allowed' }}
          >
            <Navigation size={18} /> {hasRoute ? "Start Navigation" : "Search Destination First"}
          </button>
        </div>
      </div>
    );
  }

  // Active Navigation Panel matching Screenshot
  return (
    <div className="bottom-nav-panel">
      {/* Dynamic Speed Meter and Speed Limit just above panel */}
      <div className="speed-indicators">
        <div className="speed-meter">
          <div className="speed-meter-val">{currentSpeed}</div>
          <div className="speed-meter-unit">mph</div>
        </div>
        <div className="speed-limit-sign">
          <div className="speed-limit-title">SPEED LIMIT</div>
          <div className="speed-limit-num">25</div>
        </div>
      </div>

      {nearestUser && (
        <div 
          className="suggestion-banner" 
          onClick={() => setShowUserPopup(true)}
        >
          <div className="suggestion-icon"><Info size={16} color="#1a73e8"/></div>
          <div className="suggestion-text">
            Keep {nearestUser.suggestedSpeed}mph to catchup with User {nearestUser.id.substring(0, 2).toUpperCase()} ({nearestUser.distanceKm}km {nearestUser.isAhead ? 'ahead' : 'behind'})
          </div>
        </div>
      )}

      {showUserPopup && (
        <div className="user-popup-overlay" onClick={() => setShowUserPopup(false)}>
          <div className="user-popup-content convoy-details-popup" onClick={e => e.stopPropagation()}>
            <div className="user-popup-header">
              <h3>Convoy Details</h3>
              <X size={20} color="#5f6368" style={{cursor: 'pointer'}} onClick={() => setShowUserPopup(false)} />
            </div>
            
            <div className="convoy-table-container">
              <table className="convoy-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Speed</th>
                    <th>Covered</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="me-row">
                    <td>US</td>
                    <td>{currentSpeed} mph</td>
                    <td>{routeProgress}%</td>
                  </tr>
                  {convoyUsers.map((user, idx) => (
                    <tr key={user.id || idx}>
                      <td>{user.id.substring(0, 2).toUpperCase()}</td>
                      <td>{user.actualSpeed} mph</td>
                      <td>{user.completion}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="eta-container floating-panel">
        {/* Left side: close and ETA */}
        <div className="eta-left-col">
          <div className="close-btn-circle" onClick={() => window.location.reload()}>
            <X size={24} color="#5f6368" />
          </div>
          <div className="eta-block">
             <div className="group-est-box">
                <span className="group-est-label">GROUP EST:</span> 
                <span className="group-est-val"> {formatMinutes(maxDuration)}</span>
             </div>
             <div className="eta-time-label">
                ETA {formatTime(arrivalTime)}
             </div>
          </div>
        </div>

        {/* Right side: active participants list */}
        <div className="eta-right-col">
          <div className="participant-time">
            <span className="part-name" style={{ color: '#9c27b0' }}>US:</span>
            <span className="part-val">{formatMinutes(myDuration)}</span>
          </div>
          
          {usersArray.map((user, i) => {
            const label = user.id ? user.id.substring(0, 2).toUpperCase() : `U${i}`;
            return (
              <div className="participant-time" key={user.id || i}>
                <span className="part-name" style={{color: i % 2 === 0 ? '#1a73e8' : '#ea4335'}}>
                  {label}:
                </span>
                <span className="part-val">{formatMinutes(myDuration + ((i + 1) * 60))}</span>
              </div>
            );
          })}

          {!tripId && (
            <button className="collab-btn" onClick={onShare}>
              COLLAB
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BottomSheet;
