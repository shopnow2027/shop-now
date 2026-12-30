
// =====================================
// SHOP NOW - SUPABASE
// NEW JAVASCRIPT - PART 1
// =====================================

const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD";

let products = [];
let categories = [];
let activeCategory = "सभी";
let editProductId = null;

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
  "Women Wear": ["Women Wear", "Women's", "Women", "Fashion"],
  "Men's Wear": ["Men's Wear", "Men's", "Men"],
  "Luxury": ["Luxury"],
  "Kids Wear": ["Kids Wear", "Kids", "Children"],
  "Home": ["Home", "Home Decor"],
  "Beauty": ["Beauty", "Skin Care", "Skincare"],
  "Jewellery": ["Jewellery", "Jewelry"],
  "Accessories": ["Accessories", "Bags", "Watches"],
  "Men's Shoes": ["Men's Shoes", "Men Shoes"],
  "Women's Shoes": ["Women's Shoes", "Women Shoes"]
};

const LIKE_KEY = "shopping_dost_likes";
const CART_KEY = "shopping_dost_cart";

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

// =====================================
// SAFE FUNCTIONS
// =====================================

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function safeURL(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol)
      ? url.href : "";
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

// =====================================
// ADMIN STATUS
// =====================================

function isAdmin() {
  return !!sessionStorage.getItem("access_token");
}

function showAdmin(loggedIn) {
  loginForm.hidden = loggedIn;
  adminPanel.hidden = !loggedIn;
  logoutBtn.hidden = !loggedIn;

  if (loggedIn) {
    const admin = document.querySelector(".admin");
    if (admin) admin.open = true;
    loginMessage.textContent = "आप लॉगिन हो गए हैं।";
  }
}

// =====================================
// SESSION REFRESH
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

// =====================================
// ADMIN LOGIN
// =====================================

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
      throw new Error(data.msg || data.message || "ईमेल या पासवर्ड गलत है।");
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

// =====================================
// ADMIN LOGOUT
// =====================================

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");

  addForm.reset();
  editProductId = null;

  showAdmin(false);
  renderProducts();

  loginMessage.textContent = "आप लॉगआउट हो गए हैं।";
});

// =====================================
// CATEGORY ROW
// =====================================

function createCategoryRows() {
  if (!chips) return;

  chips.innerHTML = `
    <button class="chip active" data-category="सभी">✨ All</button>
    ${MAIN_CATEGORIES.map(name => `
      <button class="chip" data-category="${safe(name)}">
        ${safe(name)}
      </button>
    `).join("")}
  `;

  chips.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;

      chips.querySelectorAll(".chip").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      renderProducts();
    });
  });
}

// =====================================
// LOAD CATEGORIES
// =====================================

async function loadCategories() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Categories?select=name&order=name.asc`,
      { headers: { apikey: SUPABASE_KEY } }
    );

    if (!response.ok) throw new Error("Categories लोड नहीं हुईं");

    categories = await response.json();
  } catch (error) {
    console.error(error);
  }

  updateAdminCategoryOptions();
}

function updateAdminCategoryOptions() {
  const select = document.getElementById("pCategory");
  if (!select) return;

  const previous = select.value;

  select.innerHTML = MAIN_CATEGORIES.map(name => `
    <option value="${safe(name)}">${safe(name)}</option>
  `).join("");

  if (MAIN_CATEGORIES.includes(previous)) {
    select.value = previous;
  }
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
// CATEGORY MATCH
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

  const filtered = products.filter(product => {
    const categoryMatch = matchesCategory(product, activeCategory);

    const searchMatch =
      String(product.name || "").toLowerCase().includes(searchText) ||
      String(product.store || "").toLowerCase().includes(searchText);

    return categoryMatch && searchMatch;
  });

  count.textContent = `${filtered.length} Products`;

  if (!filtered.length) {
    grid.innerHTML = '<p class="empty">इस कैटेगरी में अभी कोई प्रोडक्ट नहीं है।</p>';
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

          ${isAdmin() ? `
            <button class="action-btn" data-action="edit" data-id="${safe(id)}">
              ✏️ Edit Product
            </button>
            <button class="delete-btn" data-action="delete" data-id="${safe(id)}">
              🗑️ Delete Product
            </button>
          ` : ""}
        </div>
      </article>
    `;
  }).join("");
}

// =====================================
// SEARCH
// =====================================

searchInput.addEventListener("input", renderProducts);

// =====================================
// PART 1 ENDS HERE
// ADD PART 2 BELOW THIS CODE
// =====================================
// =====================================
// SHOP NOW - NEW JAVASCRIPT
// PART 2 OF 2
// =====================================

// =====================================
// LIKE / SHARE / CART / EDIT / DELETE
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

  // EDIT PRODUCT
  if (action === "edit") {
    if (!isAdmin()) {
      alert("सिर्फ Admin Edit कर सकता है।");
      return;
    }

    editProductId = product.id;

    document.getElementById("pName").value = product.name || "";
    document.getElementById("pPrice").value = product.price || "";
    document.getElementById("pStore").value = product.store || "";
    document.getElementById("pCategory").value = product.category || MAIN_CATEGORIES[0];
    document.getElementById("pImage").value = product.image || "";
    document.getElementById("pLink").value = product.link || "";

    const admin = document.querySelector(".admin");
    if (admin) admin.open = true;

    const panel = document.getElementById("adminPanel");
    panel?.scrollIntoView({ behavior: "smooth" });

    const submitButton = addForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.textContent = "Update Product";

    alert("अब प्रोडक्ट Edit करके Update Product दबाएँ।");
  }

  // DELETE PRODUCT
  if (action === "delete") {
    if (!isAdmin()) {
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
// ADD / UPDATE PRODUCT
// =====================================

addForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!isAdmin()) {
    loginMessage.textContent = "पहले Admin Login करें।";
    return;
  }

  let token = sessionStorage.getItem("access_token");

  const newProduct = {
    name: document.getElementById("pName").value.trim(),
    price: document.getElementById("pPrice").value.trim(),
    store: document.getElementById("pStore").value.trim(),
    category: document.getElementById("pCategory").value,
    image: document.getElementById("pImage").value.trim(),
    link: document.getElementById("pLink").value.trim()
  };

  if (!newProduct.name || !newProduct.link) {
    alert("Product Name और Product Link जरूरी हैं।");
    return;
  }

  if (!safeURL(newProduct.link)) {
    alert("सही Product Link डालें।");
    return;
  }

  if (newProduct.image && !safeURL(newProduct.image)) {
    alert("सही Image URL डालें।");
    return;
  }

  const editing = editProductId !== null;

  const url = editing
    ? `${SUPABASE_URL}/rest/v1/Products?id=eq.${encodeURIComponent(editProductId)}`
    : `${SUPABASE_URL}/rest/v1/Products`;

  const sendRequest = currentToken => fetch(url, {
    method: editing ? "PATCH" : "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${currentToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify(newProduct)
  });

  try {
    let response = await sendRequest(token);

    if (response.status === 401 && await refreshSession()) {
      token = sessionStorage.getItem("access_token");
      response = await sendRequest(token);
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "प्रोडक्ट सेव नहीं हुआ।");
    }

    alert(editing
      ? "प्रोडक्ट Update हो गया!"
      : "नया प्रोडक्ट Add हो गया!"
    );

    editProductId = null;
    addForm.reset();

    const submitButton = addForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.textContent = "Add Product";

    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
});

// =====================================
// CANCEL EDIT
// =====================================

function cancelEdit() {
  editProductId = null;
  addForm.reset();

  const submitButton = addForm.querySelector('[type="submit"]');
  if (submitButton) submitButton.textContent = "Add Product";
}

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
  if (!header) return;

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
    const button = event.target.closest("[data-remove-cart]");
    if (!button) return;

    const id = button.dataset.removeCart;

    saveCart(
      getCart().filter(item => String(item.id) !== id)
    );

    renderCart();
    renderProducts();
  });
}

// =====================================
// CART COUNT
// =====================================

function updateCartCount() {
  const element = document.getElementById("cartCount");

  if (element) {
    element.textContent = getCart().length;
  }
}

// =====================================
// RENDER CART
// =====================================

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
        data-remove-cart="${safe(item.id)}">
        हटाएँ
      </button>

      ${safeURL(item.link) ? `
        <a class="primary"
          href="${safe(safeURL(item.link))}"
          target="_blank"
          rel="noopener noreferrer">
          Buy Now
        </a>
      ` : ""}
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
          title: "Shop Now",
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
// PWA INSTALL
// =====================================

let installPrompt = null;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
});

const installBtn = document.getElementById("installBtn");

if (installBtn) {
  installBtn.addEventListener("click", async () => {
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
// WEBSITE START
// =====================================

async function startShopNow() {
  createCategoryRows();
  createCartPanel();
  createWebsiteShare();

  showAdmin(isAdmin());

  await loadCategories();
  await loadProducts();

  updateCartCount();
  renderCart();
}

startShopNow();

// =====================================
// END OF SHOP NOW JAVASCRIPT
// =====================================
