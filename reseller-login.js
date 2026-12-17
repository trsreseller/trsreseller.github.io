import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

console.log("TRS Reseller Login Connected");

function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
}

function clearResellerFlags() {
    try {
        localStorage.removeItem("rememberMe");
        localStorage.removeItem("resellerLoggedIn");
    } catch (_) {}
}

function showLoginError(message, title = "Login Failed") {
    if (window.TRSPopup?.error) {
        window.TRSPopup.error(message, title);
    } else {
        alert(message);
    }
}

async function getApprovedProfile(user) {
    const profileSnapshot = await getDoc(doc(db, "resellers", user.uid));
    if (!profileSnapshot.exists()) return null;
    const profile = profileSnapshot.data() || {};
    return String(profile.status || "").trim().toLowerCase() === "approved"
        ? profile
        : null;
}

// A remembered Firebase session is only restored after a fresh profile/status check.
if (safeStorageGet("rememberMe") === "true") {
    onAuthStateChanged(auth, async user => {
        if (!user) return;
        try {
            const profile = await getApprovedProfile(user);
            if (!profile) {
                clearResellerFlags();
                await signOut(auth);
                return;
            }
            try { localStorage.setItem("resellerLoggedIn", "true"); } catch (_) {}
            window.location.replace("/resellers/");
        } catch (error) {
            console.error("Remembered reseller session verification failed:", error);
            clearResellerFlags();
            await signOut(auth).catch(() => {});
            showLoginError("আপনার account যাচাই করা যাচ্ছে না। Internet connection পরীক্ষা করে আবার Login করুন।", "Account Verification Failed");
        }
    });
}

const loginButton = document.getElementById("resellerLoginSubmitBtn");
if (loginButton) {
    loginButton.addEventListener("click", async () => {
        const loginInput = document.getElementById("loginInput")?.value.trim() || "";
        const password = document.getElementById("password")?.value || "";
        const rememberMe = Boolean(document.getElementById("rememberMe")?.checked);

        if (!loginInput || !password) {
            if (window.TRSPopup?.warning) {
                window.TRSPopup.warning("Please enter Email/Phone and Password.", "Login Required");
            } else {
                alert("Please enter Email/Phone and Password.");
            }
            return;
        }

        loginButton.disabled = true;
        const originalText = loginButton.innerHTML;
        loginButton.textContent = "Checking...";

        try {
            let email = loginInput;
            if (!loginInput.includes("@")) {
                const phoneQuery = query(collection(db, "resellers"), where("phone", "==", loginInput));
                const phoneSnapshot = await getDocs(phoneQuery);
                if (phoneSnapshot.empty) {
                    showLoginError("No reseller found with this phone number.", "Reseller Not Found");
                    return;
                }
                email = String(phoneSnapshot.docs[0].data()?.email || "").trim();
                if (!email) throw new Error("এই phone number-এর reseller profile-এ email পাওয়া যায়নি।");
            }

            const credential = await signInWithEmailAndPassword(auth, email, password);
            const profile = await getApprovedProfile(credential.user);

            if (!profile) {
                clearResellerFlags();
                await signOut(auth);
                const profileSnapshot = await getDoc(doc(db, "resellers", credential.user.uid)).catch(() => null);
                const status = String(profileSnapshot?.data()?.status || "").trim().toLowerCase();
                if (status === "pending") {
                    showLoginError("Your account is still under review.", "Account Under Review");
                } else if (status === "rejected") {
                    showLoginError("Your reseller account has been rejected.", "Account Rejected");
                } else if (status === "banned" || status === "blocked" || status === "suspended") {
                    showLoginError("আপনার reseller account বন্ধ করা হয়েছে। Support-এর সঙ্গে যোগাযোগ করুন।", "Account Restricted");
                } else {
                    showLoginError("Approved reseller profile পাওয়া যায়নি। Support-এর সঙ্গে যোগাযোগ করুন।", "Profile Not Approved");
                }
                return;
            }

            try {
                if (rememberMe) localStorage.setItem("rememberMe", "true");
                else localStorage.removeItem("rememberMe");
                localStorage.setItem("resellerLoggedIn", "true");
            } catch (storageError) {
                console.warn("Login preference could not be saved:", storageError);
            }

            if (window.TRSPopup?.success) {
                window.TRSPopup.success("Welcome back! You have successfully logged in to your reseller account.", "Login Successful");
            }
            window.location.replace("/resellers/");
        } catch (error) {
            console.error("Reseller login error:", error);
            const code = String(error?.code || "");
            if (code.includes("permission-denied") || code.includes("unavailable") || code.includes("network")) {
                showLoginError("Login যাচাই করা যাচ্ছে না। Internet connection বা Firebase permission পরীক্ষা করে আবার চেষ্টা করুন।", "Connection Error");
            } else if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
                showLoginError("The Email/Phone Number or Password you entered is incorrect.", "Login Failed");
            } else {
                showLoginError(error?.message || "Login করা যায়নি। আবার চেষ্টা করুন।", "Login Failed");
            }
        } finally {
            loginButton.disabled = false;
            loginButton.innerHTML = originalText;
        }
    });
}
