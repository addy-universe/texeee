import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBxrZBSi32pmn2rmiosWMd6WLmJ19GIdIY",
  authDomain: "teleexpro-78dc4.firebaseapp.com",
  projectId: "teleexpro-78dc4",
  storageBucket: "teleexpro-78dc4.firebasestorage.app",
  messagingSenderId: "1016908393830",
  appId: "1:1016908393830:web:0b31a155da5abaafed2ca7",
  measurementId: "G-M0YMBE8027"
};

// Initialize Firebase (Main App)
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Initialize Secondary App (For Admin actions like creating users)
// This prevents the admin from being logged out when creating a new user account
const secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
const secondaryAuth = getAuth(secondaryApp);

export const createFirebaseUser = async (email: string, password: string) => {
  return createUserWithEmailAndPassword(secondaryAuth, email, password);
};

// Initialize Analytics conditionally to avoid "Component not registered" errors
// This safely handles environments where analytics might be blocked or fail to load synchronously
let analytics: any = null;

// We use isSupported() to check if the environment supports Analytics before initializing
// This prevents the app from crashing on load if there's an issue with the Analytics module
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
}).catch((err) => {
  console.warn("Firebase Analytics is not supported in this environment:", err);
});

export { analytics };
export default app;