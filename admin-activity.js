import { db, auth } from "./firebase.js";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const ADMIN_UID = "PkKyPeWoSGX6yw65aQQWa3Ln00F2";

export async function logAdminActivity({
  category = "system",
  action = "updated",
  description = "",
  relatedId = "",
  amount = null
} = {}) {
  try {
    const user = auth.currentUser;
    if (!user || !description) return null;

    const payload = {
      category: String(category).slice(0, 40),
      action: String(action).slice(0, 60),
      description: String(description).slice(0, 500),
      relatedId: String(relatedId || "").slice(0, 120),
      createdBy: user.uid,
      createdAt: serverTimestamp()
    };

    if (amount !== null && Number.isFinite(Number(amount))) {
      payload.amount = Number(amount);
    }

    return await addDoc(collection(db, "activityLogs"), payload);
  } catch (error) {
    // Activity logging must never interrupt the primary order/admin operation.
    console.warn("Activity log could not be saved:", error);
    return null;
  }
}

export async function getRecentAdminActivities(maxItems = 20) {
  const safeLimit = Math.min(50, Math.max(1, Number(maxItems) || 20));
  const snapshot = await getDocs(
    query(
      collection(db, "activityLogs"),
      orderBy("createdAt", "desc"),
      limit(safeLimit)
    )
  );

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

export function formatActivityDate(value) {
  let date = null;
  if (value && typeof value.toDate === "function") date = value.toDate();
  else if (value && typeof value.seconds === "number") date = new Date(value.seconds * 1000);
  else if (value) date = new Date(value);

  if (!date || Number.isNaN(date.getTime())) return "সময় পাওয়া যায়নি";
  return date.toLocaleString("bn-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
