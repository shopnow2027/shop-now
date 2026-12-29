// =====================================
// SHOPPING DOST - SUPABASE + NEW FEATURES
// =====================================

const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD";

let products = [];
let categories = [];
let activeCategory = "सभी";
let activeCollection = "सभी";
let installPrompt = null;

const MAIN_CATEGORIES = [
  "Luxury", "Women Wear", "Men's Wear", "Kids",
  "Skin Care", "Home", "Jewellery", "Bags", "Beauty"
];

const FILTER_CATEGORIES = [
  "Electrician", "Kitchen", "Shoes", "Summer Wear", "Winter Wear"
];

const CATEGORY_ALIASES = {
  "Women Wear": ["Women Wear", "Women's", "Women", "Fashion"],
  "Men's Wear": ["Men's Wear", "Men's", "Men"],
  "Skin Care": ["Skin Care", "Skincare"],
  "Jewellery": ["Jewellery", "Jewelry"],
  "Beauty": ["Beauty"],
  "Luxury": ["Luxury"],
  "Kids": ["Kids", "Children"],
  "Home": ["Home"],
  "Bags": ["Bags"],
  "Electrician": ["Electrician", "Electronics"],
  "Kitchen": ["Kitchen"],
  "Shoes": ["Shoes"],
  "Summer Wear": ["Summer Wear", "Summer Collection"],
  "Winter Wear": ["Winter Wear", "Winter Collection"]
};

const grid = document.getElementById("products");
const searchInput = document.getElementById("search");
const count = document.getElementById("count");

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginMessage = document.getElementById("loginMessage");
const logoutBtn = document.getElementById("logoutBtn");
const adminPanel = document.getElementById("adminPanel");
const addForm = document.getElementById("addForm");

const chips = document.querySelector(".filters");

const LIKE_KEY = "shopping_dost_likes";
const CART_KEY = "shopping_dost_cart";

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[char]));
}

function safeURL(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function getLikes() {
  try {
    return JSON.parse(localStorage.getItem(LIKE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLikes(items) {
  localStorage.setItem(LIKE_KEY, JSON.stringify(items));
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function showAdmin(isLoggedIn) {
  loginForm.hidden = isLoggedIn;
  adminPanel.hidden = !isLoggedIn;
  logoutBtn.hidden = !isLoggedIn;

  if (isLoggedIn) {
    document.querySelector(".admin").open = true;
    loginMessage.textContent = "आप लॉगिन हो गए हैं।";
  }
}

// =====================================
// AUTH SESSION
// =====================================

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
        body: JSON.stringify({ refresh_token: refreshToken })
      }
    );

    if (!response.ok) {
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      return false;
    }

    const data = await response.json();
    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "लॉगिन हो रहा है...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: loginEmail.value.trim(),
          password: loginPassword.value
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.msg || data.message || "ईमेल या पासवर्ड सही नहीं है।");
    }

    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);

    loginPassword.value = "";
    showAdmin(true);
    renderProducts();
  } catch (error) {
    loginMessage.textContent = "लॉगिन नहीं हुआ: " + error.message;
  }
});

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");
  addForm.reset();
  showAdmin(false);
  renderProducts();
  loginMessage.textContent = "आप लॉगआउट हो गए हैं।";
});

// =====================================
// CATEGORY ROWS
// =====================================

function createCategoryRows() {
  if (!chips) return;

  chips.innerHTML = `
    <button class="chip active" data-category="सभी">✨ All</button>
    ${MAIN_CATEGORIES.map(name =>
      `<button class="chip" data-category="${safe(name)}">${safe(name)}</button>`
    ).join("")}
  `;

  let secondRow = document.getElementById("filterCategories");

  if (!secondRow) {
    secondRow = document.createElement("nav");
    secondRow.id = "filterCategories";
    secondRow.className = "filters second-filters";
    secondRow.setAttribute("aria-label", "Product filters");
    chips.insertAdjacentElement("afterend", secondRow);
  }

  secondRow.innerHTML = `
    <button class="chip active" data-collection="सभी">✨ All Filters</button>
    ${FILTER_CATEGORIES.map(name =>
      `<button class="chip" data-collection="${safe(name)}">${safe(name)}</button>`
    ).join("")}
  `;

  chips.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      chips.querySelectorAll(".chip").forEach(item =>
        item.classList.toggle("active", item === button)
      );
      renderProducts();
    });
  });

  secondRow.querySelectorAll("[data-collection]").forEach(button => {
    button.addEventListener("click", () => {
      activeCollection = button.dataset.collection;
      secondRow.querySelectorAll(".chip").forEach(item =>
        item.classList.toggle("active", item === button)
      );
      renderProducts();
    });
  });
}

async function loadCategories() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Categories?select=name&order=name.asc`,
      { headers: { apikey: SUPABASE_KEY } }
    );

    if (!response.ok) throw new Error("Categories लोड नहीं हुईं");

    categories = await response.json();
    updateAdminCategoryOptions();
  } catch (error) {
    console.error(error);
  }
}

function updateAdminCategoryOptions() {
  const categorySelect = document.getElementById("pCategory");
  if (!categorySelect) return;

  const available = categories.map(item => item.name);
  const options = MAIN_CATEGORIES.filter(name =>
    available.some(value =>
      (CATEGORY_ALIASES[name] || [name]).includes(value)
    )
  );

  const finalOptions = options.length ? options : MAIN_CATEGORIES;

  categorySelect.innerHTML = finalOptions.map(name =>
    `<option value="${safe(name)}">${safe(name)}</option>`
  ).join("");

  let collectionSelect = document.getElementById("pCollection");

  if (!collectionSelect) {
    collectionSelect = document.createElement("select");
    collectionSelect.id = "pCollection";

    const imageInput = document.getElementById("pImage");
    imageInput?.insertAdjacentElement("beforebegin", collectionSelect);
  }

  collectionSelect.innerHTML =
    `<option value="">कोई अतिरिक्त फ़िल्टर नहीं</option>` +
    FILTER_CATEGORIES.map(name =>
      `<option value="${safe(name)}">${safe(name)}</option>`
    ).join("");
}

// =====================================
// LOAD PRODUCTS
// =====================================

async function loadProducts() {
  grid.innerHTML = '<p class="empty">प्रोडक्ट लोड हो रहे हैं...</p>';

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?select=*&order=created_at.desc`,
      { headers: { apikey: SUPABASE_KEY } }
    );

    if (!response.ok) throw new Error("प्रोडक्ट लोड नहीं हो पाए।");

    products = await response.json();
    renderProducts();
  } catch (error) {
    grid.innerHTML = '<p class="empty">प्रोडक्ट लोड करने में समस्या हुई।</p>';
    console.error(error);
  }
}

// =====================================
// FILTER HELPERS
// =====================================

function matchesCategory(product, selected) {
  if (selected === "सभी") return true;

  const aliases = CATEGORY_ALIASES[selected] || [selected];
  return aliases.includes(String(product.category || ""));
}
// =====================================
// PRODUCT DISPLAY
// =====================================

function renderProducts() {
  const searchText = searchInput.value.trim().toLowerCase();
  const likes = getLikes();
  const cart = getCart();
  const isAdmin = !!sessionStorage.getItem("access_token");

  const filtered = products.filter(product => {
    const categoryMatch = matchesCategory(product, activeCategory);

    const collectionMatch =
      activeCollection === "सभी" ||
      product.collection === activeCollection;

    const searchMatch =
      String(product.name || "").toLowerCase().includes(searchText) ||
      String(product.store || "").toLowerCase().includes(searchText);

    return categoryMatch && collectionMatch && searchMatch;
  });

  count.textContent = `${filtered.length} Products`;

  if (!filtered.length) {
    grid.innerHTML =
      '<p class="empty">इस कैटेगरी में अभी कोई प्रोडक्ट नहीं है।</p>';
    return;
  }

  grid.innerHTML = filtered.map(product => {
    const id = String(product.id);
    const liked = likes.includes(id);
    const inCart = cart.some(item => String(item.id) === id);
    const imageURL = safeURL(product.image);
    const buyURL = safeURL(product.link);

    return `
      <article class="card product-card" data-product-id="${safe(id)}">
        <div class="photo product-image">
          ${imageURL
            ? `<img src="${safe(imageURL)}" alt="${safe(product.name)}" loading="lazy">`
            : "🛍️"}
        </div>

        <div class="card-body product-info">
          <p class="store product-store">${safe(product.store)}</p>
          <h3>${safe(product.name)}</h3>
          <p class="price product-price">${safe(product.price || "")}</p>

          <div class="product-actions">
            <button class="action-btn like-btn ${liked ? "liked" : ""}"
              data-action="like" data-id="${safe(id)}">
              ${liked ? "❤️ Liked" : "🤍 Like"}
            </button>

            <button class="action-btn"
              data-action="share" data-id="${safe(id)}">
              🔗 Share
            </button>

            <button class="action-btn cart-btn ${inCart ? "added" : ""}"
              data-action="cart" data-id="${safe(id)}">
              ${inCart ? "✓ Added" : "🛒 Add to Cart"}
            </button>
          </div>

          ${buyURL
            ? `<a class="primary buy-button" href="${safe(buyURL)}"
                 target="_blank" rel="noopener noreferrer">Buy Now →</a>`
            : `<span class="small">खरीद लिंक उपलब्ध नहीं है।</span>`}

          ${isAdmin
            ? `<button class="delete-btn" data-action="delete"
                 data-id="${safe(id)}">🗑️ Delete Product</button>`
            : ""}
        </div>
      </article>
    `;
  }).join("");
}

// =====================================
// LIKE / SHARE / CART BUTTON ACTIONS
// =====================================

grid.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;
  const product = products.find(item => String(item.id) === id);

  if (!product) return;

  // LIKE
  if (action === "like") {
    let likes = getLikes();

    likes = likes.includes(id)
      ? likes.filter(item => item !== id)
      : [...likes, id];

    saveLikes(likes);
    renderProducts();
  }

  // ADD TO CART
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
    renderProducts();
    renderCart();
  }

  // SHARE PRODUCT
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
        alert("प्रोडक्ट लिंक कॉपी हो गया!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("शेयर नहीं हो पाया।");
      }
    }
  }

  // DELETE PRODUCT - ADMIN ONLY
  if (action === "delete") {
    if (!sessionStorage.getItem("access_token")) {
      alert("सिर्फ Admin प्रोडक्ट डिलीट कर सकता है।");
      return;
    }

    if (!confirm(`क्या "${product.name}" डिलीट करना चाहते हैं?`)) {
      return;
    }

    await deleteProduct(id);
  }
});

// =====================================
// CART PANEL
// =====================================

function createCartPanel() {
  if (document.getElementById("cartPanel")) return;

  const panel = document.createElement("section");
  panel.id = "cartPanel";
  panel.className = "cart-panel";

  panel.innerHTML = `
    <div class="cart-heading">
      <h2>🛒 आपका Cart</h2>
      <button id="closeCart" type="button">✕</button>
    </div>
    <div id="cartItems"></div>
  `;

  document.body.appendChild(panel);

  const header = document.querySelector(".top");

  const cartButton = document.createElement("button");
  cartButton.id = "openCart";
  cartButton.className = "install";
  cartButton.type = "button";
  cartButton.innerHTML = '🛒 Cart (<span id="cartCount">0</span>)';

  header.appendChild(cartButton);

  cartButton.addEventListener("click", () => {
    panel.classList.add("cart-open");
    renderCart();
  });

  document.getElementById("closeCart").addEventListener("click", () => {
    panel.classList.remove("cart-open");
  });

  panel.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-cart]");
    if (!removeButton) return;

    const id = removeButton.dataset.removeCart;

    saveCart(
      getCart().filter(item => String(item.id) !== id)
    );

    renderCart();
    renderProducts();
  });
}

function updateCartCount() {
  const countElement = document.getElementById("cartCount");

  if (countElement) {
    countElement.textContent = getCart().length;
  }
}

function renderCart() {
  const container = document.getElementById("cartItems");
  if (!container) return;

  const cart = getCart();

  if (!cart.length) {
    container.innerHTML =
      '<p class="empty">आपका Cart खाली है।</p>';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${safe(item.name)}</strong>
        <p>${safe(item.price || "")}</p>
      </div>

      <button type="button"
        data-remove-cart="${safe(item.id)}">हटाएँ</button>

      ${safeURL(item.link)
        ? `<a class="primary"
             href="${safe(safeURL(item.link))}"
             target="_blank"
             rel="noopener noreferrer">Buy Now</a>`
        : ""}
    </div>
  `).join("");
}

// =====================================
// SHARE WEBSITE
// =====================================

function createWebsiteShare() {
  const header = document.querySelector(".top");

  if (!header || document.getElementById("shareWebsite")) return;

  const button = document.createElement("button");
  button.id = "shareWebsite";
  button.className = "install";
  button.type = "button";
  button.textContent = "🔗 Share Website";

  header.appendChild(button);

  button.addEventListener("click", async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Shopping Dost",
          text: "Smart Shopping, One Place!",
          url: location.origin + location.pathname
        });
      } else {
        await navigator.clipboard.writeText(location.href);
        alert("वेबसाइट लिंक कॉपी हो गया!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("शेयर नहीं हो पाया।");
      }
    }
  });
}

// =====================================
// SEARCH
// =====================================

searchInput.addEventListener("input", renderProducts);
// =====================================
// ADMIN DELETE PRODUCT
// =====================================

async function deleteProduct(id) {
  let token = sessionStorage.getItem("access_token");

  try {
    let response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?id=eq.${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (response.status === 401 && await refreshSession()) {
      token = sessionStorage.getItem("access_token");

      response = await fetch(
        `${SUPABASE_URL}/rest/v1/Products?id=eq.${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${token}`
          }
        }
      );
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "डिलीट नहीं हुआ।");
    }

    alert("प्रोडक्ट डिलीट हो गया!");
    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
}

// =====================================
// ADD PRODUCT - SUPABASE
// =====================================

addForm.addEventListener("submit", async event => {
  event.preventDefault();

  let token = sessionStorage.getItem("access_token");

  if (!token) {
    loginMessage.textContent = "पहले Admin Login करें।";
    return;
  }

  const newProduct = {
    name: document.getElementById("pName").value.trim(),
    price: document.getElementById("pPrice").value.trim(),
    store: document.getElementById("pStore").value.trim(),
    category: document.getElementById("pCategory").value,
    collection: document.getElementById("pCollection")?.value || null,
    image: document.getElementById("pImage").value.trim(),
    link: document.getElementById("pLink").value.trim()
  };

  try {
    let response = await fetch(`${SUPABASE_URL}/rest/v1/Products`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(newProduct)
    });

    if (response.status === 401 && await refreshSession()) {
      token = sessionStorage.getItem("access_token");

      response = await fetch(`${SUPABASE_URL}/rest/v1/Products`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify(newProduct)
      });
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "प्रोडक्ट सेव नहीं हुआ।");
    }

    alert("नया प्रोडक्ट सफलतापूर्वक जुड़ गया!");
    addForm.reset();
    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
});

// =====================================
// INSTALL BUTTON
// =====================================

const installButton = document.getElementById("installBtn");

if (installButton) {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener("click", async () => {
    if (!installPrompt) {
      alert("Install विकल्प अभी उपलब्ध नहीं है।");
      return;
    }

    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
  });
}

// =====================================
// START WEBSITE
// =====================================

async function startWebsite() {
  createCategoryRows();
  createCartPanel();
  createWebsiteShare();

  updateCartCount();
  renderCart();

  const loggedIn = await refreshSession();
  showAdmin(loggedIn);

  await loadCategories();
  await loadProducts();
}

startWebsite();

// =====================================
// SERVICE WORKER
// =====================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.error("Service Worker:", error));
  });
}
