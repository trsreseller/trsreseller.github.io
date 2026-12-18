import { auth, db } from "./firebase.js";
import {
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

/**
 * Creates a private notification for one reseller.
 * Notification failures are logged but never interrupt the main order/wallet action.
 */
export async function sendResellerNotification({
  uid,
  title,
  message,
  type = "general",
  relatedId = "",
  amount = 0
}) {
  if (!uid || !String(title || "").trim() || !String(message || "").trim()) {
    return false;
  }

  try {
    await addDoc(collection(db, "notifications"), {
      title: String(title).slice(0, 120),
      message: String(message).slice(0, 1500),
      audience: "selected",
      recipientUids: [String(uid)],
      type: String(type).slice(0, 40),
      relatedId: String(relatedId || "").slice(0, 150),
      amount: Number.isFinite(Number(amount)) ? Number(amount) : 0,
      createdAt: serverTimestamp(),
      createdBy: auth.currentUser?.uid || ""
    });
    return true;
  } catch (error) {
    console.error("Reseller notification could not be created:", error);
    return false;
  }
}
