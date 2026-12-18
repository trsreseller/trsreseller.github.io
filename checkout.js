// =====================================================
// TRS RESELLER — CHECKOUT
// SKU + VARIANT SUPPORT
// DISTRICT + DELIVERY + PAYMENT
// SUPER RELIABLE CART DATA
// =====================================================

import { db, auth } from "./firebase.js";

import {
    collection,
    addDoc,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

import { signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { sendResellerNotification } from "./notification-service.js";
import { logAdminActivity } from "./admin-activity.js";


// =====================================================
// CART
// =====================================================

let cart = [];
try {
    const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
    cart = Array.isArray(savedCart)
        ? savedCart.filter(item => item && typeof item === "object")
        : [];
} catch (error) {
    console.warn("Invalid checkout cart data was reset:", error);
    try { localStorage.removeItem("cart"); } catch (_) {}
}


// =====================================================
// DISTRICTS
// =====================================================

const districts = [
    "Bagerhat",
    "Bandarban",
    "Barguna",
    "Barishal",
    "Bhola",
    "Bogura",
    "Brahmanbaria",
    "Chandpur",
    "Chattogram",
    "Chuadanga",
    "Cox's Bazar",
    "Cumilla",
    "Dhaka",
    "Dinajpur",
    "Faridpur",
    "Feni",
    "Gaibandha",
    "Gazipur",
    "Gopalganj",
    "Habiganj",
    "Jamalpur",
    "Jashore",
    "Jhalokati",
    "Jhenaidah",
    "Joypurhat",
    "Khagrachhari",
    "Khulna",
    "Kishoreganj",
    "Kurigram",
    "Kushtia",
    "Lakshmipur",
    "Lalmonirhat",
    "Madaripur",
    "Magura",
    "Manikganj",
    "Meherpur",
    "Moulvibazar",
    "Munshiganj",
    "Mymensingh",
    "Naogaon",
    "Narail",
    "Narayanganj",
    "Narsingdi",
    "Natore",
    "Netrokona",
    "Nilphamari",
    "Noakhali",
    "Pabna",
    "Panchagarh",
    "Patuakhali",
    "Pirojpur",
    "Rajbari",
    "Rajshahi",
    "Rangamati",
    "Rangpur",
    "Satkhira",
    "Shariatpur",
    "Sherpur",
    "Sirajganj",
    "Sunamganj",
    "Sylhet",
    "Tangail",
    "Thakurgaon"
];


// =====================================================
// DOM
// =====================================================

const checkoutProductsList =
    document.getElementById("checkoutProductsList");

const checkoutProductCount =
    document.getElementById("checkoutProductCount");

const checkoutProductsSubtotal =
    document.getElementById("checkoutProductsSubtotal");

const customerName =
    document.getElementById("customerName");

const customerPhone =
    document.getElementById("customerPhone");

const customerDistrict =
    document.getElementById("customerDistrict");

const districtSelector =
    document.getElementById("districtSelector");

const districtSelected =
    document.getElementById("districtSelected");

const districtSelectedText =
    document.getElementById("districtSelectedText");

const districtSearch =
    document.getElementById("districtSearch");

const districtList =
    document.getElementById("districtList");

const customerAddress =
    document.getElementById("customerAddress");

const deliveryArea =
    document.getElementById("deliveryArea");

const paymentMethodsContainer =
    document.getElementById("paymentMethodsContainer");

const placeOrderBtn =
    document.getElementById("placeOrderBtn");


// =====================================================
// FINANCIAL VARIABLES
// =====================================================

let productsSubtotal = 0;
let totalWholesale = 0;
let totalProfit = 0;
let deliveryCharge = 0;
let paymentCharge = 0;
let grandTotal = 0;


// =====================================================
// SAFE HTML
// =====================================================

function escapeHTML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// =====================================================
// MONEY
// =====================================================

function formatMoney(value) {

    const number =
        Number(value) || 0;

    return number.toLocaleString(
        "en-BD",
        {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }
    );

}


// =====================================================
// PRODUCT SOURCE
// =====================================================

function getProductSource(item) {

    return (
        item?.product ||
        item?.productData ||
        item?.productInfo ||
        item?.data ||
        {}
    );

}


// =====================================================
// FIRST VALID VALUE
// =====================================================

function firstValidValue(values) {

    for (const value of values) {

        if (
            value !== undefined &&
            value !== null &&
            String(value).trim() !== ""
        ) {

            return value;

        }

    }

    return "";

}


// =====================================================
// PRODUCT NAME
// =====================================================

function getProductName(item) {

    const product =
        getProductSource(item);

    return (
        firstValidValue([
            item?.name,
            item?.productName,
            item?.title,
            item?.productTitle,

            product?.name,
            product?.productName,
            product?.title,
            product?.productTitle
        ]) || "Product"
    );

}


// =====================================================
// PRODUCT SKU
// =====================================================

function getProductSKU(item) {

    const product =
        getProductSource(item);

    const sku =
        firstValidValue([

            // Current cart structure
            item?.sku,
            item?.SKU,

            // Alternative cart structures
            item?.productSku,
            item?.productSKU,
            item?.productCode,
            item?.code,

            // Nested product
            product?.sku,
            product?.SKU,
            product?.productSku,
            product?.productSKU,
            product?.productCode,
            product?.code

        ]);

    return sku || "N/A";

}


// =====================================================
// PRODUCT IMAGE
// =====================================================

function getProductImage(item) {

    const product =
        getProductSource(item);

    if (item?.image) {
        return item.image;
    }

    if (item?.imageUrl) {
        return item.imageUrl;
    }

    if (item?.productImage) {
        return item.productImage;
    }

    if (item?.productImageUrl) {
        return item.productImageUrl;
    }

    if (item?.thumbnail) {
        return item.thumbnail;
    }

    if (item?.photo) {
        return item.photo;
    }

    if (item?.img) {
        return item.img;
    }

    if (
        Array.isArray(product?.images) &&
        product.images.length > 0
    ) {
        return product.images[0];
    }

    return (
        product?.image ||
        product?.imageUrl ||
        ""
    );

}


// =====================================================
// QUANTITY
// =====================================================

function getProductQuantity(item) {

    const qty =
        Number(
            item?.qty ??
            item?.quantity ??
            1
        );

    return (
        Number.isFinite(qty) &&
        qty > 0
    )
        ? qty
        : 1;

}


// =====================================================
// SELLING PRICE
// =====================================================

function getSellingPrice(item) {

    return Number(
        item?.sellingPrice ??
        item?.resellerSellingPrice ??
        item?.salePrice ??
        item?.sellPrice ??
        0
    ) || 0;

}


// =====================================================
// WHOLESALE PRICE
// =====================================================

function getWholesalePrice(item) {

    return Number(
        item?.price ??
        item?.wholesalePrice ??
        item?.adminPrice ??
        item?.buyingPrice ??
        item?.costPrice ??
        0
    ) || 0;

}


// =====================================================
// VARIANT DATA
// =====================================================

function getVariantData(item) {

    const result = [];
    const seen = new Set();

    const product =
        getProductSource(item);


    function addVariant(
        title,
        value,
        extraPrice = 0
    ) {

        if (
            title === undefined ||
            title === null ||
            value === undefined ||
            value === null
        ) {
            return;
        }

        const cleanTitle =
            String(title).trim();

        const cleanValue =
            String(value).trim();

        if (
            !cleanTitle ||
            !cleanValue
        ) {
            return;
        }

        const key =
            (
                cleanTitle +
                "::" +
                cleanValue
            ).toLowerCase();

        if (seen.has(key)) {
            return;
        }

        seen.add(key);

        result.push({
            title: cleanTitle,
            value: cleanValue,
            extraPrice:
                Number(extraPrice) || 0
        });

    }


    // =================================================
    // CART VARIANTS
    // =================================================

    const variantArrays = [

        item?.variants,
        item?.selectedVariants,

        product?.variants,
        product?.selectedVariants

    ];

    variantArrays.forEach(
        array => {

            if (!Array.isArray(array)) {
                return;
            }

            array.forEach(
                variant => {

                    if (
                        variant === undefined ||
                        variant === null
                    ) {
                        return;
                    }


                    if (
                        typeof variant === "string" ||
                        typeof variant === "number"
                    ) {

                        addVariant(
                            "Variant",
                            variant
                        );

                        return;

                    }


                    if (
                        typeof variant !== "object"
                    ) {
                        return;
                    }


                    const title =
                        firstValidValue([

                            variant.title,
                            variant.label,
                            variant.name,
                            variant.option,
                            variant.optionName

                        ]) || "Variant";


                    const value =
                        firstValidValue([

                            variant.value,
                            variant.selectedValue,
                            variant.optionValue,
                            variant.selected,
                            variant.text

                        ]);


                    if (value) {

                        addVariant(
                            title,
                            value,
                            variant.extraPrice
                        );

                    }

                }
            );

        }
    );


    // =================================================
    // DIRECT SIZE
    // =================================================

    const size =
        firstValidValue([

            item?.selectedSize,
            item?.size,
            item?.productSize,
            item?.variantSize,

            product?.selectedSize,
            product?.size,
            product?.productSize,
            product?.variantSize

        ]);

    if (size) {

        addVariant(
            "Size",
            size
        );

    }


    // =================================================
    // DIRECT COLOR
    // =================================================

    const color =
        firstValidValue([

            item?.selectedColor,
            item?.color,
            item?.productColor,
            item?.variantColor,

            product?.selectedColor,
            product?.color,
            product?.productColor,
            product?.variantColor

        ]);

    if (color) {

        addVariant(
            "Color",
            color
        );

    }


    // =================================================
    // SINGLE VARIANT
    // =================================================

    const singleVariants = [

        item?.variant,
        item?.selectedVariant,
        item?.variantData,
        item?.variantDetails,

        product?.variant,
        product?.selectedVariant,
        product?.variantData,
        product?.variantDetails

    ];


    singleVariants.forEach(
        singleVariant => {

            if (!singleVariant) {
                return;
            }


            if (
                typeof singleVariant === "string" ||
                typeof singleVariant === "number"
            ) {

                addVariant(
                    "Variant",
                    singleVariant
                );

                return;

            }


            if (
                Array.isArray(singleVariant)
            ) {

                singleVariant.forEach(
                    variant => {

                        if (
                            typeof variant === "object" &&
                            variant !== null
                        ) {

                            addVariant(
                                variant.title ||
                                variant.label ||
                                variant.name ||
                                "Variant",

                                variant.value ??
                                variant.selectedValue ??
                                variant.optionValue,

                                variant.extraPrice
                            );

                        } else {

                            addVariant(
                                "Variant",
                                variant
                            );

                        }

                    }
                );

                return;

            }


            if (
                typeof singleVariant === "object"
            ) {

                addVariant(
                    "Size",
                    singleVariant.size ??
                    singleVariant.Size ??
                    singleVariant.selectedSize
                );

                addVariant(
                    "Color",
                    singleVariant.color ??
                    singleVariant.Color ??
                    singleVariant.selectedColor
                );

                addVariant(
                    "Material",
                    singleVariant.material ??
                    singleVariant.Material
                );

                addVariant(
                    "Style",
                    singleVariant.style ??
                    singleVariant.Style
                );

                addVariant(
                    "Design",
                    singleVariant.design ??
                    singleVariant.Design
                );


                if (
                    singleVariant.title &&
                    singleVariant.value
                ) {

                    addVariant(
                        singleVariant.title,
                        singleVariant.value,
                        singleVariant.extraPrice
                    );

                }

            }

        }
    );


    // =================================================
    // VARIANT NAME / TITLE / VALUE
    // =================================================

    const variantName =
        firstValidValue([

            item?.variantName,
            item?.variantTitle,
            item?.selectedVariantName,
            item?.selectedVariantTitle,

            product?.variantName,
            product?.variantTitle

        ]);

    if (variantName) {

        addVariant(
            "Variant",
            variantName
        );

    }


    const variantValue =
        firstValidValue([

            item?.variantValue,
            item?.optionValue,
            item?.selectedOption,

            product?.variantValue,
            product?.optionValue

        ]);

    if (
        variantValue &&
        result.length === 0
    ) {

        addVariant(
            "Variant",
            variantValue
        );

    }


    return result;

}


// =====================================================
// NORMALIZE CART
// =====================================================

function normalizeCart() {

    cart =
        cart.map(
            item => {

                if (
                    !item ||
                    typeof item !== "object"
                ) {
                    return item;
                }


                const sku =
                    getProductSKU(item);


                const variants =
                    getVariantData(item);


                return {

                    ...item,

                    sku:
                        sku !== "N/A"
                            ? sku
                            : (
                                item.sku ||
                                ""
                            ),

                    SKU:
                        sku !== "N/A"
                            ? sku
                            : (
                                item.SKU ||
                                ""
                            ),

                    variants:
                        variants.map(
                            variant => ({
                                title:
                                    variant.title,

                                label:
                                    variant.title,

                                value:
                                    variant.value,

                                extraPrice:
                                    variant.extraPrice
                            })
                        )

                };

            }
        );

}


// =====================================================
// RENDER DISTRICTS
// =====================================================

function renderDistricts() {

    if (
        !districtList
    ) {
        return;
    }


    districtList.innerHTML = "";


    districts.forEach(
        district => {

            const option =
                document.createElement("div");

            option.className =
                "district-option";

            option.dataset.value =
                district;

            option.textContent =
                district;

            districtList.appendChild(
                option
            );

        }
    );

}


// =====================================================
// DISTRICT SEARCH
// =====================================================

function filterDistricts() {

    if (
        !districtList
    ) {
        return;
    }


    const search =
        (
            districtSearch?.value ||
            ""
        )
        .trim()
        .toLowerCase();


    const options =
        districtList.querySelectorAll(
            ".district-option"
        );


    let found = false;


    options.forEach(
        option => {

            const name =
                option.textContent
                    .toLowerCase();


            const match =
                !search ||
                name.includes(search);


            option.style.display =
                match
                    ? ""
                    : "none";


            if (match) {
                found = true;
            }

        }
    );


    let noResult =
        districtList.querySelector(
            ".district-no-result"
        );


    if (!found) {

        if (!noResult) {

            noResult =
                document.createElement(
                    "div"
                );

            noResult.className =
                "district-no-result";

            noResult.textContent =
                "District not found.";

            districtList.appendChild(
                noResult
            );

        }

    } else {

        if (noResult) {
            noResult.remove();
        }

    }

}


// =====================================================
// SELECT DISTRICT
// =====================================================

function selectDistrict(value) {

    if (
        !customerDistrict
    ) {
        return;
    }


    customerDistrict.value =
        value;


    if (
        districtSelectedText
    ) {

        districtSelectedText.textContent =
            value;

        districtSelectedText.classList.remove(
            "district-placeholder"
        );

    }


    if (
        districtSelector
    ) {

        districtSelector.classList.remove(
            "open"
        );

    }


    document
        .querySelectorAll(
            ".district-option"
        )
        .forEach(
            option => {

                option.classList.toggle(
                    "selected",
                    option.dataset.value === value
                );

            }
        );


    calculateFinancialData();
    updateFinancialDisplay();
    updateTotals();

}


// =====================================================
// DISTRICT EVENTS
// =====================================================

if (
    districtSelected &&
    districtSelector
) {

    districtSelected.addEventListener(
        "click",
        () => {

            districtSelector.classList.toggle(
                "open"
            );


            if (
                districtSelector.classList.contains(
                    "open"
                )
            ) {

                setTimeout(
                    () => {
                        districtSearch?.focus();
                    },
                    50
                );

            }

        }
    );

}


if (
    districtSearch
) {

    districtSearch.addEventListener(
        "input",
        filterDistricts
    );

}


if (
    districtList
) {

    districtList.addEventListener(
        "click",
        event => {

            const option =
                event.target.closest(
                    ".district-option"
                );

            if (!option) {
                return;
            }

            selectDistrict(
                option.dataset.value
            );

        }
    );

}


document.addEventListener(
    "click",
    event => {

        if (
            districtSelector &&
            !districtSelector.contains(
                event.target
            )
        ) {

            districtSelector.classList.remove(
                "open"
            );

        }

    }
);


// =====================================================
// DELIVERY AREA
// =====================================================

function getDeliveryArea() {

    return (
        deliveryArea?.value ||
        ""
    ).trim();

}


// =====================================================
// DELIVERY CHARGE
// =====================================================

function calculateDeliveryCharge() {

    if (!getDeliveryArea()) return 0;

    const selectedOption = deliveryArea?.selectedOptions?.[0];

    return Number(
        selectedOption?.dataset?.charge ??
        selectedOption?.dataset?.insideDhaka ??
        0
    ) || 0;

}


// =====================================================
// PAYMENT METHOD
// =====================================================

function getSelectedPaymentMethod() {

    const selected =
        document.querySelector(
            'input[name="paymentMethod"]:checked, input[name="checkoutPaymentType"]:checked'
        );


    return selected || null;

}


// =====================================================
// FINANCIAL CALCULATION
// =====================================================

function calculateFinancialData() {

    productsSubtotal = 0;
    totalWholesale = 0;
    totalProfit = 0;


    cart.forEach(
        item => {

            const qty =
                getProductQuantity(item);


            const sellingPrice =
                getSellingPrice(item);


            const wholesalePrice =
                getWholesalePrice(item);


            const itemSellingTotal =
                sellingPrice * qty;


            const itemWholesaleTotal =
                wholesalePrice * qty;


            let itemProfit;


            if (
                item?.profit !== undefined &&
                item?.profit !== null &&
                item?.profit !== ""
            ) {

                itemProfit =
                    Number(item.profit) || 0;

            } else {

                itemProfit =
                    sellingPrice -
                    wholesalePrice;

            }


            if (
                !Number.isFinite(itemProfit) ||
                itemProfit < 0
            ) {

                itemProfit = 0;

            }


            productsSubtotal +=
                itemSellingTotal;


            totalWholesale +=
                itemWholesaleTotal;


            totalProfit +=
                itemProfit * qty;

        }
    );


    deliveryCharge =
        calculateDeliveryCharge();


    const selectedPayment =
        getSelectedPaymentMethod();


    paymentCharge =
        Number(
            selectedPayment?.dataset?.charge ||
            0
        ) || 0;


    grandTotal =
        productsSubtotal +
        deliveryCharge +
        paymentCharge;

}


// =====================================================
// RENDER CHECKOUT PRODUCTS
// =====================================================

function renderCheckoutProducts() {

    if (
        !checkoutProductsList
    ) {
        return;
    }


    if (
        cart.length === 0
    ) {

        checkoutProductsList.innerHTML = `
            <div class="checkout-products-empty">
                Your cart is empty.
            </div>
        `;


        if (checkoutProductCount) {
            checkoutProductCount.innerText =
                "0 Items";
        }


        return;

    }


    let html = "";


    cart.forEach(
        (item, index) => {

            const name =
                getProductName(item);


            const sku =
                getProductSKU(item);


            const image =
                getProductImage(item);


            const qty =
                getProductQuantity(item);


            const sellingPrice =
                getSellingPrice(item);


            const subtotal =
                sellingPrice * qty;


            const variants =
                getVariantData(item);


            html += `

                <div
                    class="checkout-product-item"
                    data-index="${index}"
                >

                    <div class="checkout-product-image">

                        ${
                            image
                                ? `
                                    <img
                                        src="${escapeHTML(image)}"
                                        alt="${escapeHTML(name)}"
                                    >
                                  `
                                : `
                                    <div class="checkout-product-image-placeholder">
                                        No Image
                                    </div>
                                  `
                        }

                    </div>


                    <div class="checkout-product-info">

                        <div class="checkout-product-name">
                            ${escapeHTML(name)}
                        </div>


                        <div class="checkout-product-sku">

                            SKU:
                            <span>
                                ${escapeHTML(sku)}
                            </span>

                        </div>


                        ${
                            variants.length > 0
                                ? `

                                    <div class="checkout-product-variants">

                                        ${variants.map(
                                            variant => {

                                                const extra =
                                                    Number(
                                                        variant.extraPrice
                                                    ) || 0;


                                                return `

                                                    <div class="checkout-product-variant">

                                                        <span class="checkout-product-variant-label">
                                                            ${escapeHTML(
                                                                variant.title
                                                            )}:
                                                        </span>

                                                        <strong>
                                                            ${escapeHTML(
                                                                variant.value
                                                            )}
                                                        </strong>

                                                        ${
                                                            extra > 0
                                                                ? `
                                                                    <small>
                                                                        (+৳${formatMoney(extra)})
                                                                    </small>
                                                                  `
                                                                : ""
                                                        }

                                                    </div>

                                                `;

                                            }
                                        ).join("")}

                                    </div>

                                  `
                                : `
                                    <div class="checkout-product-variants">
                                        <div class="checkout-product-variant">
                                            <span class="checkout-product-variant-label">
                                                Variant:
                                            </span>
                                            <strong>
                                                N/A
                                            </strong>
                                        </div>
                                    </div>
                                  `
                        }


                        <div class="checkout-product-meta">

                            <span class="checkout-product-meta-item">

                                Qty:
                                <strong>
                                    ${qty}
                                </strong>

                            </span>


                            <span class="checkout-product-meta-item">

                                Price:
                                <strong>
                                    ৳${formatMoney(
                                        sellingPrice
                                    )}
                                </strong>

                            </span>

                        </div>

                    </div>


                    <div class="checkout-product-subtotal">

                        <span class="checkout-product-subtotal-label">
                            Subtotal
                        </span>

                        <strong>
                            ৳${formatMoney(
                                subtotal
                            )}
                        </strong>

                    </div>

                </div>

            `;

        }
    );


    checkoutProductsList.innerHTML =
        html;


    if (
        checkoutProductCount
    ) {

        checkoutProductCount.innerText =
            `${cart.length} ${
                cart.length === 1
                    ? "Item"
                    : "Items"
            }`;

    }

}


// =====================================================
// UPDATE FINANCIAL DISPLAY
// =====================================================

function updateFinancialDisplay() {

    if (
        checkoutProductsSubtotal
    ) {

        checkoutProductsSubtotal.innerText =
            "৳" +
            formatMoney(
                productsSubtotal
            );

    }


    const productTotal =
        document.getElementById(
            "productTotal"
        );

    const yourProfit =
        document.getElementById(
            "yourProfit"
        );

    const deliveryTotal =
        document.getElementById(
            "deliveryTotal"
        );

    const checkoutTotal =
        document.getElementById(
            "checkoutTotal"
        );


    if (productTotal) {

        productTotal.innerText =
            "৳" +
            formatMoney(
                productsSubtotal
            );

    }


    if (yourProfit) {

        yourProfit.innerText =
            "৳" +
            formatMoney(
                totalProfit
            );

    }


    if (deliveryTotal) {

        deliveryTotal.innerText =
            "৳" +
            formatMoney(
                deliveryCharge
            );

    }


    if (checkoutTotal) {

        checkoutTotal.innerText =
            "৳" +
            formatMoney(
                grandTotal
            );

    }

}


// =====================================================
// UPDATE TOTALS
// =====================================================

function updateTotals() {

    updateFinancialDisplay();

}


// =====================================================
// CREATE ORDER DATA
// =====================================================

function createCommonOrderData() {

    const user =
        auth.currentUser;


    return {

        resellerId:
            user?.uid || "",

        resellerUID:
            user?.uid || "",

        uid:
            user?.uid || "",

        resellerEmail:
            user?.email || "",

        customerName:
            customerName?.value?.trim() || "",

        customerPhone:
            customerPhone?.value?.trim() || "",

        customerDistrict:
            customerDistrict?.value || "",

        customerAddress:
            customerAddress?.value?.trim() || "",

        deliveryArea:
            deliveryArea?.value || "",

        products:
            cart,

        productsSubtotal:
            productsSubtotal,

        wholesaleTotal:
            totalWholesale,

        totalProfit:
            totalProfit,

        profitTotal:
            totalProfit,

        resellerProfit:
            totalProfit,

        profit:
            totalProfit,

        deliveryCharge:
            deliveryCharge,

        paymentCharge:
            paymentCharge,

        grandTotal:
            grandTotal,

        paymentMethod:
            getSelectedPaymentMethod()?.value || "",

        paymentProvider:
            getSelectedPaymentMethod()?.dataset?.paymentName || "",

        paymentPageUrl:
            getSelectedPaymentMethod()?.dataset?.paymentPage || "",

        status:
            "Pending",

        createdAt:
            new Date()

    };

}


// =====================================================
// VALIDATE CHECKOUT
// =====================================================

function validateCheckout() {

    if (
        cart.length === 0
    ) {

        alert(
            "Your cart is empty."
        );

        return false;

    }


    if (
        !customerName?.value?.trim()
    ) {

        alert(
            "Please enter customer name."
        );

        customerName?.focus();

        return false;

    }


    if (
        !customerPhone?.value?.trim()
    ) {

        alert(
            "Please enter customer phone number."
        );

        customerPhone?.focus();

        return false;

    }


    const normalizedPhone = customerPhone.value.replace(/[\s-]/g, "");
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(normalizedPhone)) {
        alert("Please enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX).");
        customerPhone.focus();
        return false;
    }


    const invalidCartItem = cart.find(item => {
        const qty = Number(item?.qty ?? item?.quantity ?? 1);
        const selling = Number(item?.sellingPrice ?? item?.resellerSellingPrice ?? item?.salePrice ?? item?.sellPrice);
        const wholesale = Number(item?.price ?? item?.wholesalePrice ?? item?.adminPrice ?? item?.buyingPrice ?? item?.costPrice ?? 0);
        return !Number.isInteger(qty) || qty < 1 ||
            !Number.isFinite(selling) || selling <= 0 ||
            !Number.isFinite(wholesale) || wholesale < 0;
    });

    if (invalidCartItem) {
        alert("একটি পণ্যের দাম বা quantity সঠিক নয়। Cart থেকে পণ্যটি আবার যোগ করুন।");
        return false;
    }


    if (
        !customerDistrict?.value
    ) {

        alert(
            "Please select your district."
        );

        districtSelected?.click();

        return false;

    }


    if (
        !customerAddress?.value?.trim()
    ) {

        alert(
            "Please enter customer address."
        );

        customerAddress?.focus();

        return false;

    }


    if (!getDeliveryArea()) {
        alert("Please select a delivery area.");
        deliveryArea?.focus();
        return false;
    }


    const selectedPayment = getSelectedPaymentMethod();
    if (selectedPayment && !["COD", "DELIVERY_ADVANCE", "FULL_ADVANCE"].includes(selectedPayment.value)) {
        alert("Please select a valid payment method.");
        return false;
    }

    if (
        !getSelectedPaymentMethod()
    ) {

        alert(
            "Please select a payment method."
        );

        return false;

    }


    return true;

}


// =====================================================
// PLACE ORDER
// =====================================================

if (
    placeOrderBtn
) {

    placeOrderBtn.addEventListener(
        "click",
        async () => {

            if (
                placeOrderBtn.disabled
            ) {
                return;
            }


            if (
                !validateCheckout()
            ) {
                return;
            }


            calculateFinancialData();

            updateFinancialDisplay();


            placeOrderBtn.disabled =
                true;


            const originalText =
                placeOrderBtn.innerHTML;


            placeOrderBtn.innerHTML =
                "Placing Order...";


            try {

                const user = auth.currentUser;
                if (!user) {
                    try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
                    window.location.href = "/reseller-login/";
                    return;
                }

                const resellerSnapshot = await getDoc(doc(db, "resellers", user.uid));
                if (!resellerSnapshot.exists()) {
                    await signOut(auth);
                    try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
                    alert("Reseller profile পাওয়া যায়নি। Support-এর সঙ্গে যোগাযোগ করুন।");
                    window.location.href = "/reseller-login/";
                    return;
                }

                const resellerStatus = String(resellerSnapshot.data().status || "").trim().toLowerCase();
                if (resellerStatus !== "approved") {
                    await signOut(auth);
                    try { localStorage.removeItem("resellerLoggedIn"); } catch (_) {}
                    alert("আপনার reseller account বর্তমানে active/approved নয়।");
                    window.location.href = "/reseller-login/";
                    return;
                }

                const orderData = createCommonOrderData();
                const selectedPayment = getSelectedPaymentMethod();
                const paymentType = String(selectedPayment?.value || "COD").toUpperCase();

                if (paymentType === "COD") {
                    const orderRef = await addDoc(collection(db, "orders"), {
                        ...orderData,
                        paymentMethod: "COD",
                        paymentProvider: "Cash on Delivery"
                    });

                    await logAdminActivity({
                        category: "order",
                        action: "created",
                        description: "New COD order placed: #" + orderRef.id,
                        relatedId: orderRef.id
                    });
                    console.log("✅ COD Order Created:", orderRef.id);
                    await sendResellerNotification({
                        uid: user.uid,
                        title: "আপনার অর্ডার সফলভাবে Place হয়েছে",
                        message: "আপনার অর্ডার #" + orderRef.id + " সফলভাবে Place হয়েছে। অর্ডারটি বর্তমানে Pending অবস্থায় রয়েছে। পরবর্তী Status পরিবর্তন হলে আপনাকে জানানো হবে।",
                        type: "order_placed",
                        relatedId: orderRef.id
                    });
                    try { localStorage.removeItem("cart"); } catch (storageError) {
                        console.warn("Order created but cart could not be cleared:", storageError);
                    }
                    alert("✅ Order Placed Successfully!");
                    window.location.href = "/my-orders/";
                    return;
                }

                const paymentPage = String(selectedPayment?.dataset?.paymentPage || "").trim();
                if (!paymentPage) {
                    throw new Error("এই payment method-এর payment page Admin Settings-এ সেট করা নেই।");
                }

                const paymentUrl = new URL(paymentPage, window.location.origin);
                if (paymentUrl.origin !== window.location.origin) {
                    throw new Error("Payment page অবশ্যই এই website-এর same domain-এ হতে হবে।");
                }

                const paymentAmount = paymentType === "DELIVERY_ADVANCE"
                    ? Math.round((deliveryCharge + paymentCharge) * 100) / 100
                    : Math.round(grandTotal * 100) / 100;

                if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
                    throw new Error("Advance payment amount সঠিক নয়। Delivery area ও payment settings পরীক্ষা করুন।");
                }

                const pendingOrder = {
                    ...orderData,
                    uid: user.uid,
                    resellerId: user.uid,
                    resellerUID: user.uid,
                    resellerEmail: user.email || "",
                    paymentType,
                    paymentAmount,
                    productTotal: productsSubtotal,
                    totalAmount: grandTotal,
                    customerTotal: grandTotal,
                    totalProfit,
                    profitTotal: totalProfit,
                    resellerProfit: totalProfit
                };

                localStorage.setItem("pendingPaymentOrder", JSON.stringify(pendingOrder));
                paymentUrl.searchParams.set("amount", paymentAmount.toFixed(2));
                window.location.href = paymentUrl.href;
                return;

            } catch (error) {

                console.error(
                    "❌ Order Error:",
                    error
                );


                alert(
                    "Unable to place order. Please try again."
                );


                placeOrderBtn.disabled =
                    false;


                placeOrderBtn.innerHTML =
                    originalText;

            }

        }
    );

}


// =====================================================
// SETTINGS
// =====================================================

async function loadSettings() {
    let settingsLoaded = false;

    try {
        const settingsRef = doc(db, "settings", "deliveryPayment");
        const snapshot = await getDoc(settingsRef);
        if (!snapshot.exists()) throw new Error("Delivery & Payment settings document was not found.");

        const data = snapshot.data() || {};

        if (deliveryArea) {
            deliveryArea.innerHTML = "";
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = "Select Delivery Area";
            deliveryArea.appendChild(placeholder);

            const areas = Array.isArray(data.deliveryAreas) ? data.deliveryAreas : [];
            areas.filter(area => area && String(area.name || area.title || "").trim()).forEach(area => {
                const name = String(area.name || area.title).trim();
                const charge = Number(area.charge);
                if (!Number.isFinite(charge) || charge < 0) return;
                const option = document.createElement("option");
                option.value = name;
                option.textContent = name;
                option.dataset.charge = String(charge);
                deliveryArea.appendChild(option);
            });

            if (deliveryArea.options.length === 1) {
                const unavailable = document.createElement("option");
                unavailable.disabled = true;
                unavailable.textContent = "No delivery areas configured";
                deliveryArea.appendChild(unavailable);
            }
        }

        if (paymentMethodsContainer) {
            paymentMethodsContainer.innerHTML = "";

            if (data.codEnabled !== false) {
                const label = document.createElement("label");
                label.className = "checkout-payment-option";
                const input = document.createElement("input");
                input.type = "radio";
                input.name = "checkoutPaymentType";
                input.value = "COD";
                const span = document.createElement("span");
                span.textContent = "Cash on Delivery";
                label.append(input, span);
                paymentMethodsContainer.appendChild(label);
            }

            const methods = Array.isArray(data.paymentMethods) ? data.paymentMethods : [];
            methods.forEach(method => {
                if (!method || method.active === false) return;
                const pageUrl = String(method.pageUrl || "").trim();
                if (!pageUrl) {
                    console.warn("Checkout payment method skipped: payment page URL is missing.", method.name);
                    return;
                }

                const options = Array.isArray(method.options) ? method.options : [];
                options.forEach(optionType => {
                    if (optionType !== "delivery" && optionType !== "full") return;
                    const input = document.createElement("input");
                    input.type = "radio";
                    input.name = "checkoutPaymentType";
                    input.value = optionType === "delivery" ? "DELIVERY_ADVANCE" : "FULL_ADVANCE";
                    input.dataset.paymentName = String(method.name || "");
                    input.dataset.paymentPage = pageUrl;
                    input.dataset.paymentLogo = String(method.logo || "");

                    const span = document.createElement("span");
                    span.textContent = (optionType === "delivery"
                        ? "Pay Delivery Charge in Advance"
                        : "Full Payment in Advance") + (method.name ? " — " + method.name : "");
                    const label = document.createElement("label");
                    label.className = "checkout-payment-option";
                    label.append(input, span);
                    paymentMethodsContainer.appendChild(label);
                });
            });

            if (!paymentMethodsContainer.querySelector('input[type="radio"]')) {
                const message = document.createElement("p");
                message.textContent = "No payment method is currently available. Please contact support.";
                message.className = "checkout-payment-empty";
                paymentMethodsContainer.appendChild(message);
            }
        }

        settingsLoaded = true;
    } catch (error) {
        console.error("Checkout settings load failed:", error);
        if (deliveryArea) {
            deliveryArea.innerHTML = "";
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = "Delivery settings unavailable — refresh or contact support";
            deliveryArea.appendChild(placeholder);
        }
        if (paymentMethodsContainer) {
            paymentMethodsContainer.innerHTML = "";
            const message = document.createElement("p");
            message.className = "checkout-payment-empty";
            message.textContent = "Payment settings could not be loaded. Please refresh or contact support.";
            paymentMethodsContainer.appendChild(message);
        }
    } finally {
        calculateFinancialData();
        updateFinancialDisplay();
        if (placeOrderBtn) placeOrderBtn.disabled = !settingsLoaded;
    }
}


// =====================================================
// DELIVERY AREA CHANGE
// =====================================================

if (
    deliveryArea
) {

    deliveryArea.addEventListener(
        "change",
        () => {

            calculateFinancialData();

            updateFinancialDisplay();

            updateTotals();

        }
    );

}


// =====================================================
// PAYMENT CHANGE
// =====================================================

document.addEventListener(
    "change",
    event => {

        if (
            event.target.matches(
                'input[name="paymentMethod"], input[name="checkoutPaymentType"]'
            )
        ) {

            calculateFinancialData();

            updateFinancialDisplay();

            updateTotals();

        }

    }
);


// =====================================================
// INITIALIZE
// =====================================================

normalizeCart();

try {
    localStorage.setItem("cart", JSON.stringify(cart));
} catch (error) {
    console.error("Checkout cart could not be saved:", error);
}

renderDistricts();

calculateFinancialData();

renderCheckoutProducts();

updateFinancialDisplay();

updateTotals();

loadSettings();


console.log(
    "✅ TRS Reseller Checkout Loaded — SKU + VARIANT FIXED"
);