/* Smart Ration Manager - seed data and storage helpers */
(function () {
  "use strict";
  const KEY = "smart_ration_manager_v1";
  const today = () => new Date().toISOString().slice(0, 10);
  const initial = {
    profile: { name: "User", household: "My Household", budget: 30000 },
    products: [
      {id:"p1",name:"Wheat Flour",category:"Grains",unit:"kg",min:2,stock:5,price:180,brand:"",notes:""},
      {id:"p2",name:"Sugar",category:"Groceries",unit:"kg",min:1,stock:1,price:160,brand:"",notes:""},
      {id:"p3",name:"Cooking Oil",category:"Oil & Ghee",unit:"L",min:2,stock:0.5,price:620,brand:"",notes:""},
      {id:"p4",name:"Rice",category:"Grains",unit:"kg",min:2,stock:4,price:310,brand:"",notes:""}
    ],
    lists: [],
    purchases: [],
    stores: [{id:"s1",name:"Local Grocery Store",address:"",phone:"",notes:""}],
    notifications: [],
    settings: { currency:"PKR", lowStockAlerts:true }
  };
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (!saved) return structuredClone(initial);
      return {...structuredClone(initial), ...saved,
        profile:{...initial.profile,...saved.profile},
        settings:{...initial.settings,...saved.settings}};
    } catch (_) { return structuredClone(initial); }
  }
  function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }
  window.RationData = { KEY, today, load, save, uid: () => "id_" + Date.now().toString(36) + Math.random().toString(36).slice(2,7) };
})();
