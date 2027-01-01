/* Smart Ration Manager - application controller */
(function () {
  "use strict";
  let state = RationData.load();
  let currentPage = "dashboard";
  let modalHandler = null;
  const $ = (s, root=document) => root.querySelector(s);
  const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK",{maximumFractionDigits:2});
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const save = () => RationData.save(state);
  const sum = arr => arr.reduce((a,b)=>a+Number(b||0),0);
  const lowItems = () => state.products.filter(p => Number(p.stock) <= Number(p.min));
  const pageTitles = {dashboard:"Dashboard",lists:"Shopping lists",inventory:"Inventory",products:"Products",purchases:"Purchase history",stores:"Stores",reports:"Reports",budget:"Budget management",settings:"Settings"};
  function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2400)}
  function persist(){save();updateHeader()}
  function updateHeader(){
    const name=state.profile.name||"User";
    $("#headerName").textContent=name;
    $("#headerAvatar").textContent=name.trim().charAt(0).toUpperCase()||"U";
    $("#notificationDot").style.display=state.notifications.some(n=>!n.read)?"block":"none";
  }
  function pageHead(title,sub,action=""){return `<div class="page-heading"><div><p class="eyebrow">HOUSEHOLD MANAGEMENT</p><h1>${title}</h1><p>${sub}</p></div>${action}</div>`}
  function stat(label,value,foot,icon){return `<div class="card stat-card"><div class="stat-top">${label}<span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`}
  function empty(title,desc,icon="＋"){return `<div class="empty-state"><div class="empty-icon">${icon}</div><strong>${title}</strong>${desc}</div>`}
  function table(headers,rows){return `<div class="card table-wrap"><table class="data-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}">${empty("Nothing here yet","Add a record to get started.")}</td></tr>`}</tbody></table></div>`}
  function itemStatus(item){return item.status==="Purchased"?'<span class="pill green">Purchased</span>':item.status==="Unavailable"?'<span class="pill red">Unavailable</span>':item.status==="Partially Purchased"?'<span class="pill orange">Partial</span>':'<span class="pill">Pending</span>'}
  function dashboard(){
    const spent=sum(state.purchases.filter(p=>p.date.slice(0,7)===RationData.today().slice(0,7)).map(p=>p.total));
    const active=state.lists.filter(l=>l.status!=="Completed");
    const low=lowItems();
    const recent=[...state.purchases].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
    return pageHead("Good day, "+esc(state.profile.name||"there")+" 👋","Here is your household shopping and inventory overview.",`<button class="button primary" data-action="new-list">＋ New shopping list</button>`)
    +`<div class="stat-grid">${stat("This month spending",money(spent),"Recorded purchases","↗")}${stat("Monthly budget",money(state.profile.budget),"Your planned limit","◎")}${stat("Inventory products",state.products.length,"Tracked products","▤")}${stat("Low stock items",low.length,low.length?"Need your attention":"Stock levels look good","!")}</div>
    <div class="dashboard-grid">
      <section class="card panel"><div class="panel-head"><div><h2>Active shopping lists</h2><p>Your current shopping tasks</p></div><button class="text-link" data-page="lists">View all →</button></div>
      ${active.length?active.slice(0,5).map(l=>`<div class="list-row"><div class="row-main"><strong>${esc(l.name)}</strong><small>${esc(l.store||"No store selected")} · ${l.items.length} items</small></div><div class="row-right"><span class="pill">${l.items.filter(i=>i.status==="Purchased").length}/${l.items.length} done</span><button class="text-link" data-open-list="${l.id}">Open</button></div></div>`).join(""):empty("No active shopping lists","Create a list before your next grocery trip.")}</section>
      <section class="card panel"><div class="panel-head"><div><h2>Quick actions</h2><p>Common household tasks</p></div></div><div class="quick-grid"><button class="quick-action" data-action="new-list"><span class="quick-symbol">☷</span><b>Create shopping list</b><small>Plan your next trip</small></button><button class="quick-action" data-action="new-product"><span class="quick-symbol">◇</span><b>Add a product</b><small>Track a household item</small></button><button class="quick-action" data-page="inventory"><span class="quick-symbol">▤</span><b>Update inventory</b><small>Review current stock</small></button><button class="quick-action" data-page="reports"><span class="quick-symbol">▥</span><b>View reports</b><small>Understand spending</small></button></div></section>
      <section class="card panel"><div class="panel-head"><div><h2>Stock attention</h2><p>Products at or below their minimum level</p></div><button class="text-link" data-page="inventory">Inventory →</button></div>
      ${low.length?low.slice(0,5).map(p=>`<div class="list-row"><div class="row-main"><strong>${esc(p.name)}</strong><small>${esc(p.category)} · Minimum ${p.min} ${esc(p.unit)}</small></div><div class="row-right"><span class="pill ${p.stock<=0?"red":"orange"}">${p.stock} ${esc(p.unit)} left</span></div></div>`).join(""):empty("All stock levels are healthy","No products currently need restocking.","✓")}</section>
      <section class="card panel"><div class="panel-head"><div><h2>Recent purchases</h2><p>Your latest recorded shopping</p></div><button class="text-link" data-page="purchases">View history →</button></div>
      ${recent.length?recent.map(p=>`<div class="list-row"><div class="row-main"><strong>${esc(p.store||"Purchase")}</strong><small>${esc(p.date)} · ${p.items.length} items</small></div><span class="amount">${money(p.total)}</span></div>`).join(""):empty("No purchases recorded","Completed shopping lists will appear here.")}</section>
    </div>`;
  }
  function listsPage(){
    const rows=state.lists.map(l=>`<tr><td><strong>${esc(l.name)}</strong><br><span class="stat-foot">${esc(l.notes||"")}</span></td><td>${esc(l.date)}</td><td>${esc(l.store||"—")}</td><td>${l.items.length}</td><td>${itemStatus({status:l.status})}</td><td><div class="table-actions"><button data-open-list="${l.id}">Open</button><button data-delete-list="${l.id}">Delete</button></div></td></tr>`).join("");
    return pageHead("Shopping lists","Plan, manage and complete your household shopping.",`<button class="button primary" data-action="new-list">＋ Create list</button>`)
      +`<div class="toolbar"><input class="search" id="listSearch" placeholder="Search shopping lists..."><span class="pill">${state.lists.length} total lists</span></div><div id="listTable">${table(["LIST","DATE","STORE","ITEMS","STATUS","ACTIONS"],rows)}</div>`;
  }
  function listDetail(id){
    const l=state.lists.find(x=>x.id===id); if(!l){currentPage="lists";render();return ""}
    const rows=l.items.map(i=>`<tr><td><strong>${esc(i.name)}</strong>${i.priority?'<br><span class="pill orange">Essential</span>':""}</td><td>${i.qty} ${esc(i.unit)}</td><td>${money(i.estimated||0)}</td><td>${itemStatus(i)}</td><td><div class="table-actions"><button data-toggle-item="${i.id}" data-list-id="${l.id}">${i.status==="Purchased"?"Undo":"✓ Bought"}</button><button data-unavailable="${i.id}" data-list-id="${l.id}">Not found</button><button data-edit-list-item="${i.id}" data-list-id="${l.id}">Edit</button></div></td></tr>`).join("");
    return pageHead(esc(l.name),"Shopping list details and item status.",`<button class="button secondary" data-page="lists">← All lists</button> <button class="button primary" data-action="add-list-item" data-id="${l.id}">＋ Add item</button>`)
    +`<div class="stat-grid">${stat("Total items",l.items.length,"Items in this list","☷")}${stat("Purchased",l.items.filter(i=>i.status==="Purchased").length,"Completed items","✓")}${stat("Estimated total",money(sum(l.items.map(i=>i.estimated))),"Based on estimates","↗")}${stat("Store",esc(l.store||"Not selected"),"Shopping destination","⌂")}</div>
    <div class="card panel"><div class="panel-head"><div><h2>Shopping items</h2><p>Mark items as purchased as you shop.</p></div><button class="button secondary small" data-action="complete-list" data-id="${l.id}">Complete shopping</button></div>${table(["PRODUCT","QUANTITY","EST. PRICE","STATUS","ACTIONS"],rows)}</div>`;
  }
  function inventoryPage(){
    const rows=state.products.map(p=>`<tr><td><strong>${esc(p.name)}</strong><br><span class="stat-foot">${esc(p.category)}</span></td><td>${p.stock} ${esc(p.unit)}</td><td>${p.min} ${esc(p.unit)}</td><td>${money(p.price)}</td><td>${p.stock<=0?'<span class="pill red">Out of stock</span>':p.stock<=p.min?'<span class="pill orange">Low stock</span>':'<span class="pill green">In stock</span>'}</td><td><div class="table-actions"><button data-stock="${p.id}">Adjust</button><button data-edit-product="${p.id}">Edit</button></div></td></tr>`).join("");
    return pageHead("Inventory","Monitor available quantities and restock items.",`<button class="button primary" data-action="new-product">＋ Add product</button>`)
    +`<div class="stat-grid">${stat("Total products",state.products.length,"Tracked products","◇")}${stat("Healthy stock",state.products.filter(p=>p.stock>p.min).length,"Above minimum","✓")}${stat("Low stock",lowItems().filter(p=>p.stock>0).length,"Restock soon","!")}${stat("Out of stock",state.products.filter(p=>p.stock<=0).length,"Currently unavailable","×")}</div>
    <div class="toolbar"><input class="search" id="inventorySearch" placeholder="Search inventory..."><select class="search" id="stockFilter"><option value="all">All stock statuses</option><option value="low">Low stock</option><option value="out">Out of stock</option><option value="healthy">In stock</option></select></div><div id="inventoryTable">${table(["PRODUCT","AVAILABLE","MINIMUM","LAST PRICE","STATUS","ACTIONS"],rows)}</div>`;
  }
  function productsPage(){
    const rows=state.products.map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category)}</td><td>${esc(p.unit)}</td><td>${money(p.price)}</td><td>${p.stock} ${esc(p.unit)}</td><td><div class="table-actions"><button data-edit-product="${p.id}">Edit</button><button data-delete-product="${p.id}">Delete</button></div></td></tr>`).join("");
    return pageHead("Products","Manage the household product catalogue and default units.",`<button class="button primary" data-action="new-product">＋ Add product</button>`)
    +`<div class="toolbar"><input class="search" id="productSearch" placeholder="Search products..."><span class="pill">${state.products.length} products</span></div><div id="productTable">${table(["PRODUCT","CATEGORY","UNIT","LAST PRICE","STOCK","ACTIONS"],rows)}</div>`;
  }
  function purchasesPage(){
    const rows=[...state.purchases].sort((a,b)=>b.date.localeCompare(a.date)).map(p=>`<tr><td><strong>${esc(p.store||"Purchase")}</strong></td><td>${esc(p.date)}</td><td>${p.items.length}</td><td>${money(p.total)}</td><td><span class="pill green">Recorded</span></td><td><button class="text-link" data-view-purchase="${p.id}">Details</button></td></tr>`).join("");
    return pageHead("Purchase history","A reliable record of completed household purchases.")
    +`<div class="stat-grid">${stat("Total purchases",state.purchases.length,"All recorded receipts","↗")}${stat("Total spent",money(sum(state.purchases.map(p=>p.total))),"Across all recorded purchases","Rs")}${stat("This month",money(sum(state.purchases.filter(p=>p.date.slice(0,7)===RationData.today().slice(0,7)).map(p=>p.total))),"Current month","◎")}${stat("Stores used",new Set(state.purchases.map(p=>p.store).filter(Boolean)).size,"Unique store names","⌂")}</div>
    ${table(["STORE","DATE","ITEMS","TOTAL","STATUS","DETAILS"],rows)}`;
  }
  function storesPage(){
    const rows=state.stores.map(s=>`<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.address||"—")}</td><td>${esc(s.phone||"—")}</td><td>${state.purchases.filter(p=>p.store===s.name).length}</td><td><div class="table-actions"><button data-edit-store="${s.id}">Edit</button><button data-delete-store="${s.id}">Delete</button></div></td></tr>`).join("");
    return pageHead("Stores","Keep store details and compare where you shop.",`<button class="button primary" data-action="new-store">＋ Add store</button>`)
    +table(["STORE NAME","ADDRESS","PHONE","PURCHASES","ACTIONS"],rows);
  }
  function reportsPage(){
    const months={};state.purchases.forEach(p=>{const k=p.date.slice(0,7);months[k]=(months[k]||0)+Number(p.total)});
    const entries=Object.entries(months).sort((a,b)=>b[0].localeCompare(a[0]));
    const max=Math.max(1,...entries.map(x=>x[1]));
    const productPrices={};state.purchases.forEach(p=>p.items.forEach(i=>{(productPrices[i.name]??=[]).push(Number(i.unitPrice||0))}));
    return pageHead("Reports & analytics","Understand your household spending and purchase patterns.")
    +`<div class="stat-grid">${stat("Lifetime spending",money(sum(state.purchases.map(p=>p.total))),"All recorded purchases","↗")}${stat("Purchase records",state.purchases.length,"Completed purchases","▤")}${stat("Average purchase",money(state.purchases.length?sum(state.purchases.map(p=>p.total))/state.purchases.length:0),"Average recorded bill","◎")}${stat("Tracked products",state.products.length,"In product catalogue","◇")}</div>
    <div class="dashboard-grid"><section class="card panel"><div class="panel-head"><div><h2>Monthly spending</h2><p>Based on saved purchase records</p></div></div>${entries.length?`<div class="bar-list">${entries.map(([m,v])=>`<div class="bar-item"><span>${esc(m)}</span><div class="bar-track"><span style="width:${v/max*100}%"></span></div><strong>${money(v)}</strong></div>`).join("")}</div>`:empty("No report data yet","Record a purchase to see monthly analytics.")}</section>
    <section class="card panel"><div class="panel-head"><div><h2>Price overview</h2><p>Latest saved unit prices</p></div></div>${state.products.length?state.products.map(p=>`<div class="metric-line"><span>${esc(p.name)}</span><strong>${money(p.price)} / ${esc(p.unit)}</strong></div>`).join(""):empty("No products","Add products to track prices.")}</section></div>`;
  }
  function budgetPage(){
    const month=RationData.today().slice(0,7),spent=sum(state.purchases.filter(p=>p.date.slice(0,7)===month).map(p=>p.total)),budget=Number(state.profile.budget||0),pct=budget?Math.min(100,spent/budget*100):0;
    return pageHead("Budget management","Set a monthly limit and keep household spending on track.",`<button class="button primary" data-action="edit-budget">Edit budget</button>`)
    +`<div class="dashboard-grid"><section class="card panel"><div class="panel-head"><div><h2>Monthly budget</h2><p>${esc(month)} spending overview</p></div><span class="pill ${spent>budget?"red":"green"}">${budget&&spent>budget?"Over budget":"Within budget"}</span></div><div class="stat-value">${money(spent)}</div><div class="stat-foot">Spent of ${money(budget)} planned budget</div><div class="progress"><span style="width:${pct}%"></span></div><div class="metric-line section-gap"><span>Spent</span><strong>${money(spent)}</strong></div><div class="metric-line"><span>Remaining</span><strong>${money(Math.max(0,budget-spent))}</strong></div><div class="metric-line"><span>Usage</span><strong>${pct.toFixed(1)}%</strong></div></section>
    <section class="card panel"><div class="panel-head"><div><h2>Budget guidance</h2><p>Keep an eye on the monthly limit</p></div></div><div class="notice">Your spending is calculated from saved purchase records. Complete and save shopping purchases to keep this figure up to date. Category-wise budgets can be added in a later development phase.</div></section></div>`;
  }
  function settingsPage(){
    return pageHead("Settings","Manage your profile, household and application data.")
    +`<section class="card settings-card"><h2>Profile & household</h2><p>These details appear in your workspace.</p><div class="settings-row"><span>Display name</span><input id="settingName" value="${esc(state.profile.name)}"></div><div class="settings-row"><span>Household name</span><input id="settingHouse" value="${esc(state.profile.household)}"></div><div class="settings-row"><span>Monthly budget (PKR)</span><input id="settingBudget" type="number" min="0" value="${Number(state.profile.budget)}"></div><div class="settings-row"><span></span><button class="button primary small" id="saveProfile">Save profile</button></div></section>
    <section class="card settings-card"><h2>Data management</h2><p>Keep a portable backup of your household records.</p><div class="settings-row"><span>Export complete backup</span><button class="button secondary small" id="exportData">Download JSON</button></div><div class="settings-row"><span>Restore from backup</span><label class="button secondary small">Choose JSON<input id="importData" type="file" accept="application/json" hidden></label></div><div class="settings-row"><span>Clear all application data</span><button class="button danger small" id="resetData">Reset data</button></div></section>
    <div class="notice">Current version stores data locally in this browser on this device. Clearing browser site data or using another device will not automatically sync records. Export backups regularly. Shared family access and cloud synchronisation require a future backend.</div>`;
  }
  function render(){
    $("#pageName").textContent=pageTitles[currentPage]||"Shopping list";
    document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===currentPage));
    const content=$("#appContent");
    const views={dashboard,lists:listsPage,inventory:inventoryPage,products:productsPage,purchases:purchasesPage,stores:storesPage,reports:reportsPage,budget:budgetPage,settings:settingsPage};
    content.innerHTML=currentPage==="list-detail"?listDetail(window.activeListId):(views[currentPage]||dashboard)();
    updateHeader();
  }
  function field(name,label,type="text",value="",opts={}){let html=`<div class="field ${opts.full?"full":""}"><label for="f_${name}">${label}</label>`;
    if(type==="select")html+=`<select id="f_${name}" name="${name}">${opts.options.map(o=>`<option value="${esc(o)}" ${String(value)===String(o)?"selected":""}>${esc(o)}</option>`).join("")}</select>`;
    else if(type==="textarea")html+=`<textarea id="f_${name}" name="${name}">${esc(value)}</textarea>`;
    else html+=`<input id="f_${name}" name="${name}" type="${type}" value="${esc(value)}" ${opts.min!==undefined?`min="${opts.min}"`:""} ${opts.step?`step="${opts.step}"`:""} ${opts.required?"required":""}>`;
    return html+"</div>";}
  function openModal(title,fields,handler,eyebrow="DETAILS"){
    modalHandler=handler;$("#modalTitle").textContent=title;$("#modalEyebrow").textContent=eyebrow;$("#modalFields").innerHTML=fields;$("#modalBackdrop").classList.remove("hidden");
  }
  function closeModal(){$("#modalBackdrop").classList.add("hidden");modalHandler=null;$("#modalForm").reset()}
  function showNewList(){
    const stores=state.stores.map(s=>s.name);openModal("Create shopping list",field("name","List name","text","Monthly groceries",{required:true})+field("date","Shopping date","date",RationData.today(),{required:true})+field("store","Store","select","",{options:["",...stores]})+field("notes","Notes","textarea","",{full:true}),v=>{
      const list={id:RationData.uid(),name:v.name,date:v.date,store:v.store,notes:v.notes,items:[],status:"Active"};state.lists.unshift(list);persist();render();toast("Shopping list created");
    },"NEW SHOPPING LIST");
  }
  function showProduct(product){
    const p=product||{};openModal(product?"Edit product":"Add product",field("name","Product name","text",p.name||"",{required:true})+field("category","Category","text",p.category||"Groceries")+field("unit","Default unit","select",p.unit||"pcs",{options:["kg","g","L","ml","pcs","dozen","packet","box","bottle","bag","carton","bundle"]})+field("stock","Current stock","number",p.stock??0,{min:0,step:"0.01"})+field("min","Minimum stock","number",p.min??1,{min:0,step:"0.01"})+field("price","Last unit price (PKR)","number",p.price??0,{min:0,step:"0.01"})+field("brand","Brand (optional)","text",p.brand||"")+field("notes","Notes","textarea",p.notes||"",{full:true}),v=>{
      const obj={...p,id:p.id||RationData.uid(),...v,stock:Number(v.stock),min:Number(v.min),price:Number(v.price)};const idx=state.products.findIndex(x=>x.id===obj.id);if(idx>=0)state.products[idx]=obj;else state.products.push(obj);persist();render();toast("Product saved");
    },"PRODUCT DETAILS");
  }
  function showAddItem(listId){
    const l=state.lists.find(x=>x.id===listId);if(!l)return;
    openModal("Add shopping item",field("name","Product","select","",{options:["",...state.products.map(p=>p.name)]})+field("qty","Required quantity","number",1,{min:0.01,step:"0.01",required:true})+field("unit","Unit","select","kg",{options:["kg","g","L","ml","pcs","dozen","packet","box","bottle","bag","carton","bundle"]})+field("estimated","Estimated unit price (PKR)","number",0,{min:0,step:"0.01"})+`<div class="field full"><label class="checkline"><input name="priority" type="checkbox"> Mark as essential</label></div>`,v=>{
      const product=state.products.find(p=>p.name===v.name);l.items.push({id:RationData.uid(),name:v.name||"New item",qty:Number(v.qty),unit:v.unit,estimated:Number(v.estimated),priority:$("#modalFields input[name=priority]").checked,status:"Pending",productId:product?.id||null});persist();render();toast("Item added to list");
    },"SHOPPING ITEM");
  }
  function showStore(store){
    const s=store||{};openModal(store?"Edit store":"Add store",field("name","Store name","text",s.name||"",{required:true})+field("address","Address","text",s.address||"")+field("phone","Phone","tel",s.phone||"")+field("notes","Notes","textarea",s.notes||"",{full:true}),v=>{
      const obj={...s,id:s.id||RationData.uid(),...v};const idx=state.stores.findIndex(x=>x.id===obj.id);if(idx>=0)state.stores[idx]=obj;else state.stores.push(obj);persist();render();toast("Store saved");
    },"STORE DETAILS");
  }
  function finishList(id){
    const l=state.lists.find(x=>x.id===id);if(!l)return;
    const bought=l.items.filter(i=>i.status==="Purchased"||i.status==="Partially Purchased");
    if(!bought.length){toast("Mark at least one item as purchased first");return}
    const fields=field("date","Purchase date","date",RationData.today(),{required:true})+field("store","Store","select",l.store||"",{options:["",...state.stores.map(s=>s.name)]})+field("discount","Discount (PKR)","number",0,{min:0,step:"0.01"})+field("notes","Purchase notes","textarea","",{full:true});
    openModal("Complete shopping & save purchase",fields,v=>{
      let total=0;const items=bought.map(i=>{const unitPrice=Number(i.estimated||0);const lineTotal=unitPrice*Number(i.qty);total+=lineTotal;const product=state.products.find(p=>p.id===i.productId)||state.products.find(p=>p.name===i.name);if(product){product.stock=Number(product.stock)+Number(i.qty);product.price=unitPrice||product.price;}return {name:i.name,qty:i.qty,unit:i.unit,unitPrice,total:lineTotal,productId:product?.id||null}});
      total=Math.max(0,total-Number(v.discount||0));state.purchases.push({id:RationData.uid(),date:v.date,store:v.store||l.store||"",items,total,discount:Number(v.discount||0),notes:v.notes});l.status="Completed";persist();render();toast("Purchase saved and inventory updated");
    },"PURCHASE SUMMARY");
  }
  function bindPageEvents(){
    const ls=$("#listSearch");if(ls)ls.addEventListener("input",()=>{const q=ls.value.toLowerCase();$("#listTable").innerHTML=table(["LIST","DATE","STORE","ITEMS","STATUS","ACTIONS"],state.lists.filter(l=>l.name.toLowerCase().includes(q)).map(l=>`<tr><td><strong>${esc(l.name)}</strong></td><td>${esc(l.date)}</td><td>${esc(l.store||"—")}</td><td>${l.items.length}</td><td>${itemStatus({status:l.status})}</td><td><div class="table-actions"><button data-open-list="${l.id}">Open</button><button data-delete-list="${l.id}">Delete</button></div></td></tr>`).join(""))});
    const ps=$("#productSearch");if(ps)ps.addEventListener("input",()=>{const q=ps.value.toLowerCase();$("#productTable").innerHTML=table(["PRODUCT","CATEGORY","UNIT","LAST PRICE","STOCK","ACTIONS"],state.products.filter(p=>p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q)).map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category)}</td><td>${esc(p.unit)}</td><td>${money(p.price)}</td><td>${p.stock} ${esc(p.unit)}</td><td><div class="table-actions"><button data-edit-product="${p.id}">Edit</button><button data-delete-product="${p.id}">Delete</button></div></td></tr>`).join(""))});
    const is=$("#inventorySearch"),filter=$("#stockFilter");const applyInv=()=>{if(!$("#inventoryTable"))return;const q=(is?.value||"").toLowerCase(),f=filter?.value||"all";const arr=state.products.filter(p=>(p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q))&&(f==="all"||(f==="low"&&p.stock>0&&p.stock<=p.min)||(f==="out"&&p.stock<=0)||(f==="healthy"&&p.stock>p.min)));$("#inventoryTable").innerHTML=table(["PRODUCT","AVAILABLE","MINIMUM","LAST PRICE","STATUS","ACTIONS"],arr.map(p=>`<tr><td><strong>${esc(p.name)}</strong><br><span class="stat-foot">${esc(p.category)}</span></td><td>${p.stock} ${esc(p.unit)}</td><td>${p.min} ${esc(p.unit)}</td><td>${money(p.price)}</td><td>${p.stock<=0?'<span class="pill red">Out of stock</span>':p.stock<=p.min?'<span class="pill orange">Low stock</span>':'<span class="pill green">In stock</span>'}</td><td><div class="table-actions"><button data-stock="${p.id}">Adjust</button><button data-edit-product="${p.id}">Edit</button></div></td></tr>`).join(""))};is?.addEventListener("input",applyInv);filter?.addEventListener("change",applyInv);
    $("#saveProfile")?.addEventListener("click",()=>{state.profile.name=$("#settingName").value.trim()||"User";state.profile.household=$("#settingHouse").value.trim()||"My Household";state.profile.budget=Math.max(0,Number($("#settingBudget").value));persist();toast("Profile updated")});
    $("#exportData")?.addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="smart-ration-backup-"+RationData.today()+".json";a.click();URL.revokeObjectURL(a.href);toast("Backup downloaded")});
    $("#importData")?.addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!parsed.products||!parsed.lists||!parsed.purchases)throw Error("Invalid backup");state=parsed;persist();render();toast("Backup restored")}catch(_){toast("Invalid backup file")}});
    $("#resetData")?.addEventListener("click",()=>{if(confirm("This will remove all locally saved app data. Continue?")){localStorage.removeItem(RationData.KEY);state=RationData.load();render();toast("Application data reset")}});
  }
  document.addEventListener("click",e=>{
    const nav=e.target.closest("[data-page]");if(nav){e.preventDefault();currentPage=nav.dataset.page;$("#sidebar").classList.remove("open");render();return}
    const act=e.target.closest("[data-action]");if(act){const a=act.dataset.action;if(a==="new-list")showNewList();if(a==="new-product")showProduct();if(a==="new-store")showStore();if(a==="add-list-item")showAddItem(act.dataset.id);if(a==="complete-list")finishList(act.dataset.id);if(a==="edit-budget")openModal("Set monthly budget",field("budget","Monthly budget (PKR)","number",state.profile.budget,{min:0}),v=>{state.profile.budget=Number(v.budget);persist();render();toast("Budget updated")});return}
    const open=e.target.closest("[data-open-list]");if(open){window.activeListId=open.dataset.openList;currentPage="list-detail";render();return}
    const delL=e.target.closest("[data-delete-list]");if(delL&&confirm("Delete this shopping list?")){state.lists=state.lists.filter(l=>l.id!==delL.dataset.deleteList);persist();render();toast("List deleted");return}
    const toggle=e.target.closest("[data-toggle-item]");if(toggle){const l=state.lists.find(x=>x.id===toggle.dataset.listId),i=l?.items.find(x=>x.id===toggle.dataset.toggleItem);if(i)i.status=i.status==="Purchased"?"Pending":"Purchased";persist();render();return}
    const un=e.target.closest("[data-unavailable]");if(un){const l=state.lists.find(x=>x.id===un.dataset.listId),i=l?.items.find(x=>x.id===un.dataset.unavailable);if(i)i.status="Unavailable";persist();render();return}
    const editI=e.target.closest("[data-edit-list-item]");if(editI){const l=state.lists.find(x=>x.id===editI.dataset.listId),i=l?.items.find(x=>x.id===editI.dataset.editListItem);if(i)openModal("Edit shopping item",field("qty","Quantity","number",i.qty,{min:0.01,step:"0.01"})+field("estimated","Estimated unit price","number",i.estimated,{min:0,step:"0.01"})+field("status","Status","select",i.status,{options:["Pending","Purchased","Unavailable","Partially Purchased","Skipped"]}),v=>{i.qty=Number(v.qty);i.estimated=Number(v.estimated);i.status=v.status;persist();render();toast("Item updated")});return}
    const ep=e.target.closest("[data-edit-product]");if(ep){const p=state.products.find(x=>x.id===ep.dataset.editProduct);if(p)showProduct(p);return}
    const dp=e.target.closest("[data-delete-product]");if(dp&&confirm("Delete this product?")){state.products=state.products.filter(p=>p.id!==dp.dataset.deleteProduct);persist();render();toast("Product deleted");return}
    const stock=e.target.closest("[data-stock]");if(stock){const p=state.products.find(x=>x.id===stock.dataset.stock);if(p)openModal("Adjust stock: "+p.name,field("change","Quantity change (+ add / - use)","number",0,{step:"0.01"})+field("reason","Reason","select","Used",{options:["Used","Wasted","Stock correction","Extra stock"]}),v=>{p.stock=Math.max(0,Number(p.stock)+Number(v.change));persist();render();toast("Stock adjusted")});return}
    const es=e.target.closest("[data-edit-store]");if(es){const s=state.stores.find(x=>x.id===es.dataset.editStore);if(s)showStore(s);return}
    const ds=e.target.closest("[data-delete-store]");if(ds&&confirm("Delete this store?")){state.stores=state.stores.filter(s=>s.id!==ds.dataset.deleteStore);persist();render();return}
    const vp=e.target.closest("[data-view-purchase]");if(vp){const p=state.purchases.find(x=>x.id===vp.dataset.viewPurchase);if(p)openModal("Purchase details",`<div class="field full"><label>Date & store</label><div>${esc(p.date)} · ${esc(p.store||"—")}</div></div><div class="field full"><label>Items</label><div>${p.items.map(i=>`${esc(i.name)} — ${i.qty} ${esc(i.unit)} × ${money(i.unitPrice)} = ${money(i.total)}`).join("<br>")}</div></div><div class="field full"><label>Total</label><strong>${money(p.total)}</strong></div>`,()=>{},"PURCHASE RECORD");$("#saveModal").classList.add("hidden");return}
  });
  $("#modalForm").addEventListener("submit",e=>{e.preventDefault();if(!modalHandler)return;const v=Object.fromEntries(new FormData(e.target).entries());const fn=modalHandler;closeModal();fn(v)});
  $("#closeModal").addEventListener("click",closeModal);$("#cancelModal").addEventListener("click",closeModal);$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal()});
  $("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
  $("#profileButton").addEventListener("click",()=>{currentPage="settings";render()});
  $("#notificationButton").addEventListener("click",()=>{const lows=lowItems();openModal("Notifications",lows.length?lows.map(p=>`<div class="field full"><label>${esc(p.name)}</label><div>${p.stock<=0?"Out of stock":`Only ${p.stock} ${esc(p.unit)} remaining`} — minimum ${p.min} ${esc(p.unit)}</div></div>`).join(""):`<div class="notice">You are all caught up. There are no stock alerts right now.</div>`,()=>{},"HOUSEHOLD ALERTS");$("#saveModal").classList.add("hidden")});
  render();
})();
