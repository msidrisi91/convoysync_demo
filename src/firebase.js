import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// User-provided Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCnLhP82_HB-v3qADXUy83XYmxlA4B7y7o",
  authDomain: "legalease-2bda1.firebaseapp.com",
  databaseURL: "https://legalease-2bda1-default-rtdb.firebaseio.com", // Assumed default RTDB URL format
  projectId: "legalease-2bda1",
  storageBucket: "legalease-2bda1.firebasestorage.app",
  messagingSenderId: "881214387404",
  appId: "1:881214387404:web:73a0653981c9d565d8be69",
  measurementId: "G-CKYGV6BWF9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database
export const database = getDatabase(app);
