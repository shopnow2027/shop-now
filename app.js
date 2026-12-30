/* =====================================
   SHOP NOW - COMPLETE JAVASCRIPT
===================================== */

const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD";

const grid = document.getElementById("products");
const addForm = document.getElementById("addForm");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

let products = [];
let activeCategory = "सभी";
let editProductId = null;
let installPrompt = null;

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

const CATEGORY_ALIASES = {
  "Women Wear": ["women wear", "women", "women's", "fashion", "female"],
  "Men's Wear": ["men's wear", "mens wear", "men", "men's", "male"],
  "Luxury": ["luxury", "premium"],
  "Kids Wear": ["kids wear", "kids", "children", "child"],
  "Home": ["home", "home decor", "decor"],
  "Beauty": ["beauty", "skin care", "skincare", "cosmetics"],
  "Jewellery": ["jewellery", "jewelry"],
  "Accessories": ["accessories", "bags", "watches", "purses"],
  "Men's Shoes": ["men's shoes", "mens shoes", "men shoes"],
  "Women's Shoes": ["women's shoes", "womens shoes", "women shoes"]
};

const $ = id => document.getElementById(id);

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
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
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

/* AUTH SESSION */

function getToken() {
  return sessionStorage.getItem("access_token");
}

function isAdmin() {
  return Boolean(getToken());
}

async function refreshSession() {
  const refreshToken = sessionStorage.getItem("refresh_token");
  if (!refreshToken) return false;

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ refresh_token: refreshToken })
    });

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

function showAdmin(loggedIn) {
  $("adminPanel").hidden = !loggedIn;
  $("logoutBtn").hidden = !loggedIn;
  $("loginForm").hidden = loggedIn;
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "Login हो रहा है...";

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: $("loginEmail").value.trim(),
        password: $("loginPassword").value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.msg || data.message || data.error_description || "Login असफल हुआ।");
    }

    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);

    showAdmin(true);
    loginForm.reset();
    loginMessage.textContent = "Admin Login सफल हुआ!";
    alert("Admin Login सफल हुआ!");
    renderProducts();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");
  editProductId = null;
  showAdmin(false);
  resetProductForm();
  loginMessage.textContent = "आप Logout हो गए हैं।";
  renderProducts();
});

/* CATEGORY HELPERS */

function normalizeCategory(category) {
  const value = String(category || "").trim().toLowerCase();

  for (const main of MAIN_CATEGORIES) {
    if (CATEGORY_ALIASES[main].includes(value)) return main;
  }

  return MAIN_CATEGORIES.includes(category) ? category : category;
}

function categoryMatches(product, selected) {
  if (selected === "सभी") return true;

  const productCategory = normalizeCategory(product.category);
  return productCategory === selected;
}

/* LOAD PRODUCTS */

async function loadProducts() {
  grid.innerHTML = '<p class="empty">प्रोडक्ट लोड हो रहे हैं...</p>';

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
      throw new Error("Products लोड नहीं हुए। Supabase Table और RLS जाँचें।");
    }

    products = await response.json();
    renderProducts();
  } catch (error) {
    grid.innerHTML = `<p class="empty">${safe(error.message)}</p>`;
    $("count").textContent = "0 Products";
  }
}

/* RENDER PRODUCTS */

function renderProducts() {
  const search = $("search").value.trim().toLowerCase();
  const likes = getLikes();
  const cart = getCart();

  const filtered = products.filter(product => {
    const text = [
      product.name,
      product.store,
      product.category,
      product.price
    ].join(" ").toLowerCase();

    return categoryMatches(product, activeCategory) && text.includes(search);
  });

  $("count").textContent = `${filtered.length} Products`;

  if (!filtered.length) {
    grid.innerHTML = '<p class="empty">इस Category में अभी कोई Product नहीं है।</p>';
    return;
  }

  grid.innerHTML = filtered.map(product => {
    const id = String(product.id);
    const liked = likes.includes(id);
    const inCart = cart.some(item => String(item.id) === id);
    const imageURL = safeURL(product.image);
    const productURL = safeURL(product.link);

    return `
      <article class="product-card">
        <div class="product-image">
          ${imageURL
            ? `<img src="${safe(imageURL)}" alt="${safe(product.name)}" loading="lazy">`
            : `<div class="no-image">🛍️</div>`}
        </div>

        <div class="product-info">
          <span class="store">${safe(product.store || "Shop Now")}</span>
          <h3>${safe(product.name)}</h3>
          <p class="price">${safe(product.price || "Price देखें")}</p>

          ${productURL
            ? `<a class="primary buy-button" href="${safe(productURL)}" target="_blank" rel="noopener noreferrer">Buy Now →</a>`
            : `<span class="small">Product Link उपलब्ध नहीं है</span>`}

          <div class="product-actions">
            <button type="button" data-action="like" data-id="${safe(id)}">
              ${liked ? "❤️ Liked" : "♡ Like"}
            </button>
            <button type="button" data-action="share" data-id="${safe(id)}">↗ Share</button>
            <button type="button" data-action="cart" data-id="${safe(id)}">
              ${inCart ? "✓ Added" : "🛒 Cart"}
            </button>
          </div>

          ${isAdmin() ? `
            <div class="admin-actions">
              <button type="button" data-action="edit" data-id="${safe(id)}">✏️ Edit</button>
              <button type="button" data-action="delete" data-id="${safe(id)}">🗑️ Delete</button>
            </div>
          ` : ""}
        </div>
      </article>
    `;
  }).join("");
}

/* CATEGORY FILTER */

document.querySelectorAll("[data-category]").forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;

    document.querySelectorAll("[data-category]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });
});

$("search").addEventListener("input", renderProducts);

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
      if (error.name !== "AbortError") alert("Share नहीं हो पाया।");
    }
  }

  if (action === "edit") {
    if (!isAdmin()) return alert("सिर्फ Admin Edit कर सकता है।");

    editProductId = product.id;
    $("pName").value = product.name || "";
    $("pPrice").value = product.price || "";
    $("pStore").value = product.store || "";
    $("pCategory").value = normalizeCategory(product.category);
    $("pImage").value = product.image || "";
    $("pLink").value = product.link || "";

    $("adminFormTitle").textContent = "प्रोडक्ट Edit करें";
    $("saveProductBtn").textContent = "Update Product";
    $("cancelEditBtn").hidden = false;

    document.querySelector(".admin").open = true;
    $("adminPanel").scrollIntoView({ behavior: "smooth" });
  }

  if (action === "delete") {
    if (!isAdmin()) return alert("सिर्फ Admin Delete कर सकता है।");

    if (confirm(`क्या "${product.name}" डिलीट करना चाहते हैं?`)) {
      await deleteProduct(id);
    }
  }
});

/* API REQUEST WITH TOKEN REFRESH */

async function adminFetch(url, options = {}) {
  let token = getToken();

  if (!token) throw new Error("पहले Admin Login करें।");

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

addForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!isAdmin()) return alert("पहले Admin Login करें।");

  const newProduct = {
    name: $("pName").value.trim(),
    price: $("pPrice").value.trim(),
    store: $("pStore").value.trim(),
    category: $("pCategory").value,
    image: $("pImage").value.trim(),
    link: $("pLink").value.trim()
  };

  if (!newProduct.name || !newProduct.store || !newProduct.link) {
    return alert("Name, Store और Product Link जरूरी हैं।");
  }

  if (!safeURL(newProduct.link)) return alert("सही Product Link डालें।");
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

/* CANCEL EDIT / RESET FORM */

function resetProductForm() {
  editProductId = null;
  addForm.reset();
  $("adminFormTitle").textContent = "नया प्रोडक्ट जोड़ें";
  $("saveProductBtn").textContent = "Add Product";
  $("cancelEditBtn").hidden = true;
}

$("cancelEditBtn").addEventListener("click", resetProductForm);

/* CART */

function updateCartCount() {
  $("cartCount").textContent = getCart().length;
}

function renderCart() {
  const container = $("cartItems");
  const cart = getCart();

  updateCartCount();

  if (!cart.length) {
    container.innerHTML = '<p class="empty">आपका Cart खाली है।</p>';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${safe(item.name)}</strong>
        <p>${safe(item.price || "")}</p>
      </div>
      <button type="button" data-remove-cart="${safe(item.id)}">हटाएँ</button>
      ${safeURL(item.link)
        ? `<a class="primary" href="${safe(safeURL(item.link))}" target="_blank" rel="noopener noreferrer">Buy Now</a>`
        : ""}
    </div>
  `).join("");
}

$("openCart").addEventListener("click", () => {
  $("cartPanel").classList.add("cart-open");
  renderCart();
});

$("closeCart").addEventListener("click", () => {
  $("cartPanel").classList.remove("cart-open");
});

$("cartPanel").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-cart]");
  if (!button) return;

  const id = button.dataset.removeCart;
  saveCart(getCart().filter(item => String(item.id) !== id));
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
    if (error.name !== "AbortError") alert("Share नहीं हो पाया।");
  }
});

/* PWA INSTALL */

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").addEventListener("click", async () => {
  if (!installPrompt) {
    alert("Install विकल्प अभी उपलब्ध नहीं है।");
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("installBtn").hidden = true;
});

/* START WEBSITE */

async function startShopNow() {
  $("year").textContent = new Date().getFullYear();

  if (getToken()) {
    showAdmin(true);
  } else {
    showAdmin(false);
  }

  await loadProducts();
  renderCart();
}

startShopNow();
