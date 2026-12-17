import { db } from "./firebase.js";

import {
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { requireAdminAccess } from "./admin-guard.js";

if (!(await requireAdminAccess())) {
  throw new Error("Admin access required.");
}


console.log("✅ Delivery & Payment Settings Loaded");


const settingsRef =
    doc(db, "settings", "deliveryPayment");


// ==============================
// ELEMENTS
// ==============================

const deliveryAreaInput =
    document.getElementById("deliveryAreaInput");

const deliveryChargeInput =
    document.getElementById("deliveryChargeInput");

const addDeliveryBtn =
    document.getElementById("addDeliveryBtn");

const deliveryList =
    document.getElementById("deliveryList");


const codToggle =
    document.getElementById("codToggle");

const codStatus =
    document.getElementById("codStatus");


const paymentMethodInput =
    document.getElementById("paymentMethodInput");

const addPaymentBtn =
    document.getElementById("addPaymentBtn");

const paymentForm =
    document.getElementById("paymentForm");

const paymentNameInput =
    document.getElementById("paymentNameInput");

const paymentLogoInput =
    document.getElementById("paymentLogoInput");

const paymentPageInput =
    document.getElementById("paymentPageInput");

const deliveryAdvanceOption =
    document.getElementById("deliveryAdvanceOption");

const fullPaymentOption =
    document.getElementById("fullPaymentOption");

const savePaymentBtn =
    document.getElementById("savePaymentBtn");

const cancelPaymentBtn =
    document.getElementById("cancelPaymentBtn");

const paymentList =
    document.getElementById("paymentList");


// ==============================
// DATA
// ==============================

let deliveryAreas = [];

let paymentMethods = [];

let codEnabled = true;

let editingPaymentIndex = -1;
let editingDeliveryIndex = -1;


// ==============================
// LOAD SETTINGS
// ==============================

async function loadSettings() {

    try {

        const snapshot =
            await getDoc(settingsRef);


        if (snapshot.exists()) {

            const data =
                snapshot.data();


            deliveryAreas = Array.isArray(data.deliveryAreas)
                ? data.deliveryAreas.map((item, index) => ({id:String(item?.id || "area-"+index),name:String(item?.name || item?.title || "").trim(),charge:Math.max(0,Number(item?.charge)||0)})).filter(item=>item.name)
                : [];


            paymentMethods = Array.isArray(data.paymentMethods)
                ? data.paymentMethods.map((item,index)=>({id:String(item?.id||"payment-"+index),name:String(item?.name||"").trim(),logo:String(item?.logo||""),pageUrl:String(item?.pageUrl||""),options:Array.isArray(item?.options)?item.options.filter(option=>["delivery","full"].includes(option)):[],active:item?.active!==false})).filter(item=>item.name)
                : [];


            codEnabled =
                data.codEnabled !== false;

        }


        updateCODUI();

        renderDeliveryAreas();

        renderPaymentMethods();


    } catch (error) {

        console.error("Settings Load Error:", error);
        deliveryList.innerHTML = '<div class="empty-message">Settings load করা যায়নি। Internet বা Admin permission পরীক্ষা করে Refresh করুন।</div>';
        paymentList.innerHTML = '<div class="empty-message">Payment settings load করা যায়নি। Refresh করে আবার চেষ্টা করুন।</div>';
        alert("Delivery & Payment settings load করা যায়নি। আবার Refresh করে চেষ্টা করুন।");

    }

}


// ==============================
// SAVE SETTINGS
// ==============================

async function saveSettings() {

    await setDoc(
        settingsRef,
        {

            deliveryAreas:
                deliveryAreas,

            paymentMethods:
                paymentMethods,

            codEnabled:
                codEnabled

        },
        {
            merge: true
        }
    );


    console.log(
        "✅ Settings Saved"
    );

}


// ==============================
// COD TOGGLE
// ==============================

if (codToggle) {

    codToggle.addEventListener(
        "change",
        async () => {

            const oldValue =
                codEnabled;


            codEnabled =
                codToggle.checked;


            updateCODUI();


            try {

                codToggle.disabled =
                    true;

                await saveSettings();


            } catch (error) {

                codEnabled =
                    oldValue;

                codToggle.checked =
                    oldValue;

                updateCODUI();

                alert(
                    "Cash on Delivery setting save করা যায়নি।"
                );

            } finally {

                codToggle.disabled =
                    false;

            }

        }
    );

}


// ==============================
// UPDATE COD UI
// ==============================

function updateCODUI() {

    if (!codToggle)
        return;


    codToggle.checked =
        codEnabled;


    if (!codStatus)
        return;


    if (codEnabled) {

        codStatus.innerText =
            "ON";

        codStatus.className =
            "status-badge status-on";

    } else {

        codStatus.innerText =
            "OFF";

        codStatus.className =
            "status-badge status-off";

    }

}


// ==============================
// ADD DELIVERY AREA
// ==============================

if (addDeliveryBtn) {

    addDeliveryBtn.addEventListener(
        "click",
        async () => {

            const area =
                deliveryAreaInput.value.trim();


            const charge = deliveryChargeInput.value.trim() === "" ? NaN : Number(deliveryChargeInput.value);


            if (!area) {

                alert(
                    "Delivery area name দিন।"
                );

                return;

            }


            if (
                isNaN(charge) ||
                charge < 0
            ) {

                alert(
                    "সঠিক delivery charge দিন।"
                );

                return;

            }


            const exists = deliveryAreas.some((item,index)=>index!==editingDeliveryIndex && String(item.name||"").trim().toLowerCase()===area.toLowerCase());


            if (exists) {

                alert(
                    "এই delivery area আগে থেকেই আছে।"
                );

                return;

            }


            const previousAreas = [...deliveryAreas];
            const newArea = {id:editingDeliveryIndex>=0?deliveryAreas[editingDeliveryIndex].id:Date.now().toString(),name:area,charge};
            if(editingDeliveryIndex>=0) deliveryAreas[editingDeliveryIndex]=newArea;
            else deliveryAreas.push(newArea);


            try {

                addDeliveryBtn.disabled =
                    true;

                await saveSettings();


                deliveryAreaInput.value = "";
                deliveryChargeInput.value = "";
                editingDeliveryIndex = -1;
                addDeliveryBtn.innerHTML = '<i class="fas fa-plus"></i> Add Area';
                renderDeliveryAreas();


            } catch (error) {

                deliveryAreas = previousAreas;
                renderDeliveryAreas();
                alert("Delivery area save করা যায়নি। আবার চেষ্টা করুন।");

            } finally {

                addDeliveryBtn.disabled =
                    false;

            }

        }
    );

}


// ==============================
// RENDER DELIVERY AREAS
// ==============================

function renderDeliveryAreas() {

    if (!deliveryList)
        return;


    if (
        deliveryAreas.length === 0
    ) {

        deliveryList.innerHTML = `

            <div class="empty-message">
                No delivery areas added yet.
            </div>

        `;

        return;

    }


    deliveryList.innerHTML =
        deliveryAreas.map(
            (item, index) => `

                <div class="settings-item">

                    <div class="settings-item-info">

                        <div class="settings-item-name">

                            ${escapeHTML(item.name)}

                        </div>

                        <div class="settings-item-price">

                            Delivery Charge:
                            ৳${Number(item.charge).toFixed(0)}

                        </div>

                    </div>


                    <div class="settings-item-actions">
                        <button type="button" class="edit-btn" aria-label="Edit delivery area" onclick="editDeliveryArea(${index})"><i class="fas fa-pen"></i></button>
                        <button type="button" class="delete-btn" aria-label="Delete delivery area" onclick="deleteDeliveryArea(${index})">

                            <i class="fas fa-trash"></i>

                        </button>

                    </div>

                </div>

            `
        ).join("");

}


// ==============================
// DELETE DELIVERY AREA
// ==============================

window.editDeliveryArea = function(index) {
    const item=deliveryAreas[index]; if(!item)return;
    editingDeliveryIndex=index;
    deliveryAreaInput.value=item.name;
    deliveryChargeInput.value=String(item.charge);
    addDeliveryBtn.innerHTML='<i class="fas fa-save"></i> Update Area';
    deliveryAreaInput.scrollIntoView({behavior:"smooth",block:"center"});
    deliveryAreaInput.focus();
};

window.deleteDeliveryArea =
async function(index) {

    if (
        !confirm(
            "এই delivery area delete করতে চান?"
        )
    ) {

        return;

    }


    const oldData =
        [...deliveryAreas];


    deliveryAreas.splice(
        index,
        1
    );


    try {

        await saveSettings();

        renderDeliveryAreas();


    } catch (error) {

        deliveryAreas =
            oldData;

        renderDeliveryAreas();

        alert(
            "Delete করা যায়নি।"
        );

    }

};


// ==============================
// OPEN PAYMENT FORM
// ==============================

if (addPaymentBtn) {

    addPaymentBtn.addEventListener(
        "click",
        () => {

            editingPaymentIndex =
                -1;


            paymentForm.classList.add(
                "show"
            );


            paymentNameInput.value =
                paymentMethodInput.value.trim();


            paymentLogoInput.value =
                "";

            paymentPageInput.value =
                "";


            paymentMethodInput.value =
                "";


            deliveryAdvanceOption.checked =
                true;

            fullPaymentOption.checked =
                true;

        }
    );

}


// ==============================
// SAVE PAYMENT METHOD
// ==============================

if (savePaymentBtn) {

    savePaymentBtn.addEventListener(
        "click",
        async () => {

            const name =
                paymentNameInput.value.trim();


            const logo =
                paymentLogoInput.value.trim();


            const page =
                paymentPageInput.value.trim();


            if (!name) {

                alert(
                    "Payment method name দিন।"
                );

                return;

            }


            if (logo && !isValidHttpUrl(logo)) {
                alert("সঠিক Logo URL দিন (http:// অথবা https://)।");
                return;
            }

            if (!isValidPaymentPage(page)) {
                alert("সঠিক Payment Page URL দিন। উদাহরণ: bkash-payment.html অথবা https://example.com/pay");
                return;
            }


            const options = [];


            if (
                deliveryAdvanceOption.checked
            ) {

                options.push(
                    "delivery"
                );

            }


            if (
                fullPaymentOption.checked
            ) {

                options.push(
                    "full"
                );

            }


            if (
                options.length === 0
            ) {

                alert(
                    "কমপক্ষে একটি Payment Type select করুন।"
                );

                return;

            }


            const duplicate=paymentMethods.some((item,index)=>index!==editingPaymentIndex && String(item.name||"").trim().toLowerCase()===name.toLowerCase());
            if(duplicate){alert("এই Payment Method আগে থেকেই আছে।");return;}
            const oldData=[...paymentMethods];


            const paymentData = {

                id:
                    editingPaymentIndex >= 0
                        ? paymentMethods[
                            editingPaymentIndex
                        ].id
                        : Date.now().toString(),

                name:
                    name,

                logo:
                    logo,

                pageUrl:
                    page,

                options:
                    options,

                active:
                    editingPaymentIndex >= 0
                        ? paymentMethods[
                            editingPaymentIndex
                        ].active !== false
                        : true

            };


            if (
                editingPaymentIndex >= 0
            ) {

                paymentMethods[
                    editingPaymentIndex
                ] =
                    paymentData;

            } else {

                paymentMethods.push(
                    paymentData
                );

            }


            try {

                savePaymentBtn.disabled =
                    true;

                savePaymentBtn.innerText =
                    "Saving...";


                await saveSettings();


                paymentForm.classList.remove(
                    "show"
                );


                paymentNameInput.value =
                    "";

                paymentLogoInput.value =
                    "";

                paymentPageInput.value =
                    "";


                deliveryAdvanceOption.checked =
                    false;

                fullPaymentOption.checked =
                    false;


                editingPaymentIndex =
                    -1;


                renderPaymentMethods();


                alert(
                    "Payment method saved successfully."
                );


            } catch (error) {

                paymentMethods =
                    oldData;


                console.error(
                    error
                );


                alert(
                    "Payment method save করা যায়নি।"
                );

            } finally {

                savePaymentBtn.disabled =
                    false;

                savePaymentBtn.innerText =
                    "Save Payment Method";

            }

        }
    );

}


// ==============================
// CANCEL PAYMENT FORM
// ==============================

if (cancelPaymentBtn) {

    cancelPaymentBtn.addEventListener(
        "click",
        () => {

            paymentForm.classList.remove("show");
            editingPaymentIndex = -1;
            savePaymentBtn.innerText = "Save Payment Method";
            paymentNameInput.value = "";
            paymentLogoInput.value = "";
            paymentPageInput.value = "";
            deliveryAdvanceOption.checked = false;
            fullPaymentOption.checked = false;

        }
    );

}


// ==============================
// RENDER PAYMENT METHODS
// ==============================

function renderPaymentMethods() {

    if (!paymentList)
        return;


    if (
        paymentMethods.length === 0
    ) {

        paymentList.innerHTML = `

            <div class="empty-message">

                No payment methods added yet.

            </div>

        `;

        return;

    }


    paymentList.innerHTML =
        paymentMethods.map(
            (item, index) => `

                <div class="payment-method">

                    <div class="payment-header">

                        <div class="payment-header-left">

                            <img
                                class="payment-logo-preview"
                                src="${escapeAttribute(item.logo || "")}"
                                alt="${escapeAttribute(item.name)}"
                                onerror="this.style.display='none'"
                            >

                            <div>

                                <div class="payment-name">

                                    ${escapeHTML(item.name)}

                                </div>


                                <div style="margin-top:6px;">

                                    ${
                                        item.active !== false
                                            ? `
                                                <span class="active-badge">
                                                    Active
                                                </span>
                                            `
                                            : `
                                                <span class="inactive-badge">
                                                    Inactive
                                                </span>
                                            `
                                    }

                                </div>

                            </div>

                        </div>


                        <div class="payment-actions">

                            <button type="button" class="toggle-payment-btn ${item.active!==false?"":"is-off"}" onclick="togglePaymentMethod(${index})">${item.active!==false?"Active":"Inactive"}</button>
                            <button type="button" class="edit-btn" aria-label="Edit payment method" onclick="editPaymentMethod(${index})">

                                <i class="fas fa-pen"></i>

                            </button>


                            <button
                                class="delete-btn"
                                onclick="deletePaymentMethod(${index})"
                            >

                                <i class="fas fa-trash"></i>

                            </button>

                        </div>

                    </div>


                    <div class="payment-options-list">

                        ${
                            (item.options || [])
                                .map(
                                    option => `

                                        <div class="payment-option">

                                            <i class="fas fa-check"></i>

                                            ${
                                                option === "delivery"
                                                    ? "Pay Delivery Charge in Advance"
                                                    : "Full Payment in Advance"
                                            }

                                        </div>

                                    `
                                )
                                .join("")
                        }

                    </div>


                    <div class="payment-page-link">

                        Page:
                        ${escapeHTML(item.pageUrl || "")}

                    </div>

                </div>

            `
        ).join("");

}


// ==============================
// EDIT PAYMENT METHOD
// ==============================

window.togglePaymentMethod=async function(index){
    const item=paymentMethods[index];if(!item)return;
    const old=[...paymentMethods];paymentMethods[index]={...item,active:item.active===false};
    try{await saveSettings();renderPaymentMethods();}
    catch(error){paymentMethods=old;renderPaymentMethods();alert("Payment Method status পরিবর্তন করা যায়নি।");console.error(error);}
};

window.editPaymentMethod =
function(index) {

    const item =
        paymentMethods[index];


    if (!item)
        return;


    editingPaymentIndex =
        index;


    paymentForm.classList.add("show");
    savePaymentBtn.innerText = "Update Payment Method";


    paymentNameInput.value =
        item.name || "";


    paymentLogoInput.value =
        item.logo || "";


    paymentPageInput.value =
        item.pageUrl || "";


    deliveryAdvanceOption.checked =
        (item.options || [])
            .includes("delivery");


    fullPaymentOption.checked =
        (item.options || [])
            .includes("full");


    paymentForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

};


// ==============================
// DELETE PAYMENT METHOD
// ==============================

window.deletePaymentMethod =
async function(index) {

    if (
        !confirm(
            "এই payment method delete করতে চান?"
        )
    ) {

        return;

    }


    const oldData =
        [...paymentMethods];


    paymentMethods.splice(
        index,
        1
    );


    try {

        await saveSettings();

        renderPaymentMethods();


    } catch (error) {

        paymentMethods =
            oldData;

        renderPaymentMethods();

        alert(
            "Payment method delete করা যায়নি।"
        );

    }

};


// ==============================
// ESCAPE HTML
// ==============================

function isValidHttpUrl(value){
    try{const u=new URL(value);return u.protocol==="http:"||u.protocol==="https:";}catch{return false;}
}
function isValidPaymentPage(value){
    const v=String(value||"").trim();
    if(!v||/[<>"'\\]/.test(v))return false;
    if(/^https?:\/\//i.test(v))return isValidHttpUrl(v);
    return /^[a-zA-Z0-9_./-]+(?:\?[a-zA-Z0-9_=&%-]*)?$/.test(v)&&!v.startsWith("//");
}
function escapeHTML(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function escapeAttribute(value) {

    return escapeHTML(value);

}


// ==============================
// START
// ==============================

loadSettings();