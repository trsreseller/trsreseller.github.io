import { auth } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

export const ADMIN_UID = "PkKyPeWoSGX6yw65aQQWa3Ln00F2";
export const ADMIN_EMAIL = "trsshopping49@gmail.com";

export function isAuthorizedAdminUser(user) {
  return Boolean(
    user &&
    user.uid === ADMIN_UID &&
    String(user.email || "").trim().toLowerCase() === ADMIN_EMAIL
  );
}

let accessPromise = null;

export function requireAdminAccess() {
  if (accessPromise) return accessPromise;

  accessPromise = new Promise(resolve => {
    let firstState = true;

    onAuthStateChanged(
      auth,
      async user => {
        if (firstState) {
          firstState = false;

          if (isAuthorizedAdminUser(user)) {
            resolve(true);
            return;
          }

          try { await signOut(auth); } catch (error) {
            console.warn("Admin session cleanup:", error);
          }

          if (location.pathname.endsWith("admin-login.html")) {
            resolve(false);
            return;
          }

          location.replace("admin-login.html");
          resolve(false);
          return;
        }

        if (!isAuthorizedAdminUser(user)) {
          try { await signOut(auth); } catch (error) {
            console.warn("Admin session cleanup:", error);
          }
          location.replace("admin-login.html");
        }
      },
      error => {
        console.error("Admin authentication check failed:", error);
        location.replace("admin-login.html");
        resolve(false);
      }
    );
  });

  return accessPromise;
}

// Use one real Firebase sign-out flow on every admin page.
// Capture phase prevents older localStorage-only logout handlers from running.
document.addEventListener("click", async event => {
  const button = event.target.closest("#logoutBtn, #sidebarLogout");
  if (!button) return;

  event.preventDefault();
  event.stopImmediatePropagation();

  if (!confirm("Are you sure you want to logout?")) return;

  button.disabled = true;

  try {
    await signOut(auth);
  } catch (error) {
    console.error("Admin logout failed:", error);
    alert("Logout করা যায়নি। আবার চেষ্টা করুন।");
    button.disabled = false;
    return;
  }

  location.replace("admin-login.html");
}, true);
