import { database } from '../firebase';
import { ref, set, onValue, onDisconnect, remove, push } from 'firebase/database';

/**
 * Joins a trip session and begins listening to all users in that trip.
 * @param {string} tripId The unique ID of the trip being joined.
 * @param {string} myUserId The unique ID of the current user.
 * @param {function} onUsersUpdated Callback fired when users array changes.
 * @returns {function} Unsubscribe function to stop listening.
 */
export const subscribeToTripUsers = (tripId, myUserId, onUsersUpdated) => {
  const tripRef = ref(database, `trips/${tripId}/users`);
  
  const unsubscribe = onValue(tripRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const userList = [];
      Object.keys(data).forEach(id => {
        if (id !== myUserId) {
          userList.push({ id, ...data[id] });
        }
      });
      onUsersUpdated(userList);
    } else {
      onUsersUpdated([]);
    }
  });

  return unsubscribe;
};

/**
 * Subscribes to the shared trip metadata (destination, route).
 */
export const subscribeToTripData = (tripId, onTripDataUpdated) => {
  const tripDataRef = ref(database, `trips/${tripId}/data`);
  
  const unsubscribe = onValue(tripDataRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      onTripDataUpdated(data);
    }
  });

  return unsubscribe;
};

/**
 * Publishes trip metadata so new users can see the route.
 */
export const publishTripData = (tripId, destination, routeData) => {
  const tripDataRef = ref(database, `trips/${tripId}/data`);
  set(tripDataRef, {
    destination,
    routeData
  });
};

/**
 * Publishes the local user's current location to the Firebase RTDB.
 * Sets up an onDisconnect handler to remove the user when they close the app.
 */
export const publishLocation = (tripId, userId, lat, lng) => {
  const userRef = ref(database, `trips/${tripId}/users/${userId}`);
  
  // Set the value
  set(userRef, {
    lat,
    lng,
    updatedAt: Date.now()
  });

  // Ensure it gets cleaned up if they close the browser
  onDisconnect(userRef).remove();
};

/**
 * Explicitly leaves a trip and stops publishing.
 */
export const leaveTrip = (tripId, userId) => {
  const userRef = ref(database, `trips/${tripId}/users/${userId}`);
  remove(userRef);
};

/**
 * Subscribes to the chat messages for a specific trip.
 */
export const subscribeToTripChat = (tripId, onMessagesUpdated) => {
  const chatRef = ref(database, `trips/${tripId}/chat`);
  
  const unsubscribe = onValue(chatRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const messages = Object.keys(data).map(key => ({ id: key, ...data[key] }));
      // Sort by timestamp
      messages.sort((a, b) => a.timestamp - b.timestamp);
      onMessagesUpdated(messages);
    } else {
      onMessagesUpdated([]);
    }
  });

  return unsubscribe;
};

/**
 * Sends a chat message (text or base64 voice note) to the trip.
 */
export const sendChatMessage = (tripId, userId, payload) => {
  const chatRef = ref(database, `trips/${tripId}/chat`);
  const newMessageRef = push(chatRef);
  
  set(newMessageRef, {
    userId,
    ...payload,
    timestamp: Date.now()
  });
};
