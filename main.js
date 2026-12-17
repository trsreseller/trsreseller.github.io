// =====================================================
// TRS RESELLER - MAIN
// MASTER GLOBAL WEBSITE CONTROLLER
// GLOBAL HEADER + SIDEBAR + BOTTOM NAVIGATION
// =====================================================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

console.log("TRS Main Loaded");

// =====================================================
// TRS RESELLER - GLOBAL CUSTOM ERROR HANDLER
// =====================================================

let trsErrorScreenVisible = false;

function showTRSCustomError(message = "Something went wrong.") {
    if (trsErrorScreenVisible || !document.body) return;
    trsErrorScreenVisible = true;

    const existing = document.getElementById("trsGlobalErrorScreen");
    if (existing) existing.remove();

    const screen = document.createElement("section");
    screen.id = "trsGlobalErrorScreen";
    screen.setAttribute("role", "alert");
    screen.style.cssText = [
        "position:fixed", "inset:0", "z-index:2147483647",
        "display:flex", "align-items:center", "justify-content:center",
        "padding:24px", "background:#f5f7fb", "font-family:Arial,sans-serif",
        "color:#172033", "text-align:center"
    ].join(";");

    screen.innerHTML = `
        <div style="width:100%;max-width:440px;background:#fff;padding:32px 24px;border-radius:18px;box-shadow:0 12px 45px rgba(15,23,42,.10)">
            <div style="width:66px;height:66px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;background:#eff6ff;color:#2563eb;font-size:30px;font-weight:700">!</div>
            <div style="font-size:22px;font-weight:700;margin-bottom:10px">TRS Reseller</div>
            <h1 style="font-size:20px;margin:0 0 10px">দুঃখিত! একটি সমস্যা হয়েছে</h1>
            <p style="font-size:14px;line-height:1.7;color:#64748b;margin:0 0 24px">${message}</p>
            <button id="trsErrorReload" type="button" style="width:100%;border:0;border-radius:10px;background:#2563eb;color:#fff;padding:13px;font-size:15px;font-weight:700;cursor:pointer;margin-bottom:10px">আবার চেষ্টা করুন</button>
            <a href="/" style="display:block;text-decoration:none;border:1px solid #e2e8f0;border-radius:10px;padding:12px;color:#334155;font-size:14px;font-weight:600">হোম পেজে ফিরে যান</a>
            <div style="font-size:11px;color:#94a3b8;margin-top:20px">TRS Reseller Support</div>
        </div>
    `;

    document.body.appendChild(screen);
    document.getElementById("trsErrorReload")?.addEventListener("click", () => window.location.reload());
}

window.addEventListener("error", event => {
    // Ignore image/media errors; handle uncaught script errors and failed local scripts/stylesheets.
    if (event.target && event.target !== window) {
        const target = event.target;
        if (target.tagName === "IMG" || target.tagName === "VIDEO" || target.tagName === "AUDIO") return;

        const assetURL = target.src || target.href || "";
        if (assetURL && assetURL.startsWith(window.location.origin)) {
            showTRSCustomError("পেজের প্রয়োজনীয় একটি ফাইল লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।");
        }
        return;
    }

    showTRSCustomError("পেজটি সঠিকভাবে চালু হতে পারেনি। অনুগ্রহ করে আবার চেষ্টা করুন।");
});

window.addEventListener("unhandledrejection", () => {
    showTRSCustomError("পেজের একটি প্রয়োজনীয় কাজ সম্পন্ন করা যায়নি। অনুগ্রহ করে পেজটি আবার লোড করুন।");
});


const currentPath = window.location.pathname.toLowerCase();

const isHomePage =
    currentPath === "/" ||
    currentPath === "" ||
    currentPath.endsWith("/index.html") ||
    currentPath === "/home" ||
    currentPath === "/" ||
    currentPath.endsWith("/home/index.html");

const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;


// =====================================================
// HOME MODULES
// =====================================================

if (isHomePage) {
    Promise.all([
        import("./slider.js?v=4"),
        import("./modal.js?v=3"),
        import("./search.js?v=5"),
        import("./home.js?v=8")
    ])
    .then(() => {
        console.log("Home Modules Loaded");
    })
    .catch(error => {
        console.error("Home Modules Error:", error);\n        showTRSCustomError("হোম পেজের কিছু প্রয়োজনীয় তথ্য লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
    });
}


// =====================================================
// GLOBAL HEADER
// =====================================================

function getGlobalHeaderHTML() {
    return `
        <header class="main-header">

            <div class="header-left">
                <button
                    class="header-menu-btn"
                    id="headerMenuBtn"
                    aria-label="Open Menu"
                    type="button">

                    <i class="fas fa-bars"></i>
                </button>
            </div>

            <a href="/" class="header-logo">
                <img
                    id="websiteLogo"
                    alt="TRS Reseller"
                    decoding="async"
                    fetchpriority="high"
                    style="display:none;">
                <span class="header-logo-fallback" id="headerLogoFallback">TRS Reseller</span>
            </a>

            <div class="header-right">
                <button
                    class="login"
                    id="loginBtn"
                    type="button">

                    Login
                </button>
            </div>

        </header>
    `;
}


// =====================================================
// GLOBAL SIDEBAR
// =====================================================

function getGlobalSidebarHTML() {
    return `
        <div
            class="sidebar-overlay"
            id="sidebarOverlay">
        </div>

        <aside class="sidebar" id="sidebar">

            <div class="sidebar-header">
                <h2>TRS Reseller</h2>

                <button
                    class="sidebar-close"
                    id="sidebarClose"
                    type="button">

                    &times;
                </button>
            </div>

            <div
                class="sidebar-content"
                id="sidebarContent">
            </div>

        </aside>
    `;
}


// =====================================================
// GLOBAL BOTTOM NAVIGATION
// =====================================================

function getGlobalNavigationHTML() {
    return `
        <nav class="bottom-nav" aria-label="Main navigation">

            <button class="nav-item" data-global-nav="category" type="button" aria-label="Categories">
                <i class="fas fa-layer-group"></i>
                <span>Category</span>
            </button>

            <button class="nav-item" data-global-nav="cart" type="button" aria-label="Shopping cart">
                <i class="fas fa-bag-shopping"></i>
                <span>Cart</span>
                <span id="cartCountBadge" style="display:none;"></span>
            </button>

            <button class="nav-item nav-home" data-global-nav="home" type="button" aria-label="Home">
                <span class="home-icon-wrap"><i class="fas fa-house"></i></span>
                <span>Home</span>
            </button>

            <button class="nav-item" data-global-nav="orders" type="button" aria-label="My orders">
                <i class="fas fa-box-open"></i>
                <span>Orders</span>
            </button>

            <button class="nav-item" data-global-nav="account" type="button" aria-label="Account">
                <i class="fas fa-user"></i>
                <span>Account</span>
            </button>

        </nav>
    `;
}


// =====================================================
// INSTALL ONE GLOBAL HEADER
// =====================================================

function installGlobalHeader() {
    document
        .querySelectorAll(".main-header, #trsGlobalHeader")
        .forEach(element => element.remove());

    const wrapper = document.createElement("div");

    wrapper.id = "trsGlobalHeader";
    wrapper.innerHTML = getGlobalHeaderHTML();

    document.body.insertBefore(
        wrapper,
        document.body.firstChild
    );
}


// =====================================================
// INSTALL ONE GLOBAL SIDEBAR
// =====================================================

function installGlobalSidebar() {
    document
        .querySelectorAll(
            "#sidebar, #sidebarOverlay, #trsGlobalSidebar"
        )
        .forEach(element => element.remove());

    const wrapper = document.createElement("div");

    wrapper.id = "trsGlobalSidebar";
    wrapper.innerHTML = getGlobalSidebarHTML();

    document.body.appendChild(wrapper);
}


// =====================================================
// INSTALL ONE GLOBAL BOTTOM NAVIGATION
// =====================================================

function installGlobalNavigation() {
    document
        .querySelectorAll(".bottom-nav, #trsGlobalNavigation")
        .forEach(element => element.remove());

    const wrapper = document.createElement("div");

    wrapper.id = "trsGlobalNavigation";
    wrapper.innerHTML = getGlobalNavigationHTML();

    document.body.appendChild(wrapper);
}


// =====================================================
// INITIALIZE GLOBAL UI
// =====================================================

function initializeGlobalUI() {
    if (!document.body) return;

    installGlobalHeader();
    installGlobalSidebar();
    installGlobalNavigation();

    console.log("Global UI Installed");
}

initializeGlobalUI();


// =====================================================
// NAVIGATION HELPER
// =====================================================

function navigateWithTransition(url) {
    if (!url) return;

    if (prefersReducedMotion) {
        window.location.href = url;
        return;
    }

    document.documentElement.classList.add(
        "trs-page-exit"
    );

    setTimeout(() => {
        window.location.href = url;
    }, 300);
}


// =====================================================
// GLOBAL SIDEBAR CONTENT
// =====================================================

function loadGlobalSidebarContent() {
    const content = document.getElementById(
        "sidebarContent"
    );

    if (!content) return;

    content.innerHTML = `
        <a href="/" class="sidebar-menu-item">
            <i class="fas fa-house"></i>
            <span>Home</span>
        </a>

        <a href="/category/" class="sidebar-menu-item">
            <i class="fas fa-layer-group"></i>
            <span>Categories</span>
        </a>

        <a href="/cart/" class="sidebar-menu-item">
            <i class="fas fa-cart-shopping"></i>
            <span>Cart</span>
        </a>

        <a
            href="/resellers/"
            id="globalResellerMenu"
            class="sidebar-menu-item">

            <i class="fas fa-user"></i>
            <span>My Account</span>
        </a>

        <a href="/wishlist/" class="sidebar-menu-item">
            <i class="fas fa-heart"></i>
            <span>Wishlist</span>
        </a>

        <a href="/my-orders/" class="sidebar-menu-item">
            <i class="fas fa-box"></i>
            <span>My Orders</span>
        </a>
    `;
}

loadGlobalSidebarContent();


// =====================================================
// GLOBAL LOGIN STATE
// ONLY MAIN.JS CONTROLS HEADER LOGIN
// =====================================================

function isResellerLoggedIn() {
    return (
        localStorage.getItem("resellerLoggedIn") === "true"
    );
}


function setupGlobalLoginButton() {
    const button = document.getElementById("loginBtn");

    if (!button) return;

    function updateLoginButton() {
        if (isResellerLoggedIn()) {
            button.style.display = "none";
            button.onclick = null;
        } else {
            button.style.display = "block";
            button.textContent = "Login";

            button.onclick = event => {
                event.preventDefault();

                navigateWithTransition(
                    "/reseller-login/"
                );
            };
        }
    }

    updateLoginButton();

    window.addEventListener("pageshow", updateLoginButton);

    window.addEventListener("storage", event => {
        if (event.key === "resellerLoggedIn") {
            updateLoginButton();
        }
    });

    console.log("Global Login Button Ready");
}

setupGlobalLoginButton();


// =====================================================
// GLOBAL SIDEBAR CONTROLS
// =====================================================

function setupGlobalSidebar() {
    const menuButton = document.getElementById(
        "headerMenuBtn"
    );

    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const closeButton = document.getElementById("sidebarClose");

    if (!menuButton || !sidebar || !overlay) return;

    function openSidebar() {
        sidebar.classList.add("show", "active");
        overlay.classList.add("show", "active");

        document.body.classList.add("sidebar-open");
        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {
        sidebar.classList.remove("show", "active");
        overlay.classList.remove("show", "active");

        document.body.classList.remove("sidebar-open");
        document.body.style.overflow = "";
    }

    menuButton.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();

        openSidebar();
    });

    if (closeButton) {
        closeButton.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();

            closeSidebar();
        });
    }

    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    const sidebarContent = document.getElementById(
        "sidebarContent"
    );

    if (sidebarContent) {
        sidebarContent.addEventListener("click", event => {
            if (event.target.closest("a")) {
                closeSidebar();
            }
        });
    }
}

setupGlobalSidebar();


// =====================================================
// GLOBAL SIDEBAR ACCOUNT
// =====================================================

function setupGlobalSidebarAccount() {
    const accountMenu = document.getElementById(
        "globalResellerMenu"
    );

    if (!accountMenu) return;

    accountMenu.addEventListener("click", event => {
        event.preventDefault();

        navigateWithTransition(
            isResellerLoggedIn()
                ? "/resellers/"
                : "/reseller-login/"
        );
    });
}

setupGlobalSidebarAccount();


// =====================================================
// GLOBAL BOTTOM NAVIGATION
// =====================================================

function setupGlobalNavigation() {
    const navigation = document.querySelector(".bottom-nav");
    if (!navigation) return;

    const items = navigation.querySelectorAll(".nav-item");
    items.forEach(item => item.classList.remove("active"));

    const activeKey = currentPath.includes("category")
        ? "category"
        : currentPath.includes("cart")
            ? "cart"
            : currentPath.includes("my-orders") || currentPath.includes("orders")
                ? "orders"
                : currentPath.includes("reseller") || currentPath.includes("wallet") || currentPath.includes("withdraw")
                    ? "account"
                    : isHomePage ? "home" : "";

    if (activeKey) {
        navigation.querySelector(`[data-global-nav="${activeKey}"]`)?.classList.add("active");
    }

    navigation.addEventListener("click", event => {
        const item = event.target.closest("[data-global-nav]");
        if (!item) return;

        event.preventDefault();
        const key = item.dataset.globalNav;

        const destinations = {
            home: "/",
            category: "/category/",
            cart: "/cart/",
            orders: isResellerLoggedIn() ? "/my-orders/" : "/reseller-login/",
            account: isResellerLoggedIn() ? "/resellers/" : "/reseller-login/"
        };

        if (destinations[key]) {
            item.classList.add("nav-tapped");
            navigateWithTransition(destinations[key]);
        }
    });
}
setupGlobalNavigation();


// =====================================================
// PAGE ENTRY ANIMATION
// =====================================================

function initPageAnimation() {
    if (prefersReducedMotion) {
        document.documentElement.classList.add(
            "trs-reduced-motion"
        );

        return;
    }

    requestAnimationFrame(() => {
        document.documentElement.classList.add(
            "trs-page-ready"
        );
    });
}

initPageAnimation();



/* =====================================================
   SCROLL REVEAL DISABLED
===================================================== */

// Scroll Reveal permanently disabled.
// No IntersectionObserver.
// No MutationObserver.
// No scroll-triggered animation.

document.querySelectorAll(
    ".trs-reveal, .trs-reveal-visible"
).forEach(element => {

    element.classList.remove(
        "trs-reveal",
        "trs-reveal-visible"
    );

    delete element.dataset.trsRevealReady;

});




/* =====================================================
   STAGGER ANIMATION DISABLED
===================================================== */

// Product and Category stagger animation disabled.
// No additional MutationObserver.

document.querySelectorAll(
    ".product-card, .category-card"
).forEach(element => {

    element.style.removeProperty(
        "--trs-stagger-delay"
    );

});



// =====================================================
// CLICK MICRO-INTERACTION
// =====================================================

function setupClickAnimation() {
    if (prefersReducedMotion) return;

    document.addEventListener("pointerdown", event => {
        const target = event.target.closest(
            "button, a, .product-card, .category-card, " +
            ".nav-item, .details-btn, .order-btn, .cart-btn"
        );

        if (!target) return;

        target.classList.add("trs-click-active");

        setTimeout(() => {
            target.classList.remove("trs-click-active");
        }, 180);
    }, {
        passive: true
    });
}

setupClickAnimation();


// =====================================================
// RIPPLE EFFECT
// =====================================================

function setupRippleEffect() {
    if (prefersReducedMotion) return;

    document.addEventListener("click", event => {
        const button = event.target.closest(
            "button, .register-btn, .details-btn, " +
            ".order-btn, .cart-btn, .nav-item"
        );

        if (!button || button.dataset.noRipple === "true") {
            return;
        }

        const rect = button.getBoundingClientRect();

        const ripple = document.createElement("span");
        ripple.className = "trs-ripple";

        const size = Math.max(rect.width, rect.height);

        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;

        ripple.style.left =
            `${event.clientX - rect.left - size / 2}px`;

        ripple.style.top =
            `${event.clientY - rect.top - size / 2}px`;

        button.appendChild(ripple);

        setTimeout(() => {
            ripple.remove();
        }, 650);
    });
}

setupRippleEffect();


// =====================================================
// HOMEPAGE CATEGORY NAVIGATION
// =====================================================

function setupHomepageCategoryNavigation() {
    if (!isHomePage) return;

    document.addEventListener("click", event => {
        const categoryCard = event.target.closest(
            ".category-card"
        );

        const seeAllButton = event.target.closest(
            ".see-all-btn"
        );

        if (!categoryCard && !seeAllButton) return;

        let category =
            categoryCard?.dataset.category ||
            seeAllButton?.dataset.category ||
            "";

        if (!category && categoryCard) {
            category =
                categoryCard.querySelector("p")?.textContent.trim() ||
                categoryCard.querySelector("h3")?.textContent.trim() ||
                "";
        }

        if (!category && seeAllButton) {
            category =
                seeAllButton
                    .closest(".homepage-category")
                    ?.querySelector(".category-header h2")
                    ?.textContent.trim() ||
                "";
        }

        if (!category) {
            console.warn("Category name could not be found.");
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        window.location.href =
            "/category-products/?category=" +
            encodeURIComponent(category);
    }, true);
}

setupHomepageCategoryNavigation();


// =====================================================
// INTERNAL LINK TRANSITIONS
// =====================================================

function setupLinkTransitions() {
    if (prefersReducedMotion) return;

    document.addEventListener("click", event => {
        const link = event.target.closest("a");

        if (!link) return;

        const href = link.getAttribute("href");

        if (
            !href ||
            href.startsWith("#") ||
            href.startsWith("mailto:") ||
            href.startsWith("tel:") ||
            href.startsWith("javascript:")
        ) {
            return;
        }

        if (
            link.target === "_blank" ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            link.hasAttribute("download")
        ) {
            return;
        }

        let targetURL;

        try {
            targetURL = new URL(href, window.location.href);
        } catch {
            return;
        }

        if (
            targetURL.origin !== window.location.origin ||
            targetURL.href === window.location.href
        ) {
            return;
        }

        event.preventDefault();

        document.documentElement.classList.add(
            "trs-page-exit"
        );

        setTimeout(() => {
            window.location.href = targetURL.href;
        }, 300);
    });
}

setupLinkTransitions();


// =====================================================
// PRODUCT CARD ANIMATION
// =====================================================

function setupProductCardAnimation() {
    if (prefersReducedMotion) return;

    document.addEventListener("click", event => {
        const card = event.target.closest(".product-card");

        if (!card) return;

        card.classList.add("trs-product-opening");

        document.documentElement.classList.add(
            "trs-product-transition"
        );

        setTimeout(() => {
            card.classList.remove("trs-product-opening");
        }, 450);
    }, true);
}

setupProductCardAnimation();


// =====================================================
// PAGE SHOW
// =====================================================

window.addEventListener("pageshow", () => {
    document.documentElement.classList.remove(
        "trs-page-exit",
        "trs-product-transition"
    );

    document.documentElement.classList.add(
        "trs-page-ready"
    );
});


// =====================================================
// CART BADGE
// =====================================================

function updateCartBadge() {
    let cart = [];

    try {
        cart = JSON.parse(
            localStorage.getItem("cart") || "[]"
        );

        if (!Array.isArray(cart)) cart = [];
    } catch {
        cart = [];
    }

    document
        .querySelectorAll("#cartCountBadge")
        .forEach(badge => {
            badge.innerText =
                cart.length > 99 ? "99+" : cart.length;

            badge.style.display =
                cart.length === 0 ? "none" : "flex";
        });
}

updateCartBadge();

window.addEventListener("cartUpdated", updateCartBadge);

window.addEventListener("storage", event => {
    if (event.key === "cart") {
        updateCartBadge();
    }
});


// =====================================================
// RESELLER HERO
// =====================================================

const resellerHero = document.getElementById(
    "resellerHero"
);

if (resellerHero) {
    onAuthStateChanged(auth, user => {
        resellerHero.style.display =
            user ? "none" : "block";
    });
}


// =====================================================
// ABOUT POPUP
// =====================================================

const aboutBtn = document.getElementById(
    "aboutFooterBtn"
);

const aboutPopup = document.getElementById(
    "aboutPopup"
);

const closeAbout = document.getElementById(
    "closeAboutPopup"
);

if (aboutBtn && aboutPopup) {
    aboutBtn.addEventListener("click", () => {
        aboutPopup.classList.add("show");
    });
}

if (closeAbout && aboutPopup) {
    closeAbout.addEventListener("click", () => {
        aboutPopup.classList.remove("show");
    });
}

if (aboutPopup) {
    aboutPopup.addEventListener("click", event => {
        if (event.target === aboutPopup) {
            aboutPopup.classList.remove("show");
        }
    });
}


// =====================================================
// MASTER WEBSITE LOGO
// =====================================================

const WEBSITE_LOGO_CACHE_KEY = "trs_website_logo_master_v1";
const FOOTER_LOGO_CACHE_KEY = "trs_website_footer_logo_master_v1";

function isSafeLogoSource(value) {
    if (typeof value !== "string") return false;
    const source = value.trim();
    return /^https?:\/\//i.test(source) ||
        /^data:image\/(png|jpeg|webp);base64,/i.test(source);
}

function getCachedLogo(key) {
    try {
        const value = localStorage.getItem(key);
        return isSafeLogoSource(value) ? value : null;
    } catch {
        return null;
    }
}

function saveCachedLogo(key, value) {
    try {
        if (isSafeLogoSource(value)) {
            localStorage.setItem(key, value.trim());
        } else {
            localStorage.removeItem(key);
        }
    } catch (error) {
        console.warn("Website logo cache unavailable:", error);
    }
}

function applyLogoToElements(imageId, fallbackId, source) {
    const image = document.getElementById(imageId);
    const fallback = document.getElementById(fallbackId);
    if (!image) return;

    const showFallback = () => {
        image.style.display = "none";
        image.removeAttribute("src");
        if (fallback) fallback.style.display = "inline-flex";
    };

    if (!isSafeLogoSource(source)) {
        showFallback();
        return;
    }

    image.onload = () => {
        image.style.display = "block";
        if (fallback) fallback.style.display = "none";
    };

    image.onerror = () => {
        showFallback();
        if (imageId === "websiteLogo") {
            try {
                localStorage.removeItem(WEBSITE_LOGO_CACHE_KEY);
            } catch {}
        } else {
            try {
                localStorage.removeItem(FOOTER_LOGO_CACHE_KEY);
            } catch {}
        }
        console.warn("Website logo could not be loaded:", imageId);
    };

    image.alt = imageId === "websiteLogo" ? "TRS Reseller" : "TRS Reseller";
    image.src = source.trim();
}

function applyWebsiteLogos(headerLogo, footerLogo) {
    applyLogoToElements("websiteLogo", "headerLogoFallback", headerLogo);
    applyLogoToElements("footerWebsiteLogo", "footerLogoFallback", footerLogo);
}

function loadWebsiteLogo() {
    const cachedHeader = getCachedLogo(WEBSITE_LOGO_CACHE_KEY);
    const cachedFooter = getCachedLogo(FOOTER_LOGO_CACHE_KEY);

    if (cachedHeader || cachedFooter) {
        applyWebsiteLogos(cachedHeader, cachedFooter);
    }

    getDoc(doc(db, "settings", "website"))
        .then(snapshot => {
            const data = snapshot.exists() ? snapshot.data() : {};
            const headerLogo = isSafeLogoSource(data.logo) ? data.logo.trim() : "";
            const footerLogo = isSafeLogoSource(data.footerLogo) ? data.footerLogo.trim() : "";

            saveCachedLogo(WEBSITE_LOGO_CACHE_KEY, headerLogo);
            saveCachedLogo(FOOTER_LOGO_CACHE_KEY, footerLogo);
            applyWebsiteLogos(headerLogo, footerLogo);

            console.log("Global Website Logos Synced");
        })
        .catch(error => {
            console.error("Global Website Logo Error:", error);
        });
}

window.addEventListener("trs:website-logo-updated", event => {
    const detail = event.detail || {};
    saveCachedLogo(WEBSITE_LOGO_CACHE_KEY, detail.logo || "");
    saveCachedLogo(FOOTER_LOGO_CACHE_KEY, detail.footerLogo || "");
    applyWebsiteLogos(detail.logo || "", detail.footerLogo || "");
});

window.addEventListener("storage", event => {
    if (event.key === WEBSITE_LOGO_CACHE_KEY || event.key === FOOTER_LOGO_CACHE_KEY) {
        applyWebsiteLogos(
            getCachedLogo(WEBSITE_LOGO_CACHE_KEY),
            getCachedLogo(FOOTER_LOGO_CACHE_KEY)
        );
    }
});

loadWebsiteLogo();

console.log("TRS Global Master Controller Ready");