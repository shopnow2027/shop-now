// =====================================
// SHOPPING DOST - SUPABASE CONNECTION
// =====================================

const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";


const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD";
let products = [];
let category = "सभी";
let installPrompt = null;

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

const chips = document.querySelectorAll(".chip");

// =====================================
// SAFE TEXT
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

// =====================================
// ADMIN LOGIN DISPLAY
// =====================================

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
// SUPABASE AUTH REFRESH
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
          "apikey": SUPABASE_KEY,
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

loginForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  loginMessage.textContent = "लॉगिन हो रहा है...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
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
      throw new Error(data.msg || data.message || data.error_description || "ईमेल या पासवर्ड सही नहीं है।");
    }

    sessionStorage.setItem("access_token", data.access_token);
    sessionStorage.setItem("refresh_token", data.refresh_token);

    loginPassword.value = "";
    showAdmin(true);

  } catch (error) {
    loginMessage.textContent = "लॉगिन नहीं हुआ: " + error.message;
  }
});

// =====================================
// ADMIN LOGOUT
// =====================================

logoutBtn.addEventListener("click", function() {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");

  addForm.reset();
  showAdmin(false);

  loginMessage.textContent = "आप लॉगआउट हो गए हैं।";
});

// =====================================
// LOAD PRODUCTS FROM SUPABASE
// =====================================

async function loadProducts() {
  grid.innerHTML = "<p>प्रोडक्ट लोड हो रहे हैं...</p>";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?select=*&order=created_at.desc`,
      {
        headers: {
          "apikey": SUPABASE_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error("प्रोडक्ट लोड नहीं हो पाए।");
    }

    products = await response.json();
    renderProducts();

  } catch (error) {
    grid.innerHTML = "<p>प्रोडक्ट लोड करने में समस्या हुई। कृपया बाद में कोशिश करें।</p>";
    console.error(error);
  }
}

// =====================================
// SHOW PRODUCTS
// =====================================

function renderProducts() {
  const searchText = searchInput.value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const matchesCategory =
      category === "सभी" || product.category === category;

    const matchesSearch =
      String(product.name || "").toLowerCase().includes(searchText) ||
      String(product.store || "").toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;
  });

  count.textContent = `${filtered.length} Products`;

  if (filtered.length === 0) {
    grid.innerHTML = "<p>इस कैटेगरी में अभी कोई प्रोडक्ट नहीं है।</p>";
    return;
  }

  grid.innerHTML = filtered.map(product => {
    const image = product.image
      ? `<img src="${safe(product.image)}" alt="${safe(product.name)}" loading="lazy">`
      : `<div class="product-placeholder">🛍️</div>`;

    return `
      <article class="product-card">

        <div class="product-image">
          ${image}
        </div>

        <div class="product-info">
          <p class="product-store">${safe(product.store)}</p>

          <h3>${safe(product.name)}</h3>

          <p class="product-price">${safe(product.price || "")}</p>

          <a
            class="primary buy-button"
            href="${safe(product.link)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            Buy Now →
          </a>
        </div>

      </article>
    `;
  }).join("");
}

// =====================================
// CATEGORY FILTER
// =====================================

chips.forEach(button => {
  button.addEventListener("click", function() {
    chips.forEach(chip => chip.classList.remove("active"));

    this.classList.add("active");
    category = this.dataset.category;

    renderProducts();
  });
});

// =====================================
// SEARCH
// =====================================

searchInput.addEventListener("input", renderProducts);

// =====================================
// ADD NEW PRODUCT
// =====================================

addForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  let accessToken = sessionStorage.getItem("access_token");

  if (!accessToken) {
    loginMessage.textContent = "पहले Admin Login करें।";
    return;
  }

  const newProduct = {
    name: document.getElementById("pName").value.trim(),
    price: document.getElementById("pPrice").value.trim(),
    store: document.getElementById("pStore").value.trim(),
    category: document.getElementById("pCategory").value,
    image: document.getElementById("pImage").value.trim(),
    link: document.getElementById("pLink").value.trim()
  };

  try {
    let response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products`,
      {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "Prefer": "return=representation"
        },
        body: JSON.stringify(newProduct)
      }
    );

    if (response.status === 401) {
      const refreshed = await refreshSession();

      if (refreshed) {
        accessToken = sessionStorage.getItem("access_token");

        response = await fetch(
          `${SUPABASE_URL}/rest/v1/Products`,
          {
            method: "POST",
            headers: {
              "apikey": SUPABASE_KEY,
              "Authorization": `Bearer ${accessToken}`,
              "Content-Type": "application/json",
              "Prefer": "return=representation"
            },
            body: JSON.stringify(newProduct)
          }
        );
      }
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "प्रोडक्ट सेव नहीं हुआ।");
    }

    alert("प्रोडक्ट सफलतापूर्वक जोड़ दिया गया!");

    addForm.reset();
    await loadProducts();

  } catch (error) {
    alert("समस्या: " + error.message);
  }
});

// =====================================
// INSTALL BUTTON
// =====================================

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;

  document.getElementById("installBtn").hidden = false;
});

document.getElementById("installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;

  installPrompt.prompt();
  await installPrompt.userChoice;

  installPrompt = null;
  document.getElementById("installBtn").hidden = true;
});

// =====================================
// SERVICE WORKER
// =====================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

// =====================================
// START WEBSITE
// =====================================

document.getElementById("year").textContent =
  new Date().getFullYear();

showAdmin(false);

refreshSession().then(isLoggedIn => {
  if (isLoggedIn) {
    showAdmin(true);
  }
});

loadProducts();
