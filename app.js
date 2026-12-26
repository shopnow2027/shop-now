const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD"`,

let products = [];
let category = "सभी";

const grid = document.getElementById("products");

function safe(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

async function loadProducts() {
  grid.textContent = "प्रोडक्ट लोड हो रहे हैं...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?select=*`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Supabase Error ${response.status}: ${errorText}`
      );
    }

    products = await response.json();
    render();

  } catch (error) {
    grid.textContent = "डेटाबेस की गलती: " + error.message;
    console.error("Supabase Error:", error);
  }
}

function render() {
  const searchBox = document.getElementById("search");
  const q = searchBox.value.toLowerCase();

  const shown = products.filter(p =>
    (category === "सभी" || p.category === category) &&
    (`${p.name} ${p.store} ${p.category}`)
      .toLowerCase().includes(q)
  );

  document.getElementById("count").textContent =
    `${shown.length} प्रोडक्ट`;

  grid.innerHTML = shown.length
    ? shown.map(p => `
      <article class="card">
        <div class="photo">
          ${p.image
            ? `<img src="${safe(p.image)}" alt="${safe(p.name)}">`
            : "🛍️"}
        </div>

        <div class="card-body">
          <span class="store">
            ${safe(p.store)} · ${safe(p.category)}
          </span>

          <h3>${safe(p.name)}</h3>

          <div class="price">
            ${safe(p.price || "स्टोर पर कीमत देखें")}
          </div>

          <a href="${safe(p.link)}"
             target="_blank"
             rel="noopener sponsored">
             स्टोर पर देखें ↗
          </a>
        </div>
      </article>
    `).join("")
    : '<div class="empty">कोई प्रोडक्ट नहीं मिला।</div>';
}

document.getElementById("search")
  .addEventListener("input", render);

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(".chip.active")
      ?.classList.remove("active");

    button.classList.add("active");
    category = button.dataset.category;
    render();
  });
});

document.getElementById("year").textContent =
  new Date().getFullYear();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.error(error));
  });
}

let deferredPrompt;
const installBtn = document.getElementById("installBtn");

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredPrompt = e;

  if (installBtn) {
    installBtn.hidden = false;
  }
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    await deferredPrompt.userChoice;

    deferredPrompt = null;
    installBtn.hidden = true;
  });
}

loadProducts();
const addForm = document.getElementById("addForm");

addForm.addEventListener("submit", async function(e) {
  e.preventDefault();

  const button = addForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "प्रोडक्ट जुड़ रहा है...";

  const newProduct = {
    name: document.getElementById("pName").value.trim(),
    price: document.getElementById("pPrice").value.trim(),
    store: document.getElementById("pStore").value.trim(),
    category: document.getElementById("pCategory").value,
    image: document.getElementById("pImage").value.trim() || null,
    link: document.getElementById("pLink").value.trim()
  };

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify(newProduct)
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    alert("प्रोडक्ट सफलतापूर्वक जुड़ गया!");
    addForm.reset();
    await loadProducts();

  } catch (error) {
    alert("प्रोडक्ट नहीं जुड़ा: " + error.message);
  } finally {
    button.disabled = false;
    button.textContent = "प्रोडक्ट जोड़ें";
  }
});
const SUPABASE_URL = "https://ljogrriqoxvxmvcaffza.supabase.co";
const SUPABASE_KEY = "sb_publishable_HjuY-XBGsmKQrI1MaqeqLg_N9Nu6gzD"`,

let products = [];
let category = "सभी";

const grid = document.getElementById("products");

function safe(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

async function loadProducts() {
  grid.textContent = "प्रोडक्ट लोड हो रहे हैं...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products?select=*`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Supabase Error ${response.status}: ${errorText}`
      );
    }

    products = await response.json();
    render();

  } catch (error) {
    grid.textContent = "डेटाबेस की गलती: " + error.message;
    console.error("Supabase Error:", error);
  }
}

function render() {
  const searchBox = document.getElementById("search");
  const q = searchBox.value.toLowerCase();

  const shown = products.filter(p =>
    (category === "सभी" || p.category === category) &&
    (`${p.name} ${p.store} ${p.category}`)
      .toLowerCase().includes(q)
  );

  document.getElementById("count").textContent =
    `${shown.length} प्रोडक्ट`;

  grid.innerHTML = shown.length
    ? shown.map(p => `
      <article class="card">
        <div class="photo">
          ${p.image
            ? `<img src="${safe(p.image)}" alt="${safe(p.name)}">`
            : "🛍️"}
        </div>

        <div class="card-body">
          <span class="store">
            ${safe(p.store)} · ${safe(p.category)}
          </span>

          <h3>${safe(p.name)}</h3>

          <div class="price">
            ${safe(p.price || "स्टोर पर कीमत देखें")}
          </div>

          <a href="${safe(p.link)}"
             target="_blank"
             rel="noopener sponsored">
             स्टोर पर देखें ↗
          </a>
        </div>
      </article>
    `).join("")
    : '<div class="empty">कोई प्रोडक्ट नहीं मिला।</div>';
}

document.getElementById("search")
  .addEventListener("input", render);

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(".chip.active")
      ?.classList.remove("active");

    button.classList.add("active");
    category = button.dataset.category;
    render();
  });
});

document.getElementById("year").textContent =
  new Date().getFullYear();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.error(error));
  });
}

let deferredPrompt;
const installBtn = document.getElementById("installBtn");

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredPrompt = e;

  if (installBtn) {
    installBtn.hidden = false;
  }
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    await deferredPrompt.userChoice;

    deferredPrompt = null;
    installBtn.hidden = true;
  });
}

loadProducts();
const addForm = document.getElementById("addForm");

addForm.addEventListener("submit", async function(e) {
  e.preventDefault();

  const button = addForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "प्रोडक्ट जुड़ रहा है...";

  const newProduct = {
    name: document.getElementById("pName").value.trim(),
    price: document.getElementById("pPrice").value.trim(),
    store: document.getElementById("pStore").value.trim(),
    category: document.getElementById("pCategory").value,
    image: document.getElementById("pImage").value.trim() || null,
    link: document.getElementById("pLink").value.trim()
  };

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/Products`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify(newProduct)
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    alert("प्रोडक्ट सफलतापूर्वक जुड़ गया!");
    addForm.reset();
    await loadProducts();

  } catch (error) {
    alert("प्रोडक्ट नहीं जुड़ा: " + error.message);
  } finally {
    button.disabled = false;
    button.textContent = "प्रोडक्ट जोड़ें";
  }
});
