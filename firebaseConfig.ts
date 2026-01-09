
// @ts-ignore
import { initializeApp } from "firebase/app";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions"; // IMPORT FUNCTIONS

// Your web app's Firebase configuration
// ADDED EXPORT HERE so we can reuse it in AuthContext
export const firebaseConfig = {
  apiKey: "AIzaSyDCkVidCaH2Aa7H9irUZThIXpYEUsYNyxM",
  authDomain: "gen-lang-client-0540597046.firebaseapp.com",
  projectId: "gen-lang-client-0540597046",
  storageBucket: "gen-lang-client-0540597046.firebasestorage.app",
  messagingSenderId: "711392625012",
  appId: "1:711392625012:web:e7ace6405ba28d50802c21",
  measurementId: "G-Q75HE4B0T0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Functions
export const functions = getFunctions(app); // EXPORT FUNCTIONS

// Initialize Cloud Firestore with offline persistence enabled
let dbInstance;
try {
  dbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch (error) {
  console.warn("Firestore persistence could not be enabled, falling back to default:", error);
  dbInstance = getFirestore(app);
}

export const db = dbInstance;
