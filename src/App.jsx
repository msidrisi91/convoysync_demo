import React, { useState, useEffect, useRef } from 'react';
import MapComponent from './components/MapComponent';
import TopSearchBar from './components/TopSearchBar';
import BottomSheet from './components/BottomSheet';
import NavigationHeader from './components/NavigationHeader';
import FloatingActions from './components/FloatingActions';
import ChatPopup from './components/ChatPopup';
import NotificationToast from './components/NotificationToast';
import { searchLocation } from './services/geocoding';
import { fetchRoute } from './services/routing';
import { subscribeToTripUsers, publishLocation, leaveTrip, subscribeToTripData, publishTripData, subscribeToTripChat, sendChatMessage } from './services/firebaseSync';
import { calculateBearing } from './utils/mathUtils';
import polyline from '@mapbox/polyline';
import './index.css';

const generateId = () => Math.random().toString(36).substring(2, 9);

function App() {
  const [userId] = useState(() => `user_${generateId()}`);
  const [tripId, setTripId] = useState(null);
  
  const [destination, setDestination] = useState(null);
  const [routeData, setRouteData] = useState(null);
  
  // Navigation State
  const [hasRoute, setHasRoute] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [mapBearing, setMapBearing] = useState(0);
  const [routeProgress, setRouteProgress] = useState(0);

  const [myLocation, setMyLocation] = useState({ lat: 51.505, lng: -0.09 });
  const [otherUsers, setOtherUsers] = useState([]);

  // Chat State
  const [chatMode, setChatMode] = useState('hidden'); // 'hidden', 'mini', 'full'
  const [toastNotification, setToastNotification] = useState(null);
  const prevMessagesLengthRef = useRef(0);
  const [chatMessages, setChatMessages] = useState([]);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const simulationInterval = useRef(null);
  const routeIndex = useRef(0);

  const [arrivalTime, setArrivalTime] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trip = params.get('trip');
    if (trip) setTripId(trip);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log('Geolocation denied or failed, using default')
      );
    }
  }, []);

  useEffect(() => {
    if (tripId) {
      const unsubscribeUsers = subscribeToTripUsers(tripId, userId, (users) => setOtherUsers(users));
      const unsubscribeChat = subscribeToTripChat(tripId, (msgs) => setChatMessages(msgs));
      
      return () => {
        unsubscribeUsers();
        unsubscribeChat();
        leaveTrip(tripId, userId);
      };
    }
  }, [tripId, userId]);

  useEffect(() => {
    if (tripId) {
      publishLocation(tripId, userId, myLocation.lat, myLocation.lng);
    }
  }, [tripId, userId, myLocation]);

  // Listen for new messages for toasts and auto-play
  useEffect(() => {
    if (chatMessages.length > prevMessagesLengthRef.current && prevMessagesLengthRef.current > 0) {
      const newMsgs = chatMessages.slice(prevMessagesLengthRef.current);
      newMsgs.forEach(msg => {
        if (msg.userId !== userId) {
          if (msg.type === 'text') {
            if (chatMode !== 'full') {
              const sender = otherUsers.find(u => u.id === msg.userId);
              const senderName = sender ? sender.id.substring(0, 2).toUpperCase() : msg.userId.substring(0, 2).toUpperCase();
              setToastNotification({ message: msg.text, senderName });
            }
          } else if (msg.type === 'voice') {
            try {
              const audio = new Audio(`data:audio/webm;base64,${msg.audioBase64}`);
              audio.play().catch(e => console.log('Autoplay prevented:', e));
            } catch (err) {
              console.log('Error playing audio', err);
            }
          }
        }
      });
    }
    prevMessagesLengthRef.current = chatMessages.length;
  }, [chatMessages, userId, otherUsers, chatMode]);

  // Subscribe to shared route data if joining someone else's trip
  useEffect(() => {
    if (tripId) {
      const unsubscribe = subscribeToTripData(tripId, (data) => {
        if (data.destination) setDestination(data.destination);
        if (data.routeData) {
          // Re-inflate the path array from the encoded string
          if (data.routeData.encodedPath) {
            data.routeData.path = polyline.decode(data.routeData.encodedPath);
          }
          setRouteData(data.routeData);
          setHasRoute(true);
        }
      });
      return () => unsubscribe();
    }
  }, [tripId]);

  const handleSearch = async (query) => {
    if (!query) return;
    
    const destCoords = await searchLocation(query);
    if (destCoords) {
      setDestination({ name: destCoords.name, coords: { lat: destCoords.lat, lng: destCoords.lng } });
      
      const routeInfo = await fetchRoute(myLocation, { lat: destCoords.lat, lng: destCoords.lng });
      if (routeInfo && routeInfo.path.length > 0) {
        setRouteData(routeInfo);
        setHasRoute(true);
        
        // If we form a route while sharing a trip, publish it to others
        if (tripId) {
          // Do not send the massive array of arrays (path) to RTDB. Send the string.
          const routeToShare = { ...routeInfo };
          delete routeToShare.path; // Remove the massive array
          
          publishTripData(tripId, { name: destCoords.name, coords: { lat: destCoords.lat, lng: destCoords.lng } }, routeToShare);
        }
        
        // Do not start simulation yet, wait for user to click Start
      } else {
        alert("Could not find a driving route. Try a closer destination.");
      }
    } else {
      alert("Location not found.");
    }
  };

  const handleStartNavigation = () => {
    if (routeData) {
      setIsNavigating(true);
      // Calculate constant arrival time
      const arrival = new Date();
      arrival.setSeconds(arrival.getSeconds() + (routeData.duration || 0));
      setArrivalTime(arrival);
      
      startSimulation(routeData);
    }
  };

  const handleSendMessage = (payload) => {
    if (tripId) {
      sendChatMessage(tripId, userId, payload);
    }
  };

  const handlePTTStart = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result.split(',')[1];
          // Send to Firebase
          handleSendMessage({ type: 'voice', audioBase64: base64data });
        };
        // Stop all tracks to release mic
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
    } catch (err) {
      console.error("Mic access denied or error:", err);
      alert("Microphone access is required for push-to-talk.");
    }
  };

  const handlePTTEnd = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const startSimulation = (routeInfo) => {
    if (simulationInterval.current) clearInterval(simulationInterval.current);
    routeIndex.current = 0;
    setCurrentStepIndex(0);

    const path = routeInfo.path;
    const steps = routeInfo.steps || [];
    const initialDuration = routeInfo.duration || 0;
    
    // Very naive simulation stepping:
    // We assume every ~10 path points corresponds to moving closer to the next step maneuver.
    // Real navigation systems calculate distance to the specific coordinate of the next maneuver.
    // For demo purposes, we'll advance the step instruction roughly evenly across the path.
    const pathPointsPerStep = Math.max(1, Math.floor(path.length / Math.max(1, steps.length)));

    simulationInterval.current = setInterval(() => {
      routeIndex.current += 1;
      
      if (routeIndex.current >= path.length) {
        clearInterval(simulationInterval.current);
        setIsNavigating(false);
        return;
      }

      // Update location and bearing
      const currentPoint = path[routeIndex.current - 1] || path[routeIndex.current];
      const nextPoint = path[routeIndex.current];
      
      // Leaflet/OSRM coordinates are usually [lat, lng]
      const bearing = calculateBearing(currentPoint[0], currentPoint[1], nextPoint[0], nextPoint[1]);
      
      setMyLocation({ lat: nextPoint[0], lng: nextPoint[1] });
      setMapBearing(bearing);

      // Decrease the remaining duration based on percentage of route completed
      const progressRatio = routeIndex.current / path.length;
      setRouteProgress(Math.floor(progressRatio * 100));
      const remainingDuration = Math.max(0, initialDuration * (1 - progressRatio));
      
      setRouteData(prev => prev ? { ...prev, duration: remainingDuration } : prev);

      // Update instructions
      const calculatedStepIndex = Math.floor(routeIndex.current / pathPointsPerStep);
      if (calculatedStepIndex < steps.length && calculatedStepIndex !== currentStepIndex) {
        setCurrentStepIndex(calculatedStepIndex);
      }

    }, 800);
  };

  const handleShareTrip = () => {
    const newTripId = tripId || generateId();
    setTripId(newTripId);
    
    // If the host already searched for a route BEFORE clicking share, push it up immediately
    if (!tripId && destination && routeData) {
      const routeToShare = { ...routeData };
      delete routeToShare.path; // Don't send the massive array
      publishTripData(newTripId, destination, routeToShare);
    }
    
    const url = new URL(window.location.href);
    url.searchParams.set('trip', newTripId);
    window.history.pushState({}, '', url);
    navigator.clipboard.writeText(url.toString());
    alert(`Trip joined & link copied!\n\nOpen an incognito window with this URL.`);
  };

  const allUsers = [{ id: 'me', lat: myLocation.lat, lng: myLocation.lng, isMe: true }, ...otherUsers];

  const currentStep = routeData?.steps[currentStepIndex];
  const nextStep = routeData?.steps[currentStepIndex + 1];

  return (
    <div className="app-container" style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      
      {/* Dynamic Top Bar: Search or Navigation Header */}
      {isNavigating && currentStep ? (
        <NavigationHeader currentStep={currentStep} nextStep={nextStep} />
      ) : (
        <TopSearchBar onSearch={handleSearch} />
      )}

      <MapComponent 
        users={allUsers}
        route={routeData ? routeData.path : null}
        isNavigating={isNavigating}
        mapBearing={mapBearing}
      />

      {isNavigating && (
        <FloatingActions 
          onSearch={handleSearch} 
          onPTTStart={handlePTTStart}
          onPTTEnd={handlePTTEnd}
          onToggleChat={() => setChatMode(prev => prev === 'hidden' ? 'mini' : 'hidden')}
        />
      )}

      {toastNotification && (
        <NotificationToast 
          message={toastNotification.message}
          senderName={toastNotification.senderName}
          onClose={() => setToastNotification(null)}
          onClick={() => {
            setChatMode('full');
            setToastNotification(null);
          }}
        />
      )}

      {chatMode !== 'hidden' && isNavigating && (
        <ChatPopup 
          messages={chatMessages}
          currentUserId={userId}
          users={otherUsers}
          mode={chatMode}
          onModeChange={setChatMode}
          onClose={() => setChatMode('hidden')}
          onSendMessage={handleSendMessage}
        />
      )}

      <BottomSheet 
        tripId={tripId}
        destination={destination}
        routeData={routeData}
        onShare={handleShareTrip} 
        hasRoute={hasRoute}
        isNavigating={isNavigating}
        onStartNavigation={handleStartNavigation}
        otherUsers={otherUsers}
        arrivalTime={arrivalTime}
        routeProgress={routeProgress}
      />
    </div>
  );
}

export default App;
