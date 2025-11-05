import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC4vHQ9F7_PYDacpoP9pw_R1Wwzw8CgTXc",
  authDomain: "webapp-85515.firebaseapp.com",
  projectId: "webapp-85515",
  storageBucket: "webapp-85515.firebasestorage.app",
  messagingSenderId: "53590719465",
  appId: "1:53590719465:web:01a2eff99cfe2c291c6978",
  measurementId: "G-DZJH6X5NHK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
