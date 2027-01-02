/* =========================================================
   SELVORA — COLLECTION PAGE
   ========================================================= */

/* =========================================================
   SELVORA ANALYTICS
========================================================= */
function trackSelvoraEvent(eventName, parameters = {}) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", eventName, parameters);
}



/*
  Google Apps Script / Google Sheet API endpoint.

  We will add the actual URL once the Google Sheet
  structure and Apps Script endpoint are finalized.
*/
const COLLECTION_API_URL = "https://script.google.com/macros/s/AKfycbw5x2_GxhYIV1SEX4fON8YUORn8LZ-Pz-eZ3Sv7wmU93iXxDDwwy22MDoRP2WiNPowvZQ/exec";

const productGrid = document.querySelector("#productGrid");
const collectionLoading = document.querySelector("#collectionLoading");
const collectionEmpty = document.querySelector("#collectionEmpty");
const collectionError = document.querySelector("#collectionError");
const retryButton = document.querySelector("#retryCollection");
const productCount = document.querySelector("#productCount");


document.addEventListener("DOMContentLoaded", () => {
    loadCollection();
});


/* =========================================================
   LOAD COLLECTION
========================================================= */

async function loadCollection() {

    showLoading();

    try {
        // Products and bundles share one catalogue grid.
        // Inactive standalone fragrances remain hidden, but can still
        // appear as live-linked components inside an active bundle.
        const [productsResponse, bundlesResponse] = await Promise.all([
            fetch(`${COLLECTION_API_URL}?action=products`, {
                method: "GET",
                headers: { "Accept": "application/json" }
            }),
            fetch(`${COLLECTION_API_URL}?action=bundles`, {
                method: "GET",
                headers: { "Accept": "application/json" }
            })
        ]);

        if (!productsResponse.ok || !bundlesResponse.ok) {
            throw new Error(
                `Catalogue request failed: products ${productsResponse.status}, bundles ${bundlesResponse.status}`
            );
        }

        const [productsData, bundlesData] = await Promise.all([
            productsResponse.json(),
            bundlesResponse.json()
        ]);

        if (!productsData.success) {
            throw new Error(productsData.error || "Unable to load fragrances.");
        }
        if (!bundlesData.success) {
            throw new Error(bundlesData.error || "Unable to load discovery sets.");
        }

        const products = Array.isArray(productsData.products)
            ? productsData.products
            : [];
        const bundles = Array.isArray(bundlesData.bundles)
            ? bundlesData.bundles
            : [];

        const activeProducts = products.filter(item =>
            String(item.status || "active").trim().toLowerCase() === "active"
        );
        const activeBundles = bundles.filter(item =>
            String(item.status || "inactive").trim().toLowerCase() === "active"
        );

        // Keep one combined list and honour each record's display_order.
        const catalogueItems = [
            ...activeProducts.map(item => ({ ...item, catalogue_type: "product" })),
            ...activeBundles.map(item => ({ ...item, catalogue_type: "bundle" }))
        ].sort((a, b) => {
            const orderDifference = Number(a.display_order || 999) - Number(b.display_order || 999);
            if (orderDifference !== 0) return orderDifference;
            return a.catalogue_type === "bundle" ? -1 : 1;
        });

        if (!catalogueItems.length) {
            showEmpty();
            return;
        }

        renderProducts(catalogueItems);

    } catch (error) {
        console.error("Selvora collection error:", error);
        showError();
    }
}

/* =========================================================
   RENDER PRODUCTS
========================================================= */

function renderProducts(products) {

    productGrid.innerHTML = products
        .map((product, index) => createProductCard(product, index))
        .join("");

    // Track catalogue selections using the same product data used to render each card.
    productGrid.querySelectorAll("a.product-card-link").forEach((link, index) => {
        link.addEventListener("click", () => {
            const product = products[index];
            if (!product) return;

            trackSelvoraEvent("select_item", {
                item_list_name: "Selvora Fragrances",
                items: [{
                    item_id: String(product.id || product.bundle_id || product.slug || ""),
                    item_name: product.name || "",
                    item_category: product.catalogue_type === "bundle" ? "Discovery Set" : "Fragrance",
                    price: Number(product.price || 0),
                    quantity: 1
                }]
            });
        });
    });

    if (productCount) {
        productCount.textContent = `${products.length} ${products.length === 1 ? "item" : "items"} in the collection`;
    }

    collectionLoading.hidden = true;
    collectionEmpty.hidden = true;
    collectionError.hidden = true;

    setupReveal();
}


/* =========================================================
   PRODUCT CARD
========================================================= */

function createProductCard(product, index) {

    const isBundle = product.catalogue_type === "bundle";
    const image = product.media?.[0]?.url || "";
    const displayIndex = String(index + 1).padStart(2, "0");
    const originalPrice = Number(product.original_price ?? product.price ?? 0);
    const discountPrice = Number(product.discount_price || 0);
    const hasDiscount = discountPrice > 0 && discountPrice < originalPrice;
    const price = hasDiscount
        ? `<span class="price-original">${formatPrice(originalPrice, product.currency)}</span><span class="price-discount">${formatPrice(discountPrice, product.currency)}</span>`
        : formatPrice(product.price, product.currency);
    const title = product.name || "Selvora fragrance";
    const descriptor = isBundle
        ? (product.tagline || "A curated fragrance set")
        : (product.mood || product.tagline || "");
    const linkLabel = isBundle ? "Explore the set" : "View fragrance";
    const typeLabel = isBundle ? "Discovery set" : "Fragrance";

    return `
        <article class="product-card reveal ${isBundle ? "product-card-bundle" : "product-card-fragrance"}">
            <a class="product-card-link" href="/fragrances/${encodeURIComponent(product.slug || "")}" aria-label="${escapeAttribute(`${linkLabel}: ${title}`)}">
            <div class="product-visual">
                    <span class="product-index">${displayIndex}</span>
                    <span class="product-type-label">${typeLabel}</span>
                    ${image
                        ? `<img src="${escapeAttribute(image)}" alt="${escapeAttribute(title)}" loading="lazy" decoding="async" />`
                        : `<div class="product-image-placeholder" aria-hidden="true"></div>`
                    }
                </div>
                <div class="product-info">
                    <div>
                        <h3 class="product-name">${escapeHTML(title)}</h3>
                        <p class="product-mood">${escapeHTML(descriptor)}</p>
                        <span class="product-link">${linkLabel}</span>
                    </div>
                    <div class="product-price">${price}</div>
                </div>
            </a>
        </article>
    `;
}

/* =========================================================
   PRICE
========================================================= */

function formatPrice(price, currency = "INR") {

    const amount = Number(price || 0);

    if (currency === "INR") {
        return `₹${amount.toLocaleString("en-IN")}`;
    }

    return `${currency} ${amount.toLocaleString()}`;
}


/* =========================================================
   STATUS
========================================================= */

function formatStatus(status) {

    const labels = {
        sold_out: "Sold out",
        coming_soon: "Coming soon"
    };

    return labels[status] || "Unavailable";
}


/* =========================================================
   UI STATES
========================================================= */

function showLoading() {

    collectionLoading.hidden = true;
    collectionEmpty.hidden = true;
    collectionError.hidden = true;

    // Keep the catalogue layout visible while products and bundles load.
    productGrid.innerHTML = Array.from({ length: 6 }, () => `
        <article class="product-card collection-skeleton" aria-hidden="true">
            <div class="skeleton-visual"></div>
            <div class="skeleton-info">
                <div>
                    <span class="skeleton-line skeleton-name"></span>
                    <span class="skeleton-line skeleton-mood"></span>
                    <span class="skeleton-line skeleton-link"></span>
                </div>
                <span class="skeleton-line skeleton-price"></span>
            </div>
        </article>
    `).join("");

    if (productCount) productCount.textContent = "";
}


function showEmpty() {

    collectionLoading.hidden = true;
    collectionEmpty.hidden = false;
    collectionError.hidden = true;

    productGrid.innerHTML = "";
    if (productCount) productCount.textContent = "";
}


function showError() {

    collectionLoading.hidden = true;
    collectionEmpty.hidden = true;
    collectionError.hidden = false;

    productGrid.innerHTML = "";
    if (productCount) productCount.textContent = "";
}


/* =========================================================
   RETRY
========================================================= */

retryButton?.addEventListener(
    "click",
    loadCollection
);


/* =========================================================
   REVEAL ANIMATION
========================================================= */

function setupReveal() {

    const revealElements =
        document.querySelectorAll(
            ".product-card.reveal"
        );

    if (!("IntersectionObserver" in window)) {

        revealElements.forEach(element => {
            element.classList.add("is-visible");
        });

        return;
    }

    const revealObserver =
        new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) {
                        return;
                    }

                    entry.target.classList.add(
                        "is-visible"
                    );

                    observer.unobserve(
                        entry.target
                    );
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -40px 0px"
            }
        );

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });
}


/* =========================================================
   SECURITY / HTML HELPERS
========================================================= */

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