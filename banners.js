import { db } from "./firebase.js";
import { logAdminActivity } from "./admin-activity.js";
import { requireAdminAccess } from "./admin-guard.js";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

if (!(await requireAdminAccess())) {
  throw new Error("Admin access required.");
}

const bannerImage = document.getElementById("bannerImage");
const bannerTitle = document.getElementById("bannerTitle");
const saveBanner = document.getElementById("saveBanner");
const bannerList = document.getElementById("bannerList");

const CLOUDINARY_UPLOAD_URL =
  "https://api.cloudinary.com/v1_1/tzdzydg7/image/upload";
const CLOUDINARY_UPLOAD_PRESET = "trs_reseller";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function safeImageURL(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

async function loadBanners() {
  if (!bannerList) return;

  bannerList.innerHTML = '<div class="card">Loading banners...</div>';

  try {
    const snapshot = await getDocs(collection(db, "banners"));
    if (snapshot.empty) {
      bannerList.innerHTML = '<div class="card">No banners found.</div>';
      return;
    }

    const html = [];
    snapshot.forEach(bannerDoc => {
      const banner = bannerDoc.data() || {};
      const id = escapeHTML(bannerDoc.id);
      const image = safeImageURL(banner.image);
      const active = banner.status !== false;

      html.push(`
        <article class="card banner-admin-card">
          ${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(banner.title || "Banner")}" loading="lazy" style="width:100%;height:180px;object-fit:cover;border-radius:10px;margin-bottom:10px;">` : '<div class="banner-image-placeholder">Image unavailable</div>'}
          <h3>${escapeHTML(banner.title || "No Title")}</h3>
          <p>Status: ${active ? "Active" : "Inactive"}</p>
          <div class="banner-admin-actions">
            <button type="button" class="statusBtn" data-id="${id}" data-status="${active}">
              ${active ? "Deactivate" : "Activate"}
            </button>
            <button type="button" class="deleteBanner" data-id="${id}">Delete</button>
          </div>
        </article>
      `);
    });

    bannerList.innerHTML = html.join("");
  } catch (error) {
    console.error("Banner list load failed:", error);
    bannerList.innerHTML = '<div class="card">Banner load করা যায়নি। Refresh করে আবার চেষ্টা করুন।</div>';
  }
}

if (saveBanner) {
  saveBanner.addEventListener("click", async () => {
    const file = bannerImage?.files?.[0];
    const title = bannerTitle?.value?.trim() || "";

    if (!file) {
      alert("Please select a banner image.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("শুধু Image File Upload করা যাবে।");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Image size 10 MB-এর কম হতে হবে।");
      return;
    }

    saveBanner.disabled = true;
    const originalText = saveBanner.textContent;
    saveBanner.textContent = "Uploading...";

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

      const response = await fetch(CLOUDINARY_UPLOAD_URL, {
        method: "POST",
        body: formData
      });
      const data = await response.json();

      if (!response.ok || !data.secure_url) {
        throw new Error(data?.error?.message || "Image upload failed.");
      }

      const bannerRef = await addDoc(collection(db, "banners"), {
        title,
        image: data.secure_url,
        status: true,
        createdAt: new Date()
      });

      await logAdminActivity({
        category: "banner",
        action: "created",
        description: "New banner added: " + (title || "Banner"),
        relatedId: bannerRef.id
      });

      bannerImage.value = "";
      if (bannerTitle) bannerTitle.value = "";
      alert("Banner uploaded successfully.");
      await loadBanners();
    } catch (error) {
      console.error("Banner upload failed:", error);
      alert("Banner Upload করা যায়নি। " + (error.message || "আবার চেষ্টা করুন।"));
    } finally {
      saveBanner.disabled = false;
      saveBanner.textContent = originalText || "Upload Banner";
    }
  });
}

if (bannerList) {
  bannerList.addEventListener("click", async event => {
    const button = event.target.closest("button[data-id]");
    if (!button) return;

    const id = button.dataset.id;
    const isDelete = button.classList.contains("deleteBanner");
    const isStatus = button.classList.contains("statusBtn");
    if (!isDelete && !isStatus) return;

    if (isDelete && !confirm("Do you want to delete this banner?")) return;

    button.disabled = true;

    try {
      if (isDelete) {
        await deleteDoc(doc(db, "banners", id));
        await logAdminActivity({
          category: "banner",
          action: "deleted",
          description: "Banner deleted. Banner ID: " + id,
          relatedId: id
        });
      } else {
        const currentStatus = button.dataset.status === "true";
        await updateDoc(doc(db, "banners", id), {
          status: !currentStatus
        });
        await logAdminActivity({
          category: "banner",
          action: "status_changed",
          description: "Banner " + (currentStatus ? "disabled" : "enabled") + ". Banner ID: " + id,
          relatedId: id
        });
      }
      await loadBanners();
    } catch (error) {
      console.error("Banner action failed:", error);
      alert("Banner update করা যায়নি। " + (error.message || ""));
      button.disabled = false;
    }
  });
}

await loadBanners();
