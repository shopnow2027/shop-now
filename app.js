/* =========================================
   SHOP NOW - COMPLETE UPDATED JAVASCRIPT
   10 CATEGORIES + SUPABASE + ADMIN + CART
========================================= */

const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD";

/* ELEMENTS */

const $ = id => document.getElementById(id);

const grid = $("productGrid");
const searchInput = $("searchInput");

let products = [];
let activeCategory = "सभी";
let editProductId = null;
let installPrompt = null;

/* OUR FINAL 10 CATEGORIES */

const MAIN_CATEGORIES = [
  "Women Wear",
  "Men's Wear",
  "Luxury",
  "Kids Wear",
  "Home",
  "Beauty",
  "Jewellery",
  "Accessories",
  "Men's Shoes",
  "Women's Shoes"
];

/* OLD CATEGORY NAMES -> NEW CATEGORIES */

const CATEGORY_ALIASES = {
  "Women Wear": [
    "women wear", "women", "women's", "fashion", "female",
    "summer wear", "winter wear"
  ],

  "Men's Wear": [
    "men's wear", "mens wear", "men", "men's", "male"
  ],

  "Luxury": [
    "luxury", "premium"
  ],

  "Kids Wear": [
    "kids wear", "kids", "children", "child"
  ],

  "Home": [
    "home", "home decor", "decor", "kitchen"
  ],

  "Beauty": [
    "beauty", "skin care", "skincare", "cosmetics"
  ],

  "Jewellery": [
    "jewellery", "jewelry"
  ],

  "Accessories": [
    "accessories", "bags", "watches", "purses",
    "electronics", "electrician"
  ],

  "Men's Shoes": [
    "men's shoes", "mens shoes", "men shoes"
  ],

  "Women's Shoes": [
    "women's shoes", "womens shoes", "women shoes"
  ]
};

/* HELPERS */

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeURL(value) {
  try {
    const url = new URL(String(value));
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/* CATEGORY NORMALIZATION */

function normalizeCategory(category) {
  const value = String(category || "").trim().toLowerCase();

  for (const main of MAIN_CATEGORIES) {
    if (value === main.toLowerCase()) return main;

    if (CATEGORY_ALIASES[main].includes(value)) {
      return main;
    }
  }

  return null;
}

function categoryMatches(product, selected) {
  if (selected === "सभी") return true;

  return normalizeCategory(product.category) === selected;
}

/* LOCAL STORAGE */

function getLikes() {
  try {
    return JSON.parse(localStorage.getItem("shopnow_likes") || "[]");
  } catch {
    return [];
  }
}

function saveLikes(items) {
  localStorage.setItem("shopnow_likes", JSON.stringify(items));
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem("shopnow_cart") || "[]");
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem("shopnow_cart", JSON.stringify(items));
  updateCartCount();
}

/* AUTH */

function getToken() {
  return sessionStorage.getItem("access_token");
}

function isAdmin() {
  return Boolean(getToken());
}

function showAdmin(loggedIn) {
  $("adminLogin").hidden = loggedIn;
  $("adminPanel").hidden = !loggedIn;
}

/* SESSION REFRESH */

async function refreshSession() {
  const refreshToken = sessionStorage.getItem("refresh_token");

  if (!refreshToken) return false;

  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          refresh_token: refreshToken
        })
      }
    );

    if (!response.ok) {
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      showAdmin(false);
      return false;
    }

    const data = await response.json();

    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);

    return true;
  } catch {
    return false;
  }
}

/* ADMIN LOGIN */

$("loginBtn").addEventListener("click", async () => {
  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  if (!email || !password) {
    $("loginMessage").textContent = "Email और Password डालें।";
    return;
  }

  $("loginMessage").textContent = "Login हो रहा है...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.msg || data.message || data.error_description || "Login असफल हुआ।"
      );
    }

    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);

    showAdmin(true);
    $("adminEmail").value = "";
    $("adminPassword").value = "";
    $("loginMessage").textContent = "Admin Login सफल हुआ!";

    renderProducts();

  } catch (error) {
    $("loginMessage").textContent = error.message;
  }
});

/* ADMIN LOGOUT */

$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");

  editProductId = null;
  resetProductForm();
  showAdmin(false);
  renderProducts();

  $("loginMessage").textContent = "आप Logout हो गए हैं।";
});

/* LOAD PRODUCTS */

async function loadProducts() {
  grid.innerHTML = '<p class="empty">Products लोड हो रहे हैं...</p>';

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?select=*&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error("Products लोड नहीं हुए। Supabase जाँचें।");
    }

    products = await response.json();
    renderProducts();

  } catch (error) {
    grid.innerHTML = `<p class="empty">${safe(error.message)}</p>`;
  }
}

/* RENDER PRODUCTS */

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();
  const likes = getLikes();
  const cart = getCart();

  const filtered = products.filter(product => {
    const text = [
      product.name,
      product.store,
      product.category,
      product.price
    ].join(" ").toLowerCase();

    return categoryMatches(product, activeCategory) &&
      text.includes(search);
  });

  if (!filtered.length) {
    grid.innerHTML =
      '<p class="empty">इस Category में अभी कोई Product नहीं है।</p>';
    return;
  }

  grid.innerHTML = filtered.map(product => {
    const id = String(product.id);
    const liked = likes.includes(id);
    const inCart = cart.some(item => String(item.id) === id);

    const imageURL = safeURL(product.image);
    const productURL = safeURL(product.link);
    const category = normalizeCategory(product.category);

    return `
      <article class="product-card">

        <img
          class="product-image"
          src="${imageURL ? safe(imageURL) : ""}"
          alt="${safe(product.name)}"
          loading="lazy"
          onerror="this.style.display='none'"
        >

        <div class="product-info">

          <span class="product-store">
            ${safe(product.store || "Shop Now")}
          </span>

          <h3>${safe(product.name)}</h3>

          <p class="product-price">
            ${safe(product.price || "Price देखें")}
          </p>

          <small>${safe(category || "")}</small>

          ${
            productURL
              ? `<a class="buy-btn" href="${safe(productURL)}"
                    target="_blank" rel="noopener noreferrer">
                    Buy Now →
                 </a>`
              : `<span>Product Link उपलब्ध नहीं है</span>`
          }

          <div class="product-actions">

            <button data-action="like" data-id="${safe(id)}">
              ${liked ? "❤️ Liked" : "♡ Like"}
            </button>

            <button data-action="share" data-id="${safe(id)}">
              ↗ Share
            </button>

            <button data-action="cart" data-id="${safe(id)}">
              ${inCart ? "✓ Added" : "🛒 Cart"}
            </button>

          </div>

          ${
            isAdmin()
              ? `<div class="admin-actions">
                   <button data-action="edit" data-id="${safe(id)}">
                     ✏️ Edit
                   </button>
                   <button data-action="delete" data-id="${safe(id)}">
                     🗑️ Delete
                   </button>
                 </div>`
              : ""
          }

        </div>
      </article>
    `;
  }).join("");
}

/* CATEGORY FILTER BUTTONS */

$("categoryFilters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");

  if (!button) return;

  activeCategory = button.dataset.category;

  document.querySelectorAll("#categoryFilters [data-category]")
    .forEach(item => {
      item.classList.toggle("active", item === button);
    });

  renderProducts();
});

/* SEARCH */

searchInput.addEventListener("input", renderProducts);

/* PRODUCT ACTIONS */

grid.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  const product = products.find(item => String(item.id) === id);

  if (!product) return;

  if (action === "like") {
    let likes = getLikes();

    likes = likes.includes(id)
      ? likes.filter(item => item !== id)
      : [...likes, id];

    saveLikes(likes);
    renderProducts();
  }

  if (action === "cart") {
    let cart = getCart();

    if (cart.some(item => String(item.id) === id)) {
      cart = cart.filter(item => String(item.id) !== id);
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        link: product.link,
        image: product.image
      });
    }

    saveCart(cart);
    renderCart();
    renderProducts();
  }

  if (action === "share") {
    const shareURL = new URL(location.href);
    shareURL.searchParams.set("product", id);

    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `${product.name} - ${product.price || ""}`,
          url: shareURL.href
        });
      } else {
        await navigator.clipboard.writeText(shareURL.href);
        alert("Product Link कॉपी हो गया!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("Share नहीं हो पाया।");
      }
    }
  }

  /* EDIT PRODUCT */

  if (action === "edit") {
    if (!isAdmin()) return alert("पहले Admin Login करें।");

    editProductId = product.id;

    $("productName").value = product.name || "";
    $("productPrice").value = product.price || "";
    $("productStore").value = product.store || "";
    $("productCategory").value =
      normalizeCategory(product.category) || "Women Wear";
    $("productImage").value = product.image || "";
    $("productLink").value = product.link || "";

    $("saveProduct").textContent = "Update Product";
    $("adminMessage").textContent = "अब बदलाव करके Update Product दबाएँ।";

    $("adminPanel").scrollIntoView({ behavior: "smooth" });
  }

  /* DELETE PRODUCT */

  if (action === "delete") {
    if (!isAdmin()) return alert("सिर्फ Admin Delete कर सकता है।");

    if (confirm(`क्या "${product.name}" डिलीट करना चाहते हैं?`)) {
      await deleteProduct(id);
    }
  }
});

/* AUTHORIZED SUPABASE REQUEST */

async function adminFetch(url, options = {}) {
  let token = getToken();

  if (!token) {
    throw new Error("पहले Admin Login करें।");
  }

  const send = currentToken => fetch(url, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${currentToken}`,
      ...(options.headers || {})
    }
  });

  let response = await send(token);

  if (response.status === 401 && await refreshSession()) {
    token = getToken();
    response = await send(token);
  }

  return response;
}

/* DELETE PRODUCT */

async function deleteProduct(id) {
  try {
    const response = await adminFetch(
      `${SUPABASE_URL}/rest/v1/Products?id=eq.${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Delete नहीं हुआ।");
    }

    alert("Product Delete हो गया!");
    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
}

/* ADD / UPDATE PRODUCT */

$("saveProduct").addEventListener("click", async () => {
  if (!isAdmin()) {
    return alert("पहले Admin Login करें।");
  }

  const newProduct = {
    name: $("productName").value.trim(),
    price: $("productPrice").value.trim(),
    store: $("productStore").value.trim(),
    category: $("productCategory").value,
    image: $("productImage").value.trim(),
    link: $("productLink").value.trim()
  };

  if (!newProduct.name || !newProduct.store || !newProduct.link) {
    return alert("Name, Store और Product Link जरूरी हैं।");
  }

  if (!safeURL(newProduct.link)) {
    return alert("सही Product Link डालें।");
  }

  if (newProduct.image && !safeURL(newProduct.image)) {
    return alert("सही Image URL डालें।");
  }

  const editing = editProductId !== null;

  const url = editing
    ? `${SUPABASE_URL}/rest/v1/Products?id=eq.${encodeURIComponent(editProductId)}`
    : `${SUPABASE_URL}/rest/v1/Products`;

  try {
    const response = await adminFetch(url, {
      method: editing ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(newProduct)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Product Save नहीं हुआ।");
    }

    alert(editing ? "Product Update हो गया!" : "नया Product Add हो गया!");

    resetProductForm();
    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
});

/* RESET PRODUCT FORM */

function resetProductForm() {
  editProductId = null;

  $("productName").value = "";
  $("productPrice").value = "";
  $("productStore").value = "";
  $("productCategory").value = "Women Wear";
  $("productImage").value = "";
  $("productLink").value = "";

  $("saveProduct").textContent = "Save Product";
  $("adminMessage").textContent = "";
}

/* CART */

function updateCartCount() {
  $("openCart").textContent = `🛒 Cart (${getCart().length})`;
}

function renderCart() {
  const container = $("cartItems");
  const cart = getCart();

  updateCartCount();

  if (!cart.length) {
    container.innerHTML = '<p class="empty">आपका Cart खाली है।</p>';
    $("cartTotal").textContent = "";
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${safe(item.name)}</strong>
        <p>${safe(item.price || "")}</p>
      </div>

      <button data-remove-cart="${safe(item.id)}">
        हटाएँ
      </button>

      ${
        safeURL(item.link)
          ? `<a href="${safe(safeURL(item.link))}"
                target="_blank" rel="noopener noreferrer">
                Buy Now
             </a>`
          : ""
      }
    </div>
  `).join("");

  $("cartTotal").textContent =
    `${cart.length} Products in Cart`;
}

$("openCart").addEventListener("click", () => {
  $("cartPanel").hidden = false;
  $("cartPanel").scrollIntoView({ behavior: "smooth" });
  renderCart();
});

$("closeCart").addEventListener("click", () => {
  $("cartPanel").hidden = true;
});

$("cartItems").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-cart]");

  if (!button) return;

  const id = button.dataset.removeCart;

  saveCart(
    getCart().filter(item => String(item.id) !== id)
  );

  renderCart();
  renderProducts();
});

/* SHARE WEBSITE */

$("shareWebsite").addEventListener("click", async () => {
  const url = location.origin + location.pathname;

  try {
    if (navigator.share) {
      await navigator.share({
        title: "Shop Now",
        text: "Smart Shopping, One Place!",
        url
      });
    } else {
      await navigator.clipboard.writeText(url);
      alert("Website Link कॉपी हो गया!");
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      alert("Share नहीं हो पाया।");
    }
  }
});

/* PWA INSTALL */

$("installBtn").addEventListener("click", async () => {
  if (!installPrompt) {
    alert("Install विकल्प अभी उपलब्ध नहीं है।");
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;

  installPrompt = null;
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
});

/* START */

async function startShopNow() {
  showAdmin(isAdmin());
  updateCartCount();
  renderCart();
  await loadProducts();
}

startShopNow();
