/* ========== STILL & SOCIAL CART — SQUARE ========== */
(function(){
  const CART_KEY = "ss_cart";

  /* ---- localStorage helpers ---- */
  function getCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){ return []; } }
  function saveCart(c){ localStorage.setItem(CART_KEY, JSON.stringify(c)); updateBadge(); renderCartDrawer(); }
  function cartCount(){ return getCart().reduce((s, i) => s + i.quantity, 0); }
  function fmt(cents){ return "$" + (cents / 100).toFixed(2); }

  window.ssGetCart = getCart;
  window.ssClearCart = function(){ localStorage.removeItem(CART_KEY); updateBadge(); renderCartDrawer(); };

  /* ---- Cart operations ---- */
  function cartKey(item){
    return item.name + (item.modifier_name ? " — " + item.modifier_name : "");
  }

  function addToCart(item){
    const cart = getCart();
    const key = cartKey(item);
    const idx = cart.findIndex(c => cartKey(c) === key);
    if(idx > -1){ cart[idx].quantity += (item.quantity || 1); }
    else {
      const entry = { name: item.name, price: item.price, quantity: item.quantity || 1, image: item.image || "" };
      if(item.catalog_object_id) entry.catalog_object_id = item.catalog_object_id;
      if(item.modifiers) entry.modifiers = item.modifiers;
      if(item.modifier_name) entry.modifier_name = item.modifier_name;
      cart.push(entry);
    }
    saveCart(cart);
    openCartDrawer();
  }
  window.ssAddToCart = addToCart;

  function updateQty(idx, delta){
    const cart = getCart();
    if(idx < 0 || idx >= cart.length) return;
    cart[idx].quantity += delta;
    if(cart[idx].quantity < 1) cart.splice(idx, 1);
    saveCart(cart);
  }

  function removeItem(idx){
    const cart = getCart();
    cart.splice(idx, 1);
    saveCart(cart);
  }

  /* ---- Badge ---- */
  function updateBadge(){
    const n = cartCount();
    /* Old-style badges (hidden when 0) */
    document.querySelectorAll(".ss-cart-badge").forEach(b => {
      b.textContent = n;
      b.style.display = n > 0 ? "flex" : "none";
    });
    /* Inline badges (always visible, show count) */
    document.querySelectorAll(".ss-cart-badge-inline").forEach(b => {
      b.textContent = n;
    });
  }

  /* ---- Drawer ---- */
  function openCartDrawer(){
    renderCartDrawer();
    const overlay = document.getElementById("cart-drawer-overlay");
    if(overlay) overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  window.ssOpenCartDrawer = openCartDrawer;

  function closeCartDrawer(){
    const overlay = document.getElementById("cart-drawer-overlay");
    if(overlay) overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  /* ---- Render drawer ---- */
  function renderCartDrawer(){
    const body = document.getElementById("cart-drawer-body");
    const footer = document.getElementById("cart-drawer-footer");
    if(!body || !footer) return;

    const cart = getCart();

    if(cart.length === 0){
      body.innerHTML = '<div style="padding: 80px 0; text-align: center; display: flex; flex-direction: column; gap: 28px; align-items: center"><span style="font-family: \'Cormorant Garamond\', serif; font-style: italic; font-size: 20px; color: #6B5F52">Your cart is empty.</span><button type="button" class="lnk" onclick="window.location=\'/shop/\'">Explore the collection</button></div>';
      footer.innerHTML = '';
      return;
    }

    let html = "";
    let subtotal = 0;
    cart.forEach((item, idx) => {
      const lineTotal = item.price * item.quantity;
      subtotal += lineTotal;
      const displayName = item.modifier_name ? item.name : item.name;
      const blendText = item.modifier_name || '';
      html += `<div style="display: flex; gap: 18px; padding: 24px 0; border-bottom: 1px solid #E3DBCF">
        <div style="width: 84px; height: 104px; flex: none; background: #FFFFFF; display: flex; align-items: center; justify-content: center; overflow: hidden">${item.image ? `<img src="${item.image}" alt="" aria-hidden="true" style="width: 100%; height: 100%; object-fit: cover">` : ''}</div>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px">
          <span style="font-family: 'Cormorant Garamond', serif; font-size: 19px">${displayName}</span>
          ${blendText ? `<span style="font-size: 9.5px; color: #6B5F52">${blendText}</span>` : ''}
          <div style="margin-top: auto; display: flex; justify-content: space-between; align-items: center">
            <div style="display: inline-flex; align-items: center; border: 1px solid #CFC4B4">
              <button type="button" data-action="minus" data-idx="${idx}" aria-label="Decrease" style="background: none; border: 0; width: 44px; min-height: 44px; cursor: pointer; color: #2E2A28; font-family: 'DM Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: .24em">&minus;</button>
              <span style="min-width: 22px; text-align: center; font-size: 10.5px">${item.quantity}</span>
              <button type="button" data-action="plus" data-idx="${idx}" aria-label="Increase" style="background: none; border: 0; width: 44px; min-height: 44px; cursor: pointer; color: #2E2A28; font-family: 'DM Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: .24em">+</button>
            </div>
            <span style="font-size: 10.5px">${fmt(lineTotal)}</span>
          </div>
          <button type="button" data-action="remove" data-idx="${idx}" style="align-self: flex-start; background: none; border: 0; padding: 8px 0; color: #6B5F52; cursor: pointer; font-size: 9.5px !important; font-family: 'DM Mono', monospace; text-transform: uppercase; letter-spacing: .24em">Remove</button>
        </div>
      </div>`;
    });
    body.innerHTML = html;

    footer.innerHTML = `
      <div style="display: flex; justify-content: space-between; font-size: 10.5px"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
      <span style="font-size: 9.5px; color: #6B5F52">Shipping calculated at checkout</span>
      <button type="button" class="btn" id="cart-checkout-btn" style="width: 100%; text-align: center">Checkout</button>
    `;

    /* Wire up qty/remove buttons */
    body.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", function(){
        const idx = parseInt(this.dataset.idx);
        if(this.dataset.action === "plus") updateQty(idx, 1);
        else if(this.dataset.action === "minus") updateQty(idx, -1);
        else if(this.dataset.action === "remove") removeItem(idx);
      });
    });

    /* Wire up checkout button */
    const checkoutBtn = document.getElementById("cart-checkout-btn");
    if(checkoutBtn) checkoutBtn.addEventListener("click", startCheckout);
  }

  /* ---- Checkout ---- */
  function startCheckout(){
    const cart = getCart();
    if(cart.length === 0) return;
    window.location.href = "/shop/checkout.html";
  }

  /* ---- Inject UI ---- */
  function injectDrawer(){
    if(document.getElementById("cart-drawer-overlay")) return;

    /* Drawer overlay + panel */
    const drawer = document.createElement("div");
    drawer.id = "cart-drawer-overlay";
    drawer.innerHTML = `<div id="cart-drawer-veil"></div>
      <aside id="cart-drawer" role="dialog" aria-label="Your cart">
        <div style="padding: 32px 40px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E3DBCF">
          <span style="font-family: 'Cormorant Garamond', serif; font-weight: 300; font-size: 22px">Your cart</span>
          <button type="button" class="lnk" id="cart-drawer-close" aria-label="Close cart">Close</button>
        </div>
        <div id="cart-drawer-body" style="flex: 1; overflow-y: auto; padding: 8px 40px"></div>
        <div id="cart-drawer-footer" style="padding: 32px 40px 40px; border-top: 1px solid #E3DBCF; display: flex; flex-direction: column; gap: 20px"></div>
      </aside>`;
    document.body.appendChild(drawer);

    /* Styles */
    const style = document.createElement("style");
    style.textContent = `
      .btn{background:#2E2A28;color:#F8F5EF;border:1px solid #2E2A28;padding:18px 28px;min-height:52px;cursor:pointer;transition:background .3s,color .3s;font-family:'DM Mono',monospace;font-size:10.5px;text-transform:uppercase;letter-spacing:.24em}
      .btn:hover{background:transparent;color:#2E2A28}
      .lnk{font:400 10.5px/1 'DM Mono',monospace;letter-spacing:.24em;text-transform:uppercase;border:0;border-bottom:1px solid #B8AC9B;padding:0 0 8px;background:none;cursor:pointer;color:#2E2A28}
      #cart-drawer-overlay{position:fixed;inset:0;z-index:90;pointer-events:none;opacity:0;transition:opacity .3s}
      #cart-drawer-overlay.open{opacity:1;pointer-events:auto}
      #cart-drawer-veil{position:absolute;inset:0;background:rgba(46, 42, 40, .28)}
      #cart-drawer{position:fixed;top:0;right:0;bottom:0;width:min(440px,100%);background:#F8F5EF;z-index:91;display:flex;flex-direction:column;box-shadow:-30px 0 60px rgba(46, 42, 40, .08);transform:translateX(100%);transition:transform .55s cubic-bezier(.2,.7,.2,1)}
      #cart-drawer-overlay.open #cart-drawer{transform:translateX(0)}
    `;
    document.head.appendChild(style);

    /* Event listeners */
    const closeBtn = document.getElementById("cart-drawer-close");
    const veil = document.getElementById("cart-drawer-veil");

    if(closeBtn) closeBtn.addEventListener("click", closeCartDrawer);
    if(veil) veil.addEventListener("click", closeCartDrawer);

    /* Escape key */
    document.addEventListener("keydown", function(e){
      if(e.key === "Escape"){
        const overlay = document.getElementById("cart-drawer-overlay");
        if(overlay && overlay.classList.contains("open")) closeCartDrawer();
      }
    });

    updateBadge();
    renderCartDrawer();
  }

  /* ---- Init ---- */
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", injectDrawer);
  } else {
    injectDrawer();
  }
})();
