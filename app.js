(() => {
const $=id=>document.getElementById(id),cfg=window.SHOP_CONFIG||{};
const configured=cfg.supabaseUrl&&!cfg.supabaseUrl.startsWith("PASTE_")&&cfg.supabaseAnonKey&&!cfg.supabaseAnonKey.startsWith("PASTE_");
let db,products=[],sales=[],items=[];
const money=n=>"රු. "+Number(n||0).toLocaleString("en-LK",{minimumFractionDigits:2,maximumFractionDigits:2});
const today=()=>new Date().toLocaleDateString("en-CA");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const show=(id,v)=>$(id).classList.toggle("hidden",!v);
const setMsg=(id,s)=>$(id).textContent=s;
function init(){
 setTimeout(()=>show("splash",false),1800);
 $("todayLabel").textContent=new Date().toLocaleDateString("si-LK",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
 if(!configured){show("setupNotice",true);setMsg("loginMsg","පළමුව Database setup කරන්න.");return;}
 if(!window.supabase){setMsg("loginMsg","Internet සම්බන්ධතාවය පරීක්ෂා කරන්න.");return;}
 db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 db.auth.getSession().then(async({data:{session}})=>{if(session)await enter();});
 db.auth.onAuthStateChange((_event,session)=>{if(!session){show("appView",false);show("loginView",true);show("logoutBtn",false);}});
}
$("loginForm").onsubmit=async e=>{e.preventDefault();if(!db){setMsg("loginMsg","Supabase setup අවසන් කර නැත.");return;}setMsg("loginMsg","ඇතුළු වෙමින්...");const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error)setMsg("loginMsg",error.message);else await enter();};
$("logoutBtn").onclick=async()=>{await db.auth.signOut();};
async function enter(){show("loginView",false);show("appView",true);show("logoutBtn",true);await refresh();}
async function refresh(){
 const [p,s,i]=await Promise.all([db.from("products").select("*").order("name"),db.from("sales").select("*").order("created_at",{ascending:false}).limit(1500),db.from("sale_items").select("*").limit(5000)]);
 if(p.error||s.error||i.error){alert("දත්ත ලබාගැනීමේ දෝෂය: "+(p.error||s.error||i.error).message);return;}
 products=p.data||[];sales=s.data||[];items=i.data||[];render();
}
function soldMap(){const m={};items.forEach(x=>{m[x.product_id]=(m[x.product_id]||0)+Number(x.quantity);});return m;}
function render(){
 const d=today(),todays=sales.filter(x=>x.sale_date===d),sold=soldMap();
 $("todaySales").textContent=money(todays.reduce((a,x)=>a+Number(x.total),0));
 $("todayProfit").textContent=money(todays.reduce((a,x)=>a+Number(x.profit),0));
 $("todayCount").textContent=todays.length;
 $("todayUnits").textContent=items.filter(x=>todays.some(s=>s.id===x.sale_id)).reduce((a,x)=>a+Number(x.quantity),0);
 $("stockUnits").textContent=products.reduce((a,p)=>a+Number(p.quantity),0);
 $("productCount").textContent=products.length;
 const attention=products.filter(p=>p.quantity===0||p.quantity<=p.min_stock);
 $("attentionCount").textContent=attention.length;
 $("stockSummary").innerHTML=[["تොග ඇත",products.filter(p=>p.quantity>p.min_stock).length],["අඩු තොග",products.filter(p=>p.quantity>0&&p.quantity<=p.min_stock).length],["තොග අවසන්",products.filter(p=>p.quantity===0).length]].map(x=>`<div class="stock-chip"><b>${x[1]}</b><small>${x[0]}</small></div>`).join("");
 $("alertsList").innerHTML=attention.map(p=>`<div class="row"><div><b>${esc(p.name)}</b><small>${esc(p.category)} · ${esc(p.variant||"")} · විකුණූ ${sold[p.id]||0}</small></div><span class="tag ${p.quantity===0?"out":"low"}">${p.quantity===0?"තොග අවසන්":"ඉතිරි "+p.quantity}</span></div>`).join("")||'<p class="muted">අවධානය අවශ්‍ය තොග නැත.</p>';
 const filter=$("stockFilter").value,q=$("productSearch").value.toLowerCase();
 const filtered=products.filter(p=>(p.name+" "+p.category+" "+(p.variant||"")).toLowerCase().includes(q)&&(filter==="all"||(filter==="low"&&p.quantity>0&&p.quantity<=p.min_stock)||(filter==="out"&&p.quantity===0)||(filter==="available"&&p.quantity>0)));
 $("productRows").innerHTML=`<table class="stock-table"><thead><tr><th>භාණ්ඩය</th><th>කාණ්ඩය / Size</th><th>ඉතිරි තොගය</th><th>විකුණූ ප්‍රමාණය</th><th>විකුණුම් මිල</th><th>තත්ත්වය</th></tr></thead><tbody>${filtered.map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category)}<br>${esc(p.variant||"")}</td><td><b>${p.quantity}</b></td><td>${sold[p.id]||0}</td><td>${money(p.sale_price)}</td><td><span class="tag ${p.quantity===0?"out":p.quantity<=p.min_stock?"low":"ok"}">${p.quantity===0?"අවසන්":p.quantity<=p.min_stock?"අඩු තොග":"තිබේ"}</span></td></tr>`).join("")||'<tr><td colspan="6">භාණ්ඩ නැත.</td></tr>'}</tbody></table>`;
 $("saleProduct").innerHTML=products.filter(p=>p.quantity>0).map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(p.variant||"")} (ඉතිරි ${p.quantity})</option>`).join("");
 updateSale();
 $("todaySalesRows").innerHTML=todays.map(s=>`<div class="row"><div><b>${esc(s.receipt_no)}</b><small>${new Date(s.created_at).toLocaleTimeString()} · Cash</small></div><strong>${money(s.total)}</strong></div>`).join("")||'<p class="muted">අද විකුණුම් නැත.</p>';
 renderReport();
}
function updateSale(){const p=products.find(x=>x.id===$("saleProduct").value);if(!p){$("saleStockHint").textContent="විකිණීමට තොග නැත. මුලින් භාණ්ඩ ඇතුළත් කරන්න."; $("salePrice").value="";$("saleTotal").textContent=money(0);return;}$("salePrice").value=p.sale_price;$("saleQty").max=p.quantity;$("saleStockHint").textContent=`දැනට ඉතිරි තොගය: ${p.quantity} · ${p.name}`;calcTotal();}
function calcTotal(){$("saleTotal").textContent=money(Number($("saleQty").value||0)*Number($("salePrice").value||0));}
$("saleProduct").onchange=updateSale;$("saleQty").oninput=calcTotal;$("salePrice").oninput=calcTotal;
$("productForm").onsubmit=async e=>{e.preventDefault();const data={name:$("pname").value.trim(),category:$("pcat").value,variant:$("pvariant").value.trim(),cost_price:Number($("pcost").value),sale_price:Number($("pprice").value),quantity:Number($("pqty").value),min_stock:Number($("pmin").value||0)};const {error}=await db.from("products").insert(data);if(error){alert(error.message);return;}e.target.reset();show("productForm",false);await refresh();};
$("showProductForm").onclick=()=>show("productForm",true);$("cancelProduct").onclick=()=>show("productForm",false);
$("productSearch").oninput=render;$("stockFilter").onchange=render;
$("saleForm").onsubmit=async e=>{e.preventDefault();const p=products.find(x=>x.id===$("saleProduct").value),qty=Number($("saleQty").value),price=Number($("salePrice").value);if(!p||qty<1||qty>p.quantity){alert("කරුණාකර පවතින තොගයට ගැළපෙන ප්‍රමාණයක් දාන්න.");return;}if(price<0){alert("මිල පරීක්ෂා කරන්න.");return;}
 const receipt="DC-"+Date.now().toString().slice(-8);
 const {data:result,error}=await db.rpc("record_cash_sale",{p_product_id:p.id,p_quantity:qty,p_unit_price:price,p_receipt_no:receipt,p_sale_date:today()});
 if(error){alert("විකුණුම සුරැකීමට නොහැකි විය: "+error.message);return;}
 $("saleQty").value=1;await refresh();setMsg("saleMsg","✓ විකුණුම සාර්ථකයි. Receipt: "+receipt);alert("විකුණුම සාර්ථකයි!\\nReceipt: "+receipt);
};
$("reportDate").value=today();$("reportDate").onchange=renderReport;
function renderReport(){if(!$("reportDate"))return;const d=$("reportDate").value||today(),arr=sales.filter(s=>s.sale_date===d);$("reportRevenue").textContent=money(arr.reduce((a,x)=>a+Number(x.total),0));$("reportProfit").textContent=money(arr.reduce((a,x)=>a+Number(x.profit),0));$("reportCount").textContent=arr.length;$("reportRows").innerHTML=arr.map(s=>`<div class="row"><div><b>${esc(s.receipt_no)}</b><small>${new Date(s.created_at).toLocaleString()} · Cash</small></div><strong>${money(s.total)}</strong></div>`).join("")||'<p class="muted">මෙම දිනයේ විකුණුම් නැත.</p>';}
function go(tab){document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".tab").forEach(x=>show(x.id,x.id===tab));window.scrollTo({top:0,behavior:"smooth"});}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>go(b.dataset.tab));document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>go(b.dataset.goto));$("brandHome").onclick=()=>go("dashboard");
init();
})();