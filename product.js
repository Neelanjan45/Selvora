/* =========================================================
   SELVORA — PRODUCT DETAIL
   ========================================================= */

/* =========================================================
   SELVORA ANALYTICS
========================================================= */
function trackSelvoraEvent(eventName, parameters = {}) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", eventName, parameters);
}




/* =========================================================
   PRODUCT DATA
   ========================================================= */

const PRODUCT_API_URL = "https://script.google.com/macros/s/AKfycbw5x2_GxhYIV1SEX4fON8YUORn8LZ-Pz-eZ3Sv7wmU93iXxDDwwy22MDoRP2WiNPowvZQ/exec";


/* =========================================================
   ELEMENTS
========================================================= */

const productLoading =
    document.querySelector("#productLoading");

const productError =
    document.querySelector("#productError");

const productContent =
    document.querySelector("#productContent");

const productImage =
    document.querySelector("#productImage");

const productGalleryThumbnails =
    document.querySelector("#productGalleryThumbnails");
const productImagePrev = document.querySelector("#productImagePrev");
const productImageNext = document.querySelector("#productImageNext");

let productMediaItems = [];
let activeGalleryIndex = 0;

const productIndex =
    document.querySelector("#productIndex");

const productMood =
    document.querySelector("#productMood");

const productName =
    document.querySelector("#productName");

const productTagline =
    document.querySelector("#productTagline");

const productDescription =
    document.querySelector("#productDescription");

const productSize =
    document.querySelector("#productSize");

const productPrice =
    document.querySelector("#productPrice");

const quantityInput =
    document.querySelector("#quantity");

const quantityMinus =
    document.querySelector("#quantityDecrease");

const quantityPlus =
    document.querySelector("#quantityIncrease");

const addToCartButton =
    document.querySelector("#addToCart");

const cartFeedback =
    document.querySelector("#cartFeedback");

const bundleFragranceGrid = document.querySelector("#bundleFragranceGrid");
const bundleSampleList = document.querySelector("#bundleSampleList");
const bundleDetailList = document.querySelector("#bundleDetailList");
const bundleContentsSection = document.querySelector("#bundleContentsSection");
const bundleIncludesSection = document.querySelector("#bundleIncludesSection");
const bundleDetailsSection = document.querySelector("#bundleDetailsSection");
const productDescriptionSection = document.querySelector("#productDescriptionSection");


/* =========================================================
   PRODUCT IDENTIFICATION
========================================================= */

const params =
    new URLSearchParams(window.location.search);

// Preferred clean route: /fragrances/product-slug
// Legacy fallback: /product.html?product=product-slug
function getProductSlugFromLocation() {
    const pathParts = window.location.pathname
        .split("/")
        .filter(Boolean);

    const fragranceIndex = pathParts.indexOf("fragrances");

    if (fragranceIndex !== -1 && pathParts[fragranceIndex + 1]) {
        try {
            return decodeURIComponent(pathParts[fragranceIndex + 1]);
        } catch (error) {
            return pathParts[fragranceIndex + 1];
        }
    }

    return params.get("product");
}

const productSlug = getProductSlugFromLocation();


let currentProduct = null;


/* =========================================================
   INITIALISE
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        if (!productSlug) {
            showError(
                "No fragrance was specified."
            );
            return;
        }

        loadProduct();
        updateCartCount();
    }
);


/* =========================================================
   LOAD PRODUCT
========================================================= */

async function loadProduct() {
    showLoading();
    try {
        // First resolve a regular fragrance. If the slug is not a product,
        // resolve it as a bundle using the same clean route.
        const productResponse = await fetch(
            `${PRODUCT_API_URL}?action=product&slug=${encodeURIComponent(productSlug)}`,
            { method: "GET", headers: { "Accept": "application/json" } }
        );
        if (!productResponse.ok) throw new Error(`Product request failed: ${productResponse.status}`);
        const productData = await productResponse.json();

        if (productData.success && productData.product) {
            currentProduct = productData.product;
            renderProduct(currentProduct);
            return;
        }

        const bundleResponse = await fetch(
            `${PRODUCT_API_URL}?action=bundle&slug=${encodeURIComponent(productSlug)}`,
            { method: "GET", headers: { "Accept": "application/json" } }
        );
        if (!bundleResponse.ok) throw new Error(`Bundle request failed: ${bundleResponse.status}`);
        const bundleData = await bundleResponse.json();
        if (!bundleData.success || !bundleData.bundle) {
            throw new Error(bundleData.error || productData.error || "Product or bundle not found.");
        }

        currentProduct = { ...bundleData.bundle, item_type: "bundle", size: "The Prelude Set" };
        renderBundle(currentProduct);
    } catch (error) {
        console.error("Selvora product/bundle error:", error);
        showError("This fragrance or collection could not be found.");
    }
}

/* =========================================================
   RENDER PRODUCT
========================================================= */

function renderProduct(product) {

    document.title =
        `${product.name} | Selvora`;

    if (productIndex) {

        productIndex.textContent =
            String(product.display_order || "")
                .padStart(2, "0");
    }


    if (productMood) {

        productMood.textContent =
            product.mood || "";
    }


    if (productName) {

        productName.textContent =
            product.name || "";
    }


    if (productTagline) {

        productTagline.textContent =
            product.tagline || "";
    }


    if (productDescription) {
        productDescription.innerHTML = renderDescriptionHTML(product.description || "");
    }
    if (productSize) {

        productSize.textContent =
            product.size || "";
    }


    if (productPrice) {

        productPrice.innerHTML = renderPriceHTML(product, product.currency);
    }


    // Show the essential product information immediately. The main image is
    // requested separately, while secondary gallery thumbnails are deferred.
    if (bundleContentsSection) bundleContentsSection.hidden = true;
    if (bundleIncludesSection) bundleIncludesSection.hidden = true;
    if (bundleDetailsSection) bundleDetailsSection.hidden = true;
    if (productDescriptionSection) productDescriptionSection.hidden = false;

    setupAvailability(product.status);
    revealProductContent();
    renderGallery(product.media);

    trackSelvoraEvent("view_item", {
        currency: product.currency || "INR",
        value: Number(product.price || 0),
        items: [{
            item_id: String(product.id || product.slug || ""),
            item_name: product.name || "",
            item_category: "Fragrance",
            price: Number(product.price || 0),
            quantity: 1
        }]
    });
}


/* =========================================================
   BUNDLE DETAIL
========================================================= */

function renderBundle(bundle) {
    document.title = `${bundle.name} | Selvora`;
    if (productIndex) productIndex.textContent = String(bundle.display_order || "").padStart(2, "0");
    if (productMood) productMood.textContent = "THE PRELUDE · DISCOVERY SET";
    if (productName) productName.textContent = bundle.name || "";
    if (productTagline) productTagline.textContent = bundle.tagline || "";
    if (productDescription) productDescription.innerHTML = renderDescriptionHTML(bundle.description || "");
    if (productSize) productSize.textContent = "4 × 10 ml + 4 × 2 ml samples";
    if (productPrice) productPrice.innerHTML = renderPriceHTML(bundle, bundle.currency);

    setupAvailability(bundle.status);

    const items = Array.isArray(bundle.items) ? bundle.items : [];
    const included = uniqueBundleProducts(items.filter(item => item.item_type === "included"));
    const samples = items.filter(item => item.item_type === "complimentary");

    // Reveal the hero and purchase area first; non-critical bundle sections
    // are populated on the next idle opportunity.
    if (bundleContentsSection) bundleContentsSection.hidden = true;
    if (bundleIncludesSection) bundleIncludesSection.hidden = true;
    if (bundleDetailsSection) bundleDetailsSection.hidden = true;
    if (productDescriptionSection) productDescriptionSection.hidden = true;

    revealProductContent();
    renderGallery(bundle.media);

    trackSelvoraEvent("view_item", {
        currency: bundle.currency || "INR",
        value: Number(bundle.price || 0),
        items: [{
            item_id: String(bundle.id || bundle.bundle_id || bundle.slug || ""),
            item_name: bundle.name || "",
            item_category: "Discovery Set",
            price: Number(bundle.price || 0),
            quantity: 1
        }]
    });

    scheduleNonCriticalRender(() => {
    renderBundleFragrances(included);
    renderBundleSamples(samples);
    renderBundleDetails(bundle, items);

    if (bundleContentsSection) bundleContentsSection.hidden = included.length === 0;
    if (bundleIncludesSection) bundleIncludesSection.hidden = samples.length === 0;
    if (bundleDetailsSection) bundleDetailsSection.hidden = false;
    });
}

function uniqueBundleProducts(items) {
    const seen = new Set();
    return items.filter(item => {
        const key = String(item.product_id ?? item.product?.id ?? item.product?.slug ?? "");
        if (!item.product || !key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function renderBundleFragrances(items) {
    if (!bundleFragranceGrid) return;

    bundleFragranceGrid.innerHTML = items.map(item => {
        const product = item.product || {};
        const profile = product.profile || {};
        const notes = [
            ...(product.notes?.top || []),
            ...(product.notes?.heart || []),
            ...(product.notes?.base || [])
        ].filter(Boolean);

        const noteLine = notes.length
            ? notes.join(" · ")
            : (product.fragrance_family || product.mood || "");

        const description =
            product.short_description ||
            product.scent_description ||
            product.character_description ||
            product.wearing_description ||
            "";

        const ratingFields = [
            ["Freshness", profile.freshness],
            ["Sweetness", profile.sweetness],
            ["Warmth", profile.warmth],
            ["Floral", profile.floral_character],
            ["Intensity", profile.intensity]
        ];

        const ratings = ratingFields
            .filter(([, value]) => value !== null && value !== undefined && value !== "")
            .map(([label, value]) => {
                const score = Math.max(0, Math.min(5, Number(value) || 0));
                return `<div class="bundle-profile-metric">
                    <span>${label}</span>
                    <span class="bundle-profile-scale" aria-label="${score} out of 5">
                        ${Array.from({ length: 5 }, (_, index) =>
                            `<i class="${index < score ? "is-filled" : ""}"></i>`
                        ).join("")}
                    </span>
                </div>`;
            }).join("");

        const labels = [
            profile.longevity_label !== null && profile.longevity_label !== undefined && String(profile.longevity_label).trim() !== ""
                ? `<div><span>Lasts around</span><strong>${escapeHTML(String(profile.longevity_label))} hrs</strong></div>` : "",
            // profile.projection_label !== null && profile.projection_label !== undefined && String(profile.projection_label).trim() !== ""
            //     ? `<div class="bundle-profile-explained"><span>How far the scent carries</span><strong>${profileLevel(profile.projection_label)}</strong></div>` : "",
            // profile.sillage_label !== null && profile.sillage_label !== undefined && String(profile.sillage_label).trim() !== ""
            //     ? `<div class="bundle-profile-explained"><span>Fragrance trail <small>The scent left behind as you move</small></span><strong>${profileLevel(profile.sillage_label)}</strong></div>` : ""
        ].filter(Boolean).join("");

        const splitProfileTags = value => String(value ?? "")
            .split(",")
            .map(tag => tag.trim())
            .filter(Boolean);

        const seasonTags = splitProfileTags(profile.season_suitability);
        const occasionTags = splitProfileTags(profile.occasion_suitability);

        const suitability = [
            seasonTags.length ? `<div class="bundle-profile-tag-group">
                <span class="bundle-profile-tag-title">Suggested season</span>
                <div class="bundle-profile-tags">${seasonTags.map(tag => `<span>${escapeHTML(tag)}</span>`).join("")}</div>
            </div>` : "",
            occasionTags.length ? `<div class="bundle-profile-tag-group">
                <span class="bundle-profile-tag-title">Suggested occasions</span>
                <div class="bundle-profile-tags">${occasionTags.map(tag => `<span>${escapeHTML(tag)}</span>`).join("")}</div>
            </div>` : ""
        ].filter(Boolean).join("");

        const hasProfile = Boolean(ratings || labels || suitability);

        return `<article class="bundle-fragrance-card">
            <div class="bundle-profile-card">
                <span class="bundle-profile-eyebrow">FRAGRANCE PROFILE</span>
                ${ratings ? `<div class="bundle-profile-metrics">${ratings}</div>` : ""}
                ${labels ? `<div class="bundle-profile-labels">${labels}</div>` : ""}
                ${suitability ? `<div class="bundle-profile-suitability">${suitability}</div>` : ""}
                ${!hasProfile ? `<p class="bundle-profile-pending">Fragrance profile coming soon.</p>` : ""}
            </div>
            <div class="bundle-fragrance-copy">
                <span class="bundle-item-size">${escapeHTML(item.size || product.size || "10 ml")}</span>
                <h3>${escapeHTML(product.name || "")}</h3>
                ${description ? `<p class="bundle-fragrance-description">${escapeHTML(description)}</p>` : ""}
                ${noteLine ? `<p class="bundle-note-line">${escapeHTML(noteLine)}</p>` : ""}
            </div>
        </article>`;
    }).join("");
}

function profileLevel(value) {
    const score = Number(value);
    if (!Number.isFinite(score)) return escapeHTML(String(value));
    const levels = { 1: "Very soft", 2: "Soft", 3: "Moderate", 4: "Noticeable", 5: "Strong" };
    return levels[Math.max(1, Math.min(5, Math.round(score)))] || escapeHTML(String(value));
}


function renderBundleSamples(items) {
    if (!bundleSampleList) return;
    const samples = items.filter(item => item.product);
    bundleSampleList.innerHTML = samples.map(item => `
        <div class="bundle-sample-row">
            <span>${escapeHTML(item.product.name || "")}</span>
            <span>${escapeHTML(item.size || "2 ml")}</span>
        </div>
    `).join("");
}

function renderBundleDetails(bundle, items) {
    if (!bundleDetailList) return;
    const included = items.filter(item => item.item_type === "included");
    const samples = items.filter(item => item.item_type === "complimentary");
    const total = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    bundleDetailList.innerHTML = `
        <div><span>Collection</span><strong>${escapeHTML(bundle.name || "")}</strong></div>
        <div><span>Main fragrances</span><strong>${included.reduce((sum, item) => sum + Number(item.quantity || 1), 0)} × ${escapeHTML(included[0]?.size || "10 ml")}</strong></div>
        <div><span>Complimentary samples</span><strong>${samples.reduce((sum, item) => sum + Number(item.quantity || 1), 0)} × ${escapeHTML(samples[0]?.size || "2 ml")}</strong></div>
        <div><span>Total pieces</span><strong>${total}</strong></div>
        <div><span>Set type</span><strong>${escapeHTML(String(bundle.bundle_type || "Discovery set").replace(/_/g, " "))}</strong></div>
    `;
}


/* =========================================================
   MEDIA GALLERY
========================================================= */

function renderGallery(media) {

    if (!productImage) return;

    // Sort by the Order column exposed by the product API.
    // If an order value is absent, retain the API's original sequence.
    productMediaItems = (Array.isArray(media) ? media : [])
        .map((item, originalIndex) => ({
            ...item,
            _originalIndex: originalIndex,
            _displayOrder: getMediaOrder(item)
        }))
        .filter(item => item.url)
        .sort((a, b) => {
            const aHasOrder = Number.isFinite(a._displayOrder);
            const bHasOrder = Number.isFinite(b._displayOrder);

            if (aHasOrder && bHasOrder && a._displayOrder !== b._displayOrder) {
                return a._displayOrder - b._displayOrder;
            }

            if (aHasOrder !== bHasOrder) {
                return aHasOrder ? -1 : 1;
            }

            return a._originalIndex - b._originalIndex;
        });

    if (!productMediaItems.length) {
        productImage.removeAttribute("src");
        productImage.alt = "";
        productImage.hidden = true;

        if (productGalleryThumbnails) {
            productGalleryThumbnails.replaceChildren();
            productGalleryThumbnails.hidden = true;
        }
        return;
    }

    productImage.hidden = false;
    selectGalleryImage(0);
    const hasMultipleImages = productMediaItems.length > 1;
    if (productImagePrev) productImagePrev.hidden = !hasMultipleImages;
    if (productImageNext) productImageNext.hidden = !hasMultipleImages;

    if (!productGalleryThumbnails) return;

    // Secondary images should not compete with the main product image or
    // delay the first visible product details.
    productGalleryThumbnails.replaceChildren();
    productGalleryThumbnails.hidden = true;

    scheduleNonCriticalRender(() => {
    if (productMediaItems.length < 2) {
        productGalleryThumbnails.hidden = true;
        return;
    }

    productMediaItems.forEach((item, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "product-gallery-thumbnail";
        button.setAttribute("aria-label", `View product image ${index + 1}`);
            button.setAttribute("aria-pressed", index === activeGalleryIndex ? "true" : "false");

        const thumbnail = document.createElement("img");
        thumbnail.src = item.url;
        thumbnail.alt = "";
        thumbnail.loading = "lazy";
        thumbnail.decoding = "async";

        button.appendChild(thumbnail);
        button.addEventListener("click", () => selectGalleryImage(index));
        productGalleryThumbnails.appendChild(button);
    });

    productGalleryThumbnails.hidden = false;
    });
}


function getMediaOrder(item) {
    const rawOrder =
        item?.order ??
        item?.Order ??
        item?.display_order ??
        item?.sort_order ??
        item?.media_order;

    if (rawOrder === null || rawOrder === undefined || String(rawOrder).trim() === "") {
        return Number.NaN;
    }

    const parsedOrder = Number(rawOrder);
    console.log(parsedOrder)
    return Number.isFinite(parsedOrder) ? parsedOrder : Number.NaN;
}


function selectGalleryImage(index) {
    if (!productMediaItems.length) return;
    const normalizedIndex = (index + productMediaItems.length) % productMediaItems.length;
    const item = productMediaItems[normalizedIndex];
    if (!item || !productImage) return;
    activeGalleryIndex = normalizedIndex;

    productImage.loading = "eager";
    productImage.decoding = "async";
    productImage.fetchPriority = "high";
    productImage.src = item.url;
    productImage.alt = `${currentProduct?.name || "Selvora"} fragrance image ${index + 1}`;

    if (!productGalleryThumbnails) return;

    productGalleryThumbnails
        .querySelectorAll(".product-gallery-thumbnail")
        .forEach((button, buttonIndex) => {
            button.setAttribute(
                "aria-pressed",
                buttonIndex === normalizedIndex ? "true" : "false"
            );
        });
}


productImagePrev?.addEventListener("click", () => selectGalleryImage(activeGalleryIndex - 1));
productImageNext?.addEventListener("click", () => selectGalleryImage(activeGalleryIndex + 1));


/* =========================================================
   AVAILABILITY
========================================================= */

function setupAvailability(status) {

    if (!addToCartButton) {
        return;
    }

    const normalizedStatus =
        String(status || "active")
            .toLowerCase();

    if (normalizedStatus === "active") {

        addToCartButton.disabled = false;

        addToCartButton.textContent =
            "Add to cart";

        return;
    }


    addToCartButton.disabled = true;


    if (normalizedStatus === "sold_out") {

        addToCartButton.textContent =
            "Sold out";

    } else if (
        normalizedStatus === "coming_soon"
    ) {

        addToCartButton.textContent =
            "Coming soon";

    } else {

        addToCartButton.textContent =
            "Unavailable";
    }
}


/* =========================================================
   QUANTITY
========================================================= */

quantityMinus?.addEventListener(
    "click",
    () => {

        const current =
            Number(quantityInput.textContent || 1);

        quantityInput.textContent =
            Math.max(1, current - 1);
    }
);


quantityPlus?.addEventListener(
    "click",
    () => {

        const current =
            Number(quantityInput.textContent || 1);

        quantityInput.textContent =
            Math.min(10, current + 1);
    }
);


/* =========================================================
   ADD TO CART
========================================================= */

addToCartButton?.addEventListener(
    "click",
    () => {

        if (!currentProduct) {
            return;
        }

        const quantity =
            Math.min(
                10,
                Math.max(
                    1,
                    Number(
                        quantityInput?.textContent || 1
                    )
                )
            );


        const cart =
            JSON.parse(
                localStorage.getItem(
                    "selvoraCart"
                ) || "[]"
            );


        const existing =
            cart.find(
                item =>
                    item.slug ===
                    currentProduct.slug
            );


        if (existing) {

            existing.quantity =
                Math.min(
                    10,
                    existing.quantity +
                    quantity
                );

        } else {

            cart.push({

                id:
                    currentProduct.id || currentProduct.bundle_id,

                item_type:
                    currentProduct.item_type || "product",

                slug:
                    currentProduct.slug,

                name:
                    currentProduct.name,

                size:
                    currentProduct.item_type === "bundle" ? "Bundle" : currentProduct.size,

                price:
                    currentProduct.price,

                currency:
                    currentProduct.currency,

                image:
                    productMediaItems[0]?.url || currentProduct.media?.[0]?.url || "",

                quantity:
                    quantity
            });
        }


        localStorage.setItem(
            "selvoraCart",
            JSON.stringify(cart)
        );

        trackSelvoraEvent("add_to_cart", {
            currency: currentProduct.currency || "INR",
            value: Number(currentProduct.price || 0) * quantity,
            items: [{
                item_id: String(currentProduct.id || currentProduct.bundle_id || currentProduct.slug || ""),
                item_name: currentProduct.name || "",
                item_category: currentProduct.item_type === "bundle" ? "Discovery Set" : "Fragrance",
                price: Number(currentProduct.price || 0),
                quantity
            }]
        });

        updateCartCount();
        showCartFeedback(quantity);
    }
);


/* =========================================================
   CART COUNT
========================================================= */

function updateCartCount() {

    const cart =
        JSON.parse(
            localStorage.getItem(
                "selvoraCart"
            ) || "[]"
        );


    const count =
        cart.reduce(
            (total, item) =>
                total +
                Number(item.quantity || 0),
            0
        );


    document
        .querySelectorAll(".cart-count")
        .forEach(element => {

            element.textContent =
                count;
        });
}


/* =========================================================
   CART FEEDBACK
========================================================= */

function showCartFeedback(quantity) {

    if (!cartFeedback) {
        return;
    }

    cartFeedback.textContent =
        quantity > 1
            ? `${quantity} added to cart.`
            : "Added to cart.";

    cartFeedback.hidden = false;


    window.setTimeout(
        () => {

            cartFeedback.hidden = true;

        },
        2500
    );
}


function renderPriceHTML(item, currency = "INR") {
    const original = Number(item.original_price ?? item.price ?? 0);
    const discount = Number(item.discount_price || 0);
    const hasDiscount = discount > 0 && discount < original;

    if (!hasDiscount) return escapeHTML(formatPrice(item.price, currency));

    return `<span class="price-original">${escapeHTML(formatPrice(original, currency))}</span>
        <span class="price-discount">${escapeHTML(formatPrice(discount, currency))}</span>`;
}


/* =========================================================
   PRICE
========================================================= */

function formatPrice(
    price,
    currency = "INR"
) {

    const amount =
        Number(price || 0);


    if (currency === "INR") {

        return `₹${amount.toLocaleString(
            "en-IN"
        )}`;
    }


    return `${currency} ${amount.toLocaleString()}`;
}


/* =========================================================
   PROGRESSIVE RENDERING
========================================================= */

// The API currently returns each product/bundle as one JSON response.
// Render the essential fields first, then schedule secondary UI work so it
// does not compete with the first visible content.
function revealProductContent() {
    if (productLoading) productLoading.hidden = true;
    if (productError) productError.hidden = true;
    if (productContent) productContent.hidden = false;
}

function scheduleNonCriticalRender(callback) {
    if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(callback, { timeout: 700 });
    } else {
        window.setTimeout(callback, 80);
    }
}


/* =========================================================
   UI STATES
========================================================= */

function showLoading() {

    if (productLoading) {
        productLoading.hidden = false;
    }

    if (productError) {
        productError.hidden = true;
    }

    if (productContent) {
        productContent.hidden = true;
    }
}


function showError(message) {

    if (productLoading) {
        productLoading.hidden = true;
    }

    if (productContent) {
        productContent.hidden = true;
    }

    if (productError) {

        productError.hidden = false;

        const messageElement =
            productError.querySelector(
                "[data-product-error]"
            );

        if (messageElement) {
            messageElement.textContent =
                message;
        }
    }
}


/* =========================================================
   DESCRIPTION FORMATTING
========================================================= */

// Render only a small allowlist of formatting tags. Escape all text and
// unsupported tags so arbitrary HTML or scripts cannot be injected.
function renderDescriptionHTML(value) {
    const allowedTags = new Set([
        "br", "bold", "b", "strong", "i", "em", "p", "h2", "h3", "h4", "ul", "li"
    ]);

    const source = String(value ?? "");
    const tokenPattern = /<\/?[a-zA-Z][^>]*>/g;
    let output = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenPattern.exec(source)) !== null) {
        output += escapeHTML(source.slice(lastIndex, match.index));
        const token = match[0];
        const tagMatch = token.match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\s*(\/?)\s*>$/);

        if (!tagMatch) {
            output += escapeHTML(token);
        } else {
            const closing = Boolean(tagMatch[1]);
            const tag = tagMatch[2].toLowerCase();
            const selfClosing = Boolean(tagMatch[3]);

            if (!allowedTags.has(tag)) {
                output += escapeHTML(token);
            } else if (tag === "br") {
                output += "<br>";
            } else {
                const outputTag = tag === "bold" ? "strong" : tag;
                if (closing) {
                    output += `</${outputTag}>`;
                } else {
                    output += `<${outputTag}>`;
                    if (selfClosing) output += `</${outputTag}>`;
                }
            }
        }
        lastIndex = tokenPattern.lastIndex;
    }

    output += escapeHTML(source.slice(lastIndex));
    return output;
}


/* =========================================================
   SECURITY
========================================================= */

function escapeHTML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}