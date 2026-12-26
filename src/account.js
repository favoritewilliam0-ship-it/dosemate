import { useCallback, useEffect, useState } from "react";
import {
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "firebase/auth";
import { auth, ensureSignedIn } from "./firebase";

// An account keeps the medicines safe and lets the user open them on another phone.
// Everyone starts as a guest (an anonymous Firebase user). Creating an account LINKS an
// email and password to that same user, so nothing that was already saved is lost.

// What the Settings screen needs to know about the person using the app
function describe(user) {
  return { guest: !user || user.isAnonymous, email: user?.email ?? "" };
}

// Who is using the app now: null until known, then { guest, email }.
// refresh() re-reads it after linking, because linking does not fire a sign-in event.
export function useAccount() {
  const [account, setAccount] = useState(null);
  useEffect(() => onAuthStateChanged(auth, (user) => setAccount(describe(user))), []);
  const refresh = useCallback(() => setAccount(describe(auth.currentUser)), []);
  return { account, refresh };
}

export async function createAccount(email, password) {
  const user = auth.currentUser ?? (await ensureSignedIn());
  if (!user.isAnonymous) throw Object.assign(new Error("Already has an account"), { code: "auth/credential-already-in-use" });
  await linkWithCredential(user, EmailAuthProvider.credential(email.trim(), password));
}

export function signInAccount(email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function signOutAccount() {
  return signOut(auth);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}
