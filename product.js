// =====================================================
// TRS RESELLER — PRODUCT DETAILS
// FAST + SIDEBAR + CACHE
// =====================================================


// =====================================================
// LOGIN CHECK — PRODUCT PAGE
// =====================================================

let isLoggedIn = false;
try {
    isLoggedIn = localStorage.getItem("resellerLoggedIn") === "true";
} catch {
    isLoggedIn = false;
}

if (!isLoggedIn) {

    document.body.innerHTML = `
        <div class="login-required-page">

            <div class="login-required-box">

                <div class="login-required-icon">
                    <i class="fas fa-lock"></i>
                </div>

                <h2>Login Required</h2>

                <p>
                    Please login as a reseller to view product
                    details and place orders.
                </p>

                <a
                    href="/reseller-login/"
                    class="login-required-btn"
                >
                    <i class="fas fa-right-to-bracket"></i>
                    Login Now
                </a>

                <a
                    href="/"
                    class="login-required-back"
                >
                    Back to Home
                </a>

            </div>

        </div>
    `;

    throw new Error("Login Required");
}


// ===============================
// FIREBASE
// ===============================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Firebase Auth and the live reseller profile are authoritative.
// The localStorage flag above is only a quick UI hint, never authorization.
onAuthStateChanged(auth, async user => {
    if (!user) {
        try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
        window.location.replace("/reseller-login/");
        return;
    }

    try {
        const profileSnapshot = await getDoc(doc(db, "resellers", user.uid));
        const status = profileSnapshot.exists()
            ? String(profileSnapshot.data()?.status || "").trim().toLowerCase()
            : "";

        if (status !== "approved") {
            try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
            await signOut(auth);
            window.location.replace("/reseller-login/?reason=account-status");
            return;
        }

        try { localStorage.setItem("resellerLoggedIn", "true"); } catch (_) {}
    } catch (error) {
        console.error("Product page account verification failed:", error);
        try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
        await signOut(auth).catch(() => {});
        window.location.replace("/reseller-login/?reason=verification");
    }
});


// ===============================
// GET PRODUCT ID
// ===============================

const params =
    new URLSearchParams(window.location.search);

const productId =
    params.get("id");

if (!productId) {

    alert("Product Not Found");

    window.location.href = "/";

    throw new Error("Product ID Missing");
}


// =====================================================
// CACHE KEYS
// =====================================================

const PRODUCT_CACHE_KEY =
    `trs_product_fast_${productId}`;

const WEBSITE_LOGO_CACHE_KEY =
    "trs_website_logo_fast_v1";


// =====================================================
// GLOBAL VARIABLES
// =====================================================

let currentProduct = {};

let unitPrice = 0;

let selectedVariantExtraPrice = 0;

let productImages = [];

let currentImageIndex = 0;


// =====================================================
// DOM ELEMENTS
// =====================================================

const mainImage =
    document.getElementById("mainImage");

const thumbnails =
    document.getElementById("thumbnailContainer");

const productName =
    document.getElementById("productName");

const productPrice =
    document.getElementById("productPrice");

const productDescription =
    document.getElementById("productDescription");

const copyProductDescriptionBtn =
    document.getElementById("copyProductDescriptionBtn");

let currentProductDescription = "";

if (copyProductDescriptionBtn) {
    copyProductDescriptionBtn.addEventListener("click", async () => {
        const description = currentProductDescription.trim();

        if (!description || description === "No Description") {
            return;
        }

        const buttonLabel = copyProductDescriptionBtn.querySelector("span");
        const originalLabel = buttonLabel ? buttonLabel.textContent : "Copy";

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(description);
            } else {
                const temporaryField = document.createElement("textarea");
                temporaryField.value = description;
                temporaryField.setAttribute("readonly", "");
                temporaryField.style.position = "fixed";
                temporaryField.style.opacity = "0";
                temporaryField.style.pointerEvents = "none";
                document.body.appendChild(temporaryField);
                temporaryField.select();
                temporaryField.setSelectionRange(0, temporaryField.value.length);
                const copied = document.execCommand("copy");
                temporaryField.remove();
                if (!copied) throw new Error("Copy command was not successful");
            }

            copyProductDescriptionBtn.classList.add("copied");
            if (buttonLabel) buttonLabel.textContent = "Copied!";
            copyProductDescriptionBtn.setAttribute("aria-label", "Description copied");

            window.setTimeout(() => {
                copyProductDescriptionBtn.classList.remove("copied");
                if (buttonLabel) buttonLabel.textContent = originalLabel;
                copyProductDescriptionBtn.setAttribute("aria-label", "Copy product description");
            }, 1800);
        } catch (error) {
            console.error("Product description copy failed:", error);
            if (buttonLabel) buttonLabel.textContent = "Try Again";
            window.setTimeout(() => {
                if (buttonLabel) buttonLabel.textContent = originalLabel;
            }, 1800);
        }
    });
}

const variantContainer =
    document.getElementById("variantContainer");

const sellingPriceInput =
    document.getElementById("sellingPrice");

const profitText =
    document.getElementById("profitText");

const qtyInput =
    document.getElementById("qty");

const plusBtn =
    document.getElementById("plusBtn");

const minusBtn =
    document.getElementById("minusBtn");

const addCartBtn =
    document.getElementById("addCartBtn");

const orderBtn =
    document.getElementById("orderBtn");

const imagePrev =
    document.getElementById("imagePrev");

const imageNext =
    document.getElementById("imageNext");


// Graceful image fallback for deleted or inaccessible image URLs
if (mainImage) {
    mainImage.addEventListener("error", () => {
        mainImage.removeAttribute("src");
        mainImage.alt = "Product image unavailable";
    });
}

// =====================================================
// PRODUCT IMAGE DOWNLOAD
// =====================================================

const productImageDownloadBtn =
    document.getElementById(
        "productImageDownloadBtn"
    );


// =====================================================
// DOWNLOAD CURRENT PRODUCT IMAGE
// =====================================================

async function downloadCurrentProductImage() {

    if (
        !productImages.length ||
        !productImages[currentImageIndex]
    ) {

        return;

    }


    const imageUrl =
        productImages[currentImageIndex];


    try {

        const response =
            await fetch(
                imageUrl,
                {
                    mode: "cors"
                }
            );


        if (!response.ok) {

            throw new Error(
                "Image download failed"
            );

        }


        const blob =
            await response.blob();


        const blobUrl =
            URL.createObjectURL(
                blob
            );


        const downloadLink =
            document.createElement("a");


        downloadLink.href =
            blobUrl;


        downloadLink.download =
            `TRS-Reseller-Product-${currentImageIndex + 1}.jpg`;


        document.body.appendChild(
            downloadLink
        );


        downloadLink.click();


        downloadLink.remove();


        setTimeout(
            () => {

                URL.revokeObjectURL(
                    blobUrl
                );

            },
            1000
        );


    } catch (error) {

        console.warn(
            "Image direct download unavailable. Opening image instead:",
            error
        );


        // Fallback
        const downloadLink =
            document.createElement("a");


        downloadLink.href =
            imageUrl;


        downloadLink.download =
            `TRS-Reseller-Product-${currentImageIndex + 1}`;


        downloadLink.target =
            "_blank";


        downloadLink.rel =
            "noopener";


        document.body.appendChild(
            downloadLink
        );


        downloadLink.click();


        downloadLink.remove();

    }

}


// =====================================================
// DOWNLOAD BUTTON EVENT
// =====================================================

if (productImageDownloadBtn) {

    productImageDownloadBtn.addEventListener(
        "click",
        downloadCurrentProductImage
    );

}


// =====================================================
// PRODUCT VIDEO DOWNLOAD
// =====================================================

const openProductVideoBtn =
    document.getElementById("openProductVideoBtn");

const productVideoModal =
    document.getElementById("productVideoModal");

const productVideoModalOverlay =
    document.getElementById("productVideoModalOverlay");

const closeProductVideoModal =
    document.getElementById("closeProductVideoModal");

const productVideoModalContent =
    document.getElementById("productVideoModalContent");


// =====================================================
// GET PRODUCT VIDEO LINKS
// =====================================================

function getProductVideoLinks(product) {

    if (!product) {

        return [];

    }


    if (!Array.isArray(product.videoLinks)) {

        return [];

    }


    return product.videoLinks
        .map(link => String(link || "").trim())
        .filter(link => {

            if (!link) {

                return false;

            }


            try {

                const url =
                    new URL(link);

                return (
                    url.protocol === "http:" ||
                    url.protocol === "https:"
                );

            } catch {

                return false;

            }

        });

}


// =====================================================
// RENDER PRODUCT VIDEOS
// =====================================================

function renderProductVideos(product) {

    if (!productVideoModalContent) {

        return;

    }


    const videoLinks =
        getProductVideoLinks(product);


    productVideoModalContent.innerHTML =
        "";


    // =================================================
    // NO VIDEO
    // =================================================

    if (videoLinks.length === 0) {

        const emptyMessage =
            document.createElement("div");


        emptyMessage.className =
            "product-video-empty";


        emptyMessage.innerHTML = `

            <div class="product-video-empty-icon">
                <i class="fas fa-video-slash"></i>
            </div>

            <p>
                এই প্রোডাক্ট এর ভিডিও কনটেন্ট এখনো আপলোড করা হয়নি
            </p>

        `;


        productVideoModalContent.appendChild(
            emptyMessage
        );


        return;

    }


    // =================================================
    // VIDEO LIST
    // =================================================

    videoLinks.forEach(
        (link, index) => {

            const videoItem =
                document.createElement("div");


            videoItem.className =
                "product-video-item";


            const videoInfo =
                document.createElement("div");


            videoInfo.className =
                "product-video-item-info";


            const videoIcon =
                document.createElement("div");


            videoIcon.className =
                "product-video-item-icon";


            videoIcon.innerHTML =
                `<i class="fas fa-video"></i>`;


            const videoTitle =
                document.createElement("div");


            videoTitle.className =
                "product-video-item-title";


            videoTitle.innerText =
                `Product Video ${index + 1}`;


            videoInfo.appendChild(
                videoIcon
            );


            videoInfo.appendChild(
                videoTitle
            );


            const downloadButton =
                document.createElement("button");


            downloadButton.type =
                "button";


            downloadButton.className =
                "product-video-download-item-btn";


            downloadButton.innerHTML = `

                <i class="fas fa-download"></i>

                <span>
                    Download
                </span>

            `;


            downloadButton.addEventListener(
                "click",
                () => {

                    window.open(
                        link,
                        "_blank",
                        "noopener,noreferrer"
                    );

                }
            );


            videoItem.appendChild(
                videoInfo
            );


            videoItem.appendChild(
                downloadButton
            );


            productVideoModalContent.appendChild(
                videoItem
            );

        }
    );

}


// =====================================================
// OPEN PRODUCT VIDEO POPUP
// =====================================================

function openProductVideoModal() {

    if (!productVideoModal) {

        return;

    }


    renderProductVideos(
        currentProduct
    );


    productVideoModal.classList.add(
        "show"
    );


    productVideoModal.setAttribute(
        "aria-hidden",
        "false"
    );


    document.body.style.overflow =
        "hidden";

}


// =====================================================
// CLOSE PRODUCT VIDEO POPUP
// =====================================================

function closeProductVideoPopup() {

    if (!productVideoModal) {

        return;

    }


    productVideoModal.classList.remove(
        "show"
    );


    productVideoModal.setAttribute(
        "aria-hidden",
        "true"
    );


    document.body.style.overflow =
        "";

}


// =====================================================
// PRODUCT VIDEO BUTTON
// =====================================================

if (openProductVideoBtn) {

    openProductVideoBtn.addEventListener(
        "click",
        openProductVideoModal
    );

}


// =====================================================
// CLOSE BUTTON
// =====================================================

if (closeProductVideoModal) {

    closeProductVideoModal.addEventListener(
        "click",
        closeProductVideoPopup
    );

}


// =====================================================
// OVERLAY CLOSE
// =====================================================

if (productVideoModalOverlay) {

    productVideoModalOverlay.addEventListener(
        "click",
        closeProductVideoPopup
    );

}


// =====================================================
// ESC KEY CLOSE
// =====================================================

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Escape" &&
            productVideoModal &&
            productVideoModal.classList.contains("show")
        ) {

            closeProductVideoPopup();

        }

    }
);

// =====================================================
// RATING + SUGGESTED PRICE ELEMENTS
// =====================================================

const productRating =
    document.getElementById("productRating");

const ratingValue =
    document.getElementById("ratingValue");

const suggestedPriceSection =
    document.getElementById("suggestedPriceSection");

const suggestedPrice =
    document.getElementById("suggestedPrice");


// =====================================================
// GLOBAL SIDEBAR
// =====================================================

function setupSidebar() {

    const menuButton =
        document.getElementById(
            "headerMenuBtn"
        );

    const sidebar =
        document.getElementById(
            "sidebar"
        );

    const overlay =
        document.getElementById(
            "sidebarOverlay"
        );

    const closeButton =
        document.getElementById(
            "sidebarClose"
        );

    const sidebarContent =
        document.getElementById(
            "sidebarContent"
        );


    if (
        !menuButton ||
        !sidebar ||
        !overlay
    ) {

        console.warn(
            "⚠️ Product Sidebar elements not found"
        );

        return;

    }


    // =================================================
    // SIDEBAR MENU
    // =================================================

    if (sidebarContent) {

        sidebarContent.innerHTML = `

            <a
                href="/"
                class="sidebar-menu-item">

                <i class="fas fa-house"></i>

                <span>
                    Home
                </span>

            </a>


            <a
                href="/category/"
                class="sidebar-menu-item">

                <i class="fas fa-layer-group"></i>

                <span>
                    Categories
                </span>

            </a>


            <a
                href="/cart/"
                class="sidebar-menu-item">

                <i class="fas fa-cart-shopping"></i>

                <span>
                    Cart
                </span>

            </a>


            <a
                href="/resellers/"
                id="productSidebarAccount"
                class="sidebar-menu-item">

                <i class="fas fa-user"></i>

                <span>
                    My Account
                </span>

            </a>


            <a
                href="/wishlist/"
                class="sidebar-menu-item">

                <i class="fas fa-heart"></i>

                <span>
                    Wishlist
                </span>

            </a>


            <a
                href="/my-orders/"
                class="sidebar-menu-item">

                <i class="fas fa-box"></i>

                <span>
                    My Orders
                </span>

            </a>

        `;

    }


    // =================================================
    // OPEN SIDEBAR
    // =================================================

    function openSidebar() {

        sidebar.classList.add(
            "show"
        );

        sidebar.classList.add(
            "active"
        );


        overlay.classList.add(
            "show"
        );

        overlay.classList.add(
            "active"
        );


        document.body.classList.add(
            "sidebar-open"
        );


        document.body.style.overflow =
            "hidden";

    }


    // =================================================
    // CLOSE SIDEBAR
    // =================================================

    function closeSidebar() {

        sidebar.classList.remove(
            "show"
        );

        sidebar.classList.remove(
            "active"
        );


        overlay.classList.remove(
            "show"
        );

        overlay.classList.remove(
            "active"
        );


        document.body.classList.remove(
            "sidebar-open"
        );


        document.body.style.overflow =
            "";

    }


    // =================================================
    // MENU BUTTON
    // =================================================

    menuButton.addEventListener(
        "click",
        (event) => {

            event.preventDefault();

            event.stopPropagation();

            openSidebar();

        }
    );


    // =================================================
    // CLOSE BUTTON
    // =================================================

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                event.stopPropagation();

                closeSidebar();

            }
        );

    }


    // =================================================
    // OVERLAY
    // =================================================

    overlay.addEventListener(
        "click",
        closeSidebar
    );


    // =================================================
    // ESC KEY
    // =================================================

    document.addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Escape"
            ) {

                closeSidebar();

            }

        }
    );


    // =================================================
    // SIDEBAR LINKS
    // =================================================

    if (sidebarContent) {

        sidebarContent.addEventListener(
            "click",
            (event) => {

                const link =
                    event.target.closest(
                        "a"
                    );


                if (!link) {

                    return;

                }


                closeSidebar();

            }
        );

    }


    // =================================================
    // SIDEBAR ACCOUNT
    // =================================================

    const accountButton =
        document.getElementById(
            "productSidebarAccount"
        );


    if (accountButton) {

        accountButton.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                closeSidebar();


                let loggedIn = false;
                try {
                    loggedIn = localStorage.getItem("resellerLoggedIn") === "true";
                } catch {
                    loggedIn = false;
                }


                window.location.href =
                    loggedIn
                        ? "/resellers/"
                        : "/reseller-login/";

            }
        );

    }


    console.log(
        "✅ Product Sidebar Ready"
    );

}


setupSidebar();


// =====================================================

// PRODUCT PAGE ACCOUNT SHORTCUT
const productAccountBtn = document.getElementById("productAccountBtn");
if (productAccountBtn) {
    productAccountBtn.addEventListener("click", () => {
        window.location.href = "/resellers/";
    });
}

function isProductAvailable(product) {
    const rawStatus = product?.status ?? product?.productStatus;
    if (rawStatus === false) return false;
    const status = String(rawStatus ?? "active").trim().toLowerCase();
    return !["inactive", "disabled", "draft", "hidden", "unpublished"].includes(status);
}

// WEBSITE LOGO — CACHE FIRST
// =====================================================

function getCachedLogo() {

    try {

        return localStorage.getItem(
            WEBSITE_LOGO_CACHE_KEY
        );

    } catch {

        return null;

    }

}


function saveCachedLogo(
    url
) {

    if (!url) {

        return;

    }


    try {

        localStorage.setItem(
            WEBSITE_LOGO_CACHE_KEY,
            url
        );

    } catch {

        // Ignore cache error

    }

}


function applyLogo(
    url
) {

    if (!url) {

        return;

    }


    const websiteLogo =
        document.getElementById(
            "websiteLogo"
        );


    if (!websiteLogo) {

        return;

    }


    websiteLogo.src =
        url;


    websiteLogo.style.display =
        "block";

}


// =====================================================
// LOAD WEBSITE LOGO
// =====================================================

async function loadWebsiteLogo() {

    const cachedLogo =
        getCachedLogo();


    // Show immediately from cache
    if (cachedLogo) {

        applyLogo(
            cachedLogo
        );

    }


    // Background Firebase update
    try {

        const settingsRef =
            doc(
                db,
                "settings",
                "website"
            );


        const snapshot =
            await getDoc(
                settingsRef
            );


        if (
            !snapshot.exists()
        ) {

            return;

        }


        const data =
            snapshot.data();


        const logo =
            data.logo ||
            "";


        if (!logo) {

            return;

        }


        saveCachedLogo(
            logo
        );


        applyLogo(
            logo
        );


        console.log(
            "✅ Website Logo Updated"
        );

    } catch (error) {

        console.error(
            "❌ Logo Load Error:",
            error
        );

    }

}


// =====================================================
// PRODUCT CACHE
// =====================================================

function getCachedProduct() {

    try {

        const cached =
            localStorage.getItem(
                PRODUCT_CACHE_KEY
            );


        if (!cached) {

            return null;

        }


        return JSON.parse(
            cached
        );

    } catch {

        return null;

    }

}


function saveCachedProduct(
    product
) {

    if (!product) {

        return;

    }


    try {

        localStorage.setItem(
            PRODUCT_CACHE_KEY,
            JSON.stringify(
                product
            )
        );

    } catch {

        // Ignore cache error

    }

}


// =====================================================
// RENDER PRODUCT
// =====================================================

function renderProduct(
    product
) {

    if (!product) {

        return;

    }


    currentProduct = product;
    const productAvailable = isProductAvailable(product);
    [addCartBtn, orderBtn].forEach(button => {
        if (button) {
            button.disabled = !productAvailable;
            button.setAttribute("aria-disabled", String(!productAvailable));
            button.title = productAvailable ? "" : "This product is currently unavailable";
        }
    });
    renderProductVideos(product);

    // ===============================
    // UNIT PRICE
    // ===============================

    unitPrice =
        Number(
            product.sellPrice ||
            product.price ||
            0
        );


    // ===============================
    // PRODUCT NAME
    // ===============================

    if (productName) {

        productName.innerText =
            product.name ||
            "Product";

    }


    // ===============================
    // RATING
    // ===============================

    const rating =
        Number(
            product.rating ?? 0
        );


    if (
        productRating &&
        ratingValue
    ) {

        if (rating > 0) {

            const formattedRating =
                Number.isInteger(rating)
                    ? rating.toFixed(0)
                    : rating.toFixed(1);


            ratingValue.innerText =
                formattedRating;


            productRating.style.display =
                "inline-flex";

        } else {

            ratingValue.innerText =
                "0";


            productRating.style.display =
                "none";

        }

    }


    // ===============================
    // SUGGESTED SELLING PRICE
    // ===============================

    const suggested =
        Number(
            product.suggestedPrice ?? 0
        );


    if (
        suggestedPriceSection &&
        suggestedPrice
    ) {

        if (suggested > 0) {

            suggestedPrice.innerText =
                "৳ " +
                suggested.toLocaleString(
                    "en-BD"
                );


            suggestedPriceSection.style.display =
                "flex";

        } else {

            suggestedPrice.innerText =
                "৳ 0";


            suggestedPriceSection.style.display =
                "none";

        }

    }


    // ===============================
    // SKU
    // ===============================

    const skuElement =
        document.getElementById(
            "productSKU"
        );


    if (skuElement) {

        if (product.sku) {

            skuElement.innerText =
                product.sku;

            skuElement.parentElement.style.display =
                "block";

        } else {

            skuElement.innerText =
                "—";

        }

    }


    // ===============================
    // DESCRIPTION
    // ===============================

    if (productDescription) {

        currentProductDescription = String(product.description || "").trim();
        productDescription.innerText =
            currentProductDescription ||
            "No Description";

        if (copyProductDescriptionBtn) {
            copyProductDescriptionBtn.disabled = !currentProductDescription;
        }

    }


    // ===============================
    // PRODUCT IMAGES
    // ===============================

    const rawImages = [
        ...(Array.isArray(product.images) ? product.images : []),
        ...(Array.isArray(product.imageUrls) ? product.imageUrls : []),
        product.image,
        product.imageUrl
    ];

    productImages = [...new Set(rawImages
        .map(image => String(image || "").trim())
        .filter(image => {
            try {
                const url = new URL(image, window.location.origin);
                return url.protocol === "http:" || url.protocol === "https:";
            } catch {
                return false;
            }
        }))];

    if (productImageDownloadBtn) {
        productImageDownloadBtn.style.display = productImages.length ? "inline-flex" : "none";
    }

    if (qtyInput) {
        const stock = Number(product.stock);
        const hasStock = product.stock !== undefined && product.stock !== null && product.stock !== "" && Number.isFinite(stock);
        if (hasStock) qtyInput.max = String(Math.max(0, stock));
        else qtyInput.removeAttribute("max");
    }


    currentImageIndex =
        0;


    if (mainImage) {

        if (
            productImages.length > 0
        ) {

            mainImage.src =
                productImages[0];

        } else {

            mainImage.src =
                "";

        }


        mainImage.alt =
            product.name ||
            "Product";

    }


    // ===============================
    // THUMBNAILS
    // ===============================

    loadThumbnails();


    // ===============================
    // ARROWS
    // ===============================

    updateArrowButtons();


    // ===============================
    // VARIANTS
    // ===============================

    loadVariants(
        product
    );


    // ===============================
    // PRICE
    // ===============================

    updateTotalPrice();


    console.log(
        "✅ Product Rendered:",
        product.name
    );

}


// =====================================================
// LOAD PRODUCT
// =====================================================

async function loadProduct() {

    // =================================================
    // CACHE FIRST
    // =================================================

    const cachedProduct =
        getCachedProduct();


    if (cachedProduct) {

        renderProduct(
            cachedProduct
        );

    }


    // =================================================
    // FIREBASE UPDATE
    // =================================================

    try {

        const productRef =
            doc(
                db,
                "products",
                productId
            );


        const productSnap =
            await getDoc(
                productRef
            );


        if (
            !productSnap.exists()
        ) {

            try { localStorage.removeItem(PRODUCT_CACHE_KEY); } catch {}
            currentProduct = {};
            if (productName) productName.innerText = "Product Not Found";
            if (productDescription) productDescription.innerText = "This product is no longer available.";
            [addCartBtn, orderBtn].forEach(button => { if (button) button.disabled = true; });
            return;

        }


        const product =
            productSnap.data();


        saveCachedProduct(
            product
        );


        renderProduct(
            product
        );


    } catch (error) {

        console.error(
            "❌ Product Load Error:",
            error
        );


        if (!cachedProduct) {
            if (productName) productName.innerText = "Unable to load product";
            if (productDescription) productDescription.innerText = "Product details could not be loaded. Please refresh the page or try again later.";
            [addCartBtn, orderBtn].forEach(button => { if (button) button.disabled = true; });
        }

    }

}


// =====================================================
// LOAD THUMBNAILS
// =====================================================

function loadThumbnails() {

    if (!thumbnails) return;


    thumbnails.innerHTML =
        "";


    productImages.forEach(
        (image, index) => {

            const thumb =
                document.createElement(
                    "img"
                );


            thumb.src =
                image;


            thumb.alt = "Product Image";
            thumb.addEventListener("error", () => thumb.remove());


            if (
                index ===
                currentImageIndex
            ) {

                thumb.classList.add(
                    "active"
                );

            }


            thumb.addEventListener(
                "click",
                () => {

                    currentImageIndex =
                        index;


                    updateMainImage();

                }
            );


            thumbnails.appendChild(
                thumb
            );

        }
    );

}


// =====================================================
// UPDATE MAIN IMAGE
// =====================================================

function updateMainImage() {

    if (!mainImage) return;


    if (productImages.length === 0) {
        mainImage.removeAttribute("src");
        mainImage.alt = "Product image unavailable";
        updateArrowButtons();
        return;
    }


    if (currentImageIndex < 0 || currentImageIndex >= productImages.length) {
        currentImageIndex = 0;
    }

    mainImage.src = productImages[currentImageIndex];


    document
        .querySelectorAll(
            "#thumbnailContainer img"
        )
        .forEach(
            (thumb, index) => {

                thumb.classList.toggle(
                    "active",
                    index ===
                    currentImageIndex
                );

            }
        );


    updateArrowButtons();

}


// =====================================================
// PREVIOUS IMAGE
// =====================================================

function showPreviousImage() {

    if (
        productImages.length <= 1
    ) {

        return;

    }


    currentImageIndex--;


    if (
        currentImageIndex < 0
    ) {

        currentImageIndex =
            productImages.length - 1;

    }


    updateMainImage();

}


// =====================================================
// NEXT IMAGE
// =====================================================

function showNextImage() {

    if (
        productImages.length <= 1
    ) {

        return;

    }


    currentImageIndex++;


    if (
        currentImageIndex >=
        productImages.length
    ) {

        currentImageIndex =
            0;

    }


    updateMainImage();

}


// =====================================================
// ARROW BUTTON EVENTS
// =====================================================

if (imagePrev) {

    imagePrev.addEventListener(
        "click",
        showPreviousImage
    );

}


if (imageNext) {

    imageNext.addEventListener(
        "click",
        showNextImage
    );

}


// =====================================================
// ENABLE / DISABLE ARROWS
// =====================================================

function updateArrowButtons() {

    if (
        !imagePrev ||
        !imageNext
    ) {

        return;

    }


    if (
        productImages.length <= 1
    ) {

        imagePrev.style.display =
            "none";

        imageNext.style.display =
            "none";

    } else {

        imagePrev.style.display =
            "flex";

        imageNext.style.display =
            "flex";

    }

}


// =====================================================
// LOAD VARIANTS
// =====================================================

function loadVariants(
    product
) {

    if (!variantContainer) {

        return;

    }


    variantContainer.innerHTML =
        "";


    const variants =
        product.variants ||
        [];


    if (
        !Array.isArray(
            variants
        ) ||
        variants.length === 0
    ) {

        return;

    }


    variants.forEach(
        variant => {

            const attributes = Array.isArray(variant.attributes)
                ? variant.attributes
                : [];
            if (attributes.length === 0) return;

            const group =
                document.createElement(
                    "div"
                );


            group.className =
                "variant-group";


            const title =
                document.createElement(
                    "label"
                );


            title.innerText =
                variant.title ||
                "Variant";


            group.appendChild(
                title
            );


            const optionsWrapper =
                document.createElement(
                    "div"
                );


            optionsWrapper.className =
                "variant-options";





            attributes.forEach(
                attr => {

                    const button =
                        document.createElement(
                            "button"
                        );


                    button.type =
                        "button";


                    button.className =
                        "variant-option";


                    button.dataset.variantTitle =
                        variant.title ||
                        "Variant";


                    button.dataset.variantValue =
                        attr.name ||
                        "";


                    button.dataset.extraPrice =
                        Number(
                            attr.extraPrice ||
                            0
                        );


                    const extraPrice =
                        Number(
                            attr.extraPrice ||
                            0
                        );


                    button.innerText =
                        extraPrice > 0
                            ? `${attr.name} (+৳${extraPrice})`
                            : attr.name || "";


                    button.addEventListener(
                        "click",
                        () => {

                            optionsWrapper
                                .querySelectorAll(
                                    ".variant-option"
                                )
                                .forEach(
                                    btn => {

                                        btn.classList.remove(
                                            "selected"
                                        );

                                    }
                                );


                            button.classList.add(
                                "selected"
                            );


                            updateTotalPrice();

                        }
                    );


                    optionsWrapper.appendChild(
                        button
                    );

                }
            );


            group.appendChild(
                optionsWrapper
            );


            variantContainer.appendChild(
                group
            );

        }
    );

}


// =====================================================
// GET SELECTED VARIANT EXTRA PRICE
// =====================================================

function getSelectedVariantExtraPrice() {

    let extra =
        0;


    document
        .querySelectorAll(
            ".variant-option.selected"
        )
        .forEach(
            button => {

                extra += Number(
                    button.dataset.extraPrice ||
                    0
                );

            }
        );


    return extra;

}


// =====================================================
// CHECK ALL VARIANTS
// =====================================================

function areAllVariantsSelected() {

    const groups =
        document.querySelectorAll(
            ".variant-group"
        );


    if (
        groups.length === 0
    ) {

        return true;

    }


    for (
        const group of groups
    ) {

        const selected =
            group.querySelector(
                ".variant-option.selected"
            );


        if (!selected && group.querySelectorAll(".variant-option").length > 0) {

            return false;

        }

    }


    return true;

}


// =====================================================
// GET SELECTED VARIANTS
// =====================================================

function getSelectedVariants() {

    const selectedVariants =
        [];


    document
        .querySelectorAll(
            ".variant-group"
        )
        .forEach(
            group => {

                const selected =
                    group.querySelector(
                        ".variant-option.selected"
                    );


                if (selected) {

                    selectedVariants.push({

                        title:
                            selected.dataset.variantTitle,

                        value:
                            selected.dataset.variantValue,

                        extraPrice:
                            Number(
                                selected.dataset.extraPrice ||
                                0
                            )

                    });

                }

            }
        );


    return selectedVariants;

}


// =====================================================
// TOTAL ADMIN PRICE
// =====================================================

function getTotalAdminPrice() {

    const variantExtra = getSelectedVariantExtraPrice();
    return Math.max(0, unitPrice + variantExtra);

}


// =====================================================
// UPDATE PRICE
// =====================================================

function updateTotalPrice() {

    if (!productPrice) {

        return;

    }


    const qty =
        Math.max(
            1,
            Number(
                qtyInput?.value ||
                1
            )
        );


    selectedVariantExtraPrice =
        getSelectedVariantExtraPrice();


    const pricePerPiece =
        unitPrice +
        selectedVariantExtraPrice;


    const totalPrice =
        pricePerPiece *
        qty;


    productPrice.innerText =
        "৳ " +
        totalPrice;


    updateProfit();

}


// =====================================================
// PROFIT
// =====================================================

function updateProfit() {

    if (!profitText) {

        return;

    }


    const sellingPrice =
        Number(
            sellingPriceInput?.value ||
            0
        );


    const totalAdminPrice =
        getTotalAdminPrice();


    if (!sellingPrice) {

        profitText.innerText =
            "৳0";

        profitText.style.color =
            "#16A34A";

        return;

    }


    const profit =
        (sellingPrice - totalAdminPrice) * Math.max(1, Number(qtyInput?.value || 1));


    if (profit < 0) {

        profitText.innerText =
            "Loss: ৳" +
            Math.abs(profit);

        profitText.style.color =
            "#dc2626";

    } else {

        profitText.innerText =
            "৳" +
            profit;

        profitText.style.color =
            "#16A34A";

    }

}


// =====================================================
// SELLING PRICE INPUT
// =====================================================

if (sellingPriceInput) {

    sellingPriceInput.addEventListener(
        "input",
        updateProfit
    );

}


// =====================================================
// QUANTITY INPUT
// =====================================================

if (qtyInput) {

    qtyInput.addEventListener(
        "input",
        () => {

            let qty =
                parseInt(
                    qtyInput.value
                );


            if (
                isNaN(qty) ||
                qty < 1
            ) {

                qty = 1;

            }


            qtyInput.value =
                qty;


            updateTotalPrice();

        }
    );

}


// =====================================================
// PLUS BUTTON
// =====================================================

if (plusBtn) {

    plusBtn.addEventListener(
        "click",
        () => {

            let qty =
                parseInt(
                    qtyInput.value
                ) || 1;


            qty++;


            qtyInput.value =
                qty;


            updateTotalPrice();

        }
    );

}


// =====================================================
// MINUS BUTTON
// =====================================================

if (minusBtn) {

    minusBtn.addEventListener(
        "click",
        () => {

            let qty =
                parseInt(
                    qtyInput.value
                ) || 1;


            if (qty > 1) {

                qty--;

            }


            qtyInput.value =
                qty;


            updateTotalPrice();

        }
    );

}


// =====================================================
// VALIDATE ORDER
// =====================================================

function validateOrder() {

    if (!isProductAvailable(currentProduct)) {
        alert("This product is currently unavailable.");
        return false;
    }

    if (
        !areAllVariantsSelected()
    ) {

        alert(
            "Please select all product variants before ordering."
        );

        return false;

    }


    const qty =
        Number(
            qtyInput?.value ||
            0
        );


    if (
        !Number.isInteger(qty) ||
        qty < 1
    ) {

        alert(
            "Please select a valid quantity."
        );

        return false;

    }


    const sellingPrice =
        Number(
            sellingPriceInput?.value ||
            0
        );


    if (
        !sellingPrice ||
        sellingPrice <= 0
    ) {

        alert(
            "Please enter your selling price."
        );

        sellingPriceInput?.focus();

        return false;

    }


    const totalAdminPrice = getTotalAdminPrice();
    const stockValue = Number(currentProduct.stock);
    const hasStockLimit = currentProduct.stock !== undefined && currentProduct.stock !== null && currentProduct.stock !== "" && Number.isFinite(stockValue);

    if (hasStockLimit && stockValue <= 0) {
        alert("This product is currently out of stock.");
        return false;
    }

    if (hasStockLimit && qty > stockValue) {
        alert("Only " + stockValue + " pieces are available in stock.");
        qtyInput?.focus();
        return false;
    }

    if (
        sellingPrice <
        totalAdminPrice
    ) {

        alert(
            "Selling Price cannot be lower than the total product price."
        );

        sellingPriceInput?.focus();

        return false;

    }


    return true;

}


// =====================================================
// CREATE ORDER ITEM
// =====================================================

function createOrderItem() {

    const qty =
        Math.max(
            1,
            Number(
                qtyInput.value
            )
        );


    const totalAdminPrice =
        getTotalAdminPrice();


    const sellingPrice =
        Number(
            sellingPriceInput.value
        );


    const selectedVariants =
        getSelectedVariants();


    return {

        id:
            productId,

        name:
            currentProduct.name ||
            "",

        sku:
            currentProduct.sku ||
            "",

        image:
            productImages[0] || "",

        unitPrice:
            unitPrice,

        price:
            totalAdminPrice,

        sellingPrice:
            sellingPrice,

        profit:
            sellingPrice - totalAdminPrice,

        qty:
            qty,

        variants:
            selectedVariants

    };

}


// =====================================================
// ADD TO CART
// =====================================================

if (addCartBtn) {

    addCartBtn.addEventListener(
        "click",
        () => {

            if (
                !validateOrder()
            ) {

                return;

            }


            let cart = [];
            try {
                const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
                cart = Array.isArray(savedCart) ? savedCart : [];
            } catch {
                cart = [];
            }


            const item =
                createOrderItem();


            cart.push(
                item
            );


            try {
                localStorage.setItem("cart", JSON.stringify(cart));
            } catch (error) {
                console.error("Unable to save cart:", error);
                alert("Unable to save your cart. Please free some device storage and try again.");
                return;
            }

            alert(
                "✅ Product Added To Cart"
            );


            updateCartBadge();

        }
    );

}


// =====================================================
// ORDER NOW
// =====================================================

if (orderBtn) {

    orderBtn.addEventListener(
        "click",
        () => {

            if (
                !validateOrder()
            ) {

                return;

            }


            const item =
                createOrderItem();


            try {
                localStorage.setItem("cart", JSON.stringify([item]));
            } catch (error) {
                console.error("Unable to save order item:", error);
                alert("Unable to continue. Please check your device storage and try again.");
                return;
            }

            window.location.href =
                "/checkout/";

        }
    );

}


// =====================================================
// CART BADGE
// =====================================================

function updateCartBadge() {

    let cart = [];
    try {
        const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
        cart = Array.isArray(savedCart) ? savedCart : [];
    } catch {
        cart = [];
    }


    const badge =
        document.getElementById(
            "cartCountBadge"
        );


    if (!badge) return;


    const count =
        cart.length;


    badge.innerText =
        count > 99
            ? "99+"
            : count;


    badge.style.display =
        count > 0
            ? "flex"
            : "none";

}


// =====================================================
// INITIALIZE
// =====================================================

loadWebsiteLogo();

loadProduct();

updateCartBadge();


console.log(
    "✅ TRS Reseller Product JS Loaded — FAST MODE"
);