import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const categoryGrid = document.getElementById("categoryGrid");
const categoryTotal = document.getElementById("categoryTotal");
const IMAGE_FALLBACK_ICON = "fa-image";

function normalizeName(value) {
    return String(value ?? "").trim().toLocaleLowerCase();
}

function getCategoryName(category) {
    return String(category.name || category.title || category.categoryName || "").trim();
}

function getCategoryImage(category) {
    const value = category.image || category.imageUrl || category.photo || category.thumbnail || "";
    if (typeof value !== "string") return "";
    const image = value.trim();
    return /^https?:\/\//i.test(image) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(image) ? image : "";
}

function getCategoryOrder(category) {
    const value = Number(category.order ?? category.displayOrder ?? 0);
    return Number.isFinite(value) ? value : 0;
}

function getProductCategory(product) {
    return product.category || product.categoryName || product.productCategory || "";
}

function renderLoading() {
    categoryGrid.replaceChildren();
    const state = document.createElement("div");
    state.className = "category-state-card";
    const spinner = document.createElement("span");
    spinner.className = "category-loader";
    spinner.setAttribute("aria-hidden", "true");
    const message = document.createElement("p");
    message.textContent = "Loading categories...";
    state.append(spinner, message);
    categoryGrid.appendChild(state);
}

function renderMessage(title, message, canRetry = false) {
    categoryGrid.replaceChildren();
    const state = document.createElement("div");
    state.className = "category-state-card";
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-layer-group";
    icon.setAttribute("aria-hidden", "true");
    const heading = document.createElement("strong");
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = message;
    state.append(icon, heading, description);

    if (canRetry) {
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "category-retry-btn";
        retry.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Try Again';
        retry.addEventListener("click", loadCategories);
        state.appendChild(retry);
    }
    categoryGrid.appendChild(state);
}

function addImagePlaceholder(imageWrap) {
    const placeholder = document.createElement("span");
    placeholder.className = "category-circle-placeholder";
    const icon = document.createElement("i");
    icon.className = `fa-solid ${IMAGE_FALLBACK_ICON}`;
    icon.setAttribute("aria-hidden", "true");
    placeholder.appendChild(icon);
    imageWrap.replaceChildren(placeholder);
}

function createCategoryCard(category, productCount) {
    const name = getCategoryName(category);
    const imageUrl = getCategoryImage(category);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "category-circle-card";
    card.setAttribute("aria-label", productCount === null ? name : `${name}, ${productCount} products`);

    const imageWrap = document.createElement("span");
    imageWrap.className = "category-circle-image-wrap";
    if (imageUrl) {
        const image = document.createElement("img");
        image.className = "category-circle-image";
        image.src = imageUrl;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => addImagePlaceholder(imageWrap), { once: true });
        imageWrap.appendChild(image);
    } else {
        addImagePlaceholder(imageWrap);
    }

    const title = document.createElement("span");
    title.className = "category-circle-name";
    title.textContent = name;

    const count = document.createElement("span");
    count.className = "category-circle-count";
    count.textContent = productCount === null
        ? "Browse Products"
        : `${productCount} ${productCount === 1 ? "Product" : "Products"}`;

    card.append(imageWrap, title, count);
    card.addEventListener("click", () => {
        window.location.href = `category-products.html?category=${encodeURIComponent(name)}`;
    });
    return card;
}

async function loadCategories() {
    if (!categoryGrid) return;
    renderLoading();
    if (categoryTotal) categoryTotal.textContent = "Loading categories...";

    try {
        const categorySnapshot = await getDocs(collection(db, "categories"));
        const categories = categorySnapshot.docs
            .map(categoryDoc => ({ id: categoryDoc.id, ...categoryDoc.data() }))
            .filter(category => getCategoryName(category))
            .sort((a, b) => getCategoryOrder(a) - getCategoryOrder(b) ||
                getCategoryName(a).localeCompare(getCategoryName(b)));

        if (!categories.length) {
            if (categoryTotal) categoryTotal.textContent = "0 categories";
            renderMessage("No Categories Yet", "Categories will appear here when they are available.");
            return;
        }

        let productCounts = new Map();
        let countsAvailable = true;
        try {
            const productSnapshot = await getDocs(collection(db, "products"));
            productSnapshot.forEach(productDoc => {
                const key = normalizeName(getProductCategory(productDoc.data()));
                if (key) productCounts.set(key, (productCounts.get(key) || 0) + 1);
            });
        } catch (countError) {
            countsAvailable = false;
            console.warn("Category product counts unavailable:", countError);
        }

        const fragment = document.createDocumentFragment();
        categories.forEach(category => {
            const count = countsAvailable
                ? (productCounts.get(normalizeName(getCategoryName(category))) || 0)
                : null;
            fragment.appendChild(createCategoryCard(category, count));
        });
        categoryGrid.replaceChildren(fragment);
        if (categoryTotal) categoryTotal.textContent = `${categories.length} ${categories.length === 1 ? "category" : "categories"}`;
    } catch (error) {
        console.error("Category loading error:", error);
        if (categoryTotal) categoryTotal.textContent = "Unable to load categories";
        renderMessage("Could Not Load Categories", "Please check your internet connection and try again.", true);
    }
}

loadCategories();
