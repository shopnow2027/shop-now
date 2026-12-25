const SUPABASE_URL =  https://ljogrriqoxvxmvcaffza.supabase.co/rest/v1/
const SUPABASE_KEY = sb_publishable_AFeVIaZOK_Gb3UwGz6k1DQ_22HgisY 

let products = [];
let category = "सभी";

const grid = document.getElementById("products");

function safe(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function loadProducts() {
  grid.innerHTML = "प्रोडक्ट लोड हो रहे हैं...";

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/product?select=*`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("डेटाबेस से प्रोडक्ट नहीं मिले");
    }

    products = await response.json();
    render();
  } catch (error) {
    grid.innerHTML = "प्रोडक्ट लोड नहीं हुए। Supabase URL, Key और Permissions जाँचें।";
    console.error(error);
  }
}

function render() {
  const q = document.getElementById("search").value.toLowerCase();

  const shown = products.filter(p =>
    (category === "सभी" || p.category === category) &&
    (`${p.name} ${p.store} ${p.category}`).toLowerCase().includes(q)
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
          <span class="store">${safe(p.store)} · ${safe(p.category)}</span>
          <h3>${safe(p.name)}</h3>
          <div class="price">${safe(p.price || "स्टोर पर कीमत देखें")}</div>
          <a href="${safe(p.link)}" target="_blank"
             rel="noopener sponsored">स्टोर पर देखें ↗</a>
        </div>
      </article>
    `).join("")
    : '<div class="empty">कोई प्रोडक्ट नहीं मिला।</div>';
}

document.getElementById("search").addEventListener("input", render);

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(".chip.active")?.classList.remove("active");
    button.classList.add("active");
    category = button.dataset.category;
    render();
  });
});

document.getElementById("year").textContent =
  new Date().getFullYear();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let deferredPrompt;
const installBtn = document.getElementById("installBtn");

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.hidden = false;
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.hidden = true;
});

loadProducts();
