const starter = [
 {id:1,name:"Men's Casual Shirt",price:"कीमत स्टोर पर देखें",store:"Flipkart",category:"Fashion",emoji:"👕",link:"https://www.flipkart.com/"},
 {id:2,name:"Women’s Handbag",price:"कीमत स्टोर पर देखें",store:"Meesho",category:"Fashion",emoji:"👜",link:"https://www.meesho.com/"},
 {id:3,name:"Sports Shoes",price:"कीमत स्टोर पर देखें",store:"Myntra",category:"Shoes",emoji:"👟",link:"https://www.myntra.com/"},
 {id:4,name:"Wireless Earbuds",price:"कीमत स्टोर पर देखें",store:"Amazon",category:"Electronics",emoji:"🎧",link:"https://www.amazon.in/"},
 {id:5,name: "Home Decor",price:"कीमत स्टोर पर देखें",store:"AJIO",category:"Home",emoji:"🏠",link:"https://www.ajio.com/"},
{id:6,name:"Lyrovo Travel Crossbody Crescent Bag",price:"₹479",store:"Amazon",category:"Fashion",emoji:"👜",link:"https://link.amazon/B0h1KO9HZ"}
];
let products = [...starter, ...JSON.parse(localStorage.getItem("sd_products")||"[]")];
let category = "सभी";
const grid=document.getElementById("products");
function render(){
 const q=document.getElementById("search").value.toLowerCase();
 const shown=products.filter(p=>(category==="सभी"||p.category===category)&&(`${p.name} ${p.store} ${p.category}`).toLowerCase().includes(q));
 document.getElementById("count").textContent=`${shown.length} प्रोडक्ट`;
 grid.innerHTML=shown.length?shown.map(p=>`<article class="card"><div class="photo">${p.image?`<img src="${safe(p.image)}" alt="">`:p.emoji||"🛍️"}</div><div class="card-body"><span class="store">${safe(p.store)} · ${safe(p.category)}</span><h3>${safe(p.name)}</h3><div class="price">${safe(p.price||"स्टोर पर कीमत देखें")}</div><a href="${safe(p.link)}" target="_blank" rel="noopener sponsored">स्टोर पर देखें ↗</a></div></article>`).join(""):'<div class="empty">कोई प्रोडक्ट नहीं मिला। दूसरा शब्द खोजें।</div>';
}
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.getElementById("search").addEventListener("input",render);
document.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>{document.querySelector(".chip.active").classList.remove("active");b.classList.add("active");category=b.dataset.category;render();}));
document.getElementById("addForm").addEventListener("submit",e=>{
 e.preventDefault();
 const p={id:Date.now(),name:pName.value,price:pPrice.value,store:pStore.value,category:pCategory.value,image:pImage.value,link:pLink.value};
 const custom=JSON.parse(localStorage.getItem("sd_products")||"[]");custom.push(p);localStorage.setItem("sd_products",JSON.stringify(custom));products.push(p);e.target.reset();render();alert("प्रोडक्ट इस डिवाइस में जोड़ दिया गया।");
});
document.getElementById("year").textContent=new Date().getFullYear();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
let deferredPrompt;const installBtn=document.getElementById("installBtn");
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;installBtn.hidden=false;});
installBtn.addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;installBtn.hidden=true;});
render();
