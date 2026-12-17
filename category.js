import { db } from "./firebase.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const categoryGrid = document.getElementById("categoryGrid");
const categoryTotal = document.getElementById("categoryTotal");

const FALLBACK_IMAGE = "";
const IMAGE_FALLBACK_ICON = "fa-image";

function normalizeName(value) {
    return String(value ?? "").trim().toLocaleLowerCase();
}

function getCategoryName(category) {
    return String(
        category.name ||
        category.title ||
        category.categoryName ||
        "Category"
    ).trim();
}

function getCategoryImage(category) {
    const value =
        category.image ||
        category.imageUrl ||
        category.photo ||
        category.thumbnail ||
        "";

    if (typeof value !== "string") return "";

    const image = value.trim();
    if (!image) return "";

    // Allow normal hosted images and data URLs from the existing admin uploader.
    if (/^https?:\/\//i.test(image) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(image)) {
        return image;
    }

    return "";
}

function getCategoryOrder(category) {
    const value = Number(category.order ?? category.displayOrder ?? 0);
    return Number.isFinite(value) ? value : 0;
}

function getProductCategory(product) {
    return (
        product.category ||
        product.categoryName ||
        product.productCategory ||
        ""
    );
}

function renderLoading() {
    categoryGrid.innerHTML = `
        <div class="category-state-card">
            <span class="category-loader" aria-hidden="true"></span>
            <p>Loading categories...</p>
        </div>
    `;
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
        retry.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Try Again';
        retry.addEventListener("click", loadCategories);
        state.appendChild(retry);
    }

    categoryGrid.appendChild(state);
}

function createCategoryCard(category, productCount) {
    const name = getCategoryName(category);
    const imageUrl = getCategoryImage(category);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "category-circle-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("aria-label", `${name}, ${productCount} ${productCount === 1 ? "product" : "products"}`);

    const imageWrap = document.createElement("span");
    imageWrap.className = "category-circle-image-wrap";

    if (imageUrl) {
        const image = document.createElement("img");
        image.className = "category-circle-image";
        image.src = imageUrl;
        image.alt = name;
        image.loading = "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => {
            image.remove();
            const placeholder = document.createElement("span");
            placeholder.className = "category-circle-placeholder";
            placeholder.innerHTML = `<i class="fa-solid ${IMAGE_FALLBACK_ICON}" aria-hidden="true"></i>`;
            imageWrap.appendChild(placeholder);
        }, { once: true });
        imageWrap.appendChild(image);
    } else {
        const placeholder = document.createElement("span");
        placeholder.className = "category-circle-placeholder";
        placeholder.innerHTML = `<i class="fa-solid ${IMAGE_FALLBACK_ICON}" aria-hidden="true"></i>`;
        imageWrap.appendChild(placeholder);
    }

    const title = document.createElement("span");
    title.className = "category-circle-name";
    title.textContent = name;

    const count = document.createElement("span");
    count.className = "category-circle-count";
    count.textContent = `${productCount} ${productCount === 1 ? "Product" : "Products"}`;

    card.append(imageWrap, title, count);

    card.addEventListener("click", () => {
        const url = `category-products.html?category=${encodeURIComponent(name)}`;
        window.location.href = url;
    });

    return card;
}

async function loadCategories() {
    if (!categoryGrid) return;

    renderLoading();

    if (categoryTotal) {
        categoryTotal.textContent = "Loading categories...";
    }

    try {
        // Category data is essential; product counts are optional.
        const categorySnapshot = await getDocs(collection(db, "categories"));

        if (categorySnapshot.empty) {
            if (categoryTotal) categoryTotal.textContent = "0 categories";
            renderMessage("No Categories Yet", "Categories will appear here when they are available.");
            return;
        }

        const categories = categorySnapshot.docs
            .map(categoryDoc => ({
                id: categoryDoc.id,
                ...categoryDoc.data()
            }))
            .filter(category => getCategoryName(category))
            .sort((a, b) => {
                const orderDifference = getCategoryOrder(a) - getCategoryOrder(b);
                return orderDifference || getCategoryName(a).localeCompare(getCategoryName(b));
            });

        let productCounts = new Map();
        let countUnavailable = false;

        try {
            const productSnapshot = await getDocs(collection(db, "products"));

            productSnapshot.forEach(productDoc => {
                const key = normalizeName(getProductCategory(productDoc.data()));
                if (key) productCounts.set(key, (productCounts.get(key) || 0) + 1);
            });
        } catch (countError) {
            countUnavailable = true;
            console.warn("Category product counts unavailable:", countError);
        }

        const fragment = document.createDocumentFragment();

        categories.forEach(category => {
            const count = productCounts.get(normalizeName(getCategoryName(category))) || 0;
            fragment.appendChild(createCategoryCard(category, count));
        });

        categoryGrid.replaceChildren(fragment);

        if (categoryTotal) {
            categoryTotal.textContent = countUnavailable
                ? `${categories.length} categories`
                : `${categories.length} categories · Product counts shown`;
        }
    } catch (error) {
        console.error("Category loading error:", error);

        if (categoryTotal) {
            categoryTotal.textContent = "Unable to load categories";
        }

        renderMessage(
            "Could Not Load Categories",
            "Please check your internet connection and try again.",
            true
        );
    }
}

loadCategories();
