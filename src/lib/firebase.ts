import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./firebase-config";

// On the deployed site, sign in through this domain (see next.config.mjs rewrites).
// On localhost, use Firebase's own sign-in domain.
const isLocal = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
const authDomain = typeof window !== "undefined" && !isLocal ? window.location.host : firebaseConfig.authDomain;

const app = getApps().length ? getApp() : initializeApp({ ...firebaseConfig, authDomain });

export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
