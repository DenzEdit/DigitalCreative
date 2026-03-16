// ============================================================
//  DigitalCreative — Shared Cart System
// ============================================================

const DC = (() => {

  // ── Storage helpers ──────────────────────────────────────
  const save  = items => localStorage.setItem('dc_cart', JSON.stringify(items));
  const load  = ()    => JSON.parse(localStorage.getItem('dc_cart') || '[]');

  // ── Public API ───────────────────────────────────────────
  function getItems()  { return load(); }
  function getCount()  { return load().reduce((n, i) => n + i.qty, 0); }
  function getTotal()  { return load().reduce((s, i) => s + i.price * i.qty, 0); }

  function addItem(product) {
    const items = load();
    const idx   = items.findIndex(i => i.id === product.id);
    if (idx > -1) { items[idx].qty += 1; }
    else          { items.push({ ...product, qty: 1 }); }
    save(items);
    refreshBadge();
    showToast(product.name);
    renderCartDrawer();
  }

  function removeItem(id) {
    save(load().filter(i => i.id !== id));
    refreshBadge();
    renderCartDrawer();
  }

  function updateQty(id, delta) {
    const items = load();
    const idx   = items.findIndex(i => i.id === id);
    if (idx === -1) return;
    items[idx].qty += delta;
    if (items[idx].qty < 1) items.splice(idx, 1);
    save(items);
    refreshBadge();
    renderCartDrawer();
  }

  function clearCart() { save([]); refreshBadge(); renderCartDrawer(); }

  // ── Badge ────────────────────────────────────────────────
  function refreshBadge() {
    document.querySelectorAll('.cart-badge').forEach(el => {
      const n = getCount();
      el.textContent = n;
      el.style.display = n > 0 ? 'flex' : 'none';
    });
  }

  // ── Toast ────────────────────────────────────────────────
  function showToast(name) {
    let t = document.getElementById('dc-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'dc-toast';
      document.body.appendChild(t);
    }
    t.textContent = `🛒 "${name}" added to cart!`;
    t.className = 'dc-toast show';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ── Cart Drawer HTML ─────────────────────────────────────
  function renderCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    const items = load();

    if (items.length === 0) {
      drawer.querySelector('.cart-body').innerHTML = `
        <div class="cart-empty">
          <span>🛒</span>
          <p>Your cart is empty</p>
          <small>Add some products to get started!</small>
        </div>`;
      drawer.querySelector('.cart-footer').style.display = 'none';
      return;
    }

    drawer.querySelector('.cart-footer').style.display = 'block';
    drawer.querySelector('.cart-body').innerHTML = items.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <div class="ci-emoji">${item.emoji}</div>
        <div class="ci-info">
          <h5>${item.name}</h5>
          <span class="ci-cat">${item.category}</span>
        </div>
        <div class="ci-right">
          <div class="qty-ctrl">
            <button onclick="DC.updateQty('${item.id}', -1)">−</button>
            <span>${item.qty}</span>
            <button onclick="DC.updateQty('${item.id}', 1)">+</button>
          </div>
          <div class="ci-price">$${(item.price * item.qty).toFixed(2)}</div>
          <button class="ci-remove" onclick="DC.removeItem('${item.id}')" title="Remove">×</button>
        </div>
      </div>`).join('');

    const total = getTotal();
    drawer.querySelector('.cart-total-val').textContent = `$${total.toFixed(2)}`;
  }

  // ── Inject nav cart button + drawer into page ─────────────
  function injectCartUI() {
    // Cart button in nav (replace existing nav-cta or append)
    const nav = document.querySelector('nav');
    if (nav && !nav.querySelector('.cart-btn')) {
      const btn = document.createElement('button');
      btn.className = 'cart-btn';
      btn.setAttribute('onclick', 'DC.toggleDrawer()');
      btn.innerHTML = `🛒 Cart <span class="cart-badge" style="display:none">0</span>`;
      // insert before last nav child
      const lastChild = nav.lastElementChild;
      nav.insertBefore(btn, lastChild);
    }

    // Drawer
    if (!document.getElementById('cart-drawer')) {
      const d = document.createElement('div');
      d.id = 'cart-drawer';
      d.innerHTML = `
        <div class="cart-overlay" onclick="DC.closeDrawer()"></div>
        <div class="cart-panel">
          <div class="cart-head">
            <h3>🛒 Your Cart</h3>
            <button class="cart-close" onclick="DC.closeDrawer()">×</button>
          </div>
          <div class="cart-body"></div>
          <div class="cart-footer" style="display:none">
            <div class="cart-total-row">
              <span>Total</span>
              <strong class="cart-total-val">$0.00</strong>
            </div>
            <button class="checkout-btn" onclick="DC.openCheckout()">Proceed to Checkout →</button>
            <button class="clear-btn" onclick="DC.clearCart()">Clear Cart</button>
          </div>
        </div>`;
      document.body.appendChild(d);
    }

    // Checkout modal
    if (!document.getElementById('checkout-modal')) {
      const m = document.createElement('div');
      m.id = 'checkout-modal';
      m.innerHTML = `
        <div class="modal-overlay" onclick="DC.closeCheckout()"></div>
        <div class="modal-panel">
          <button class="modal-close" onclick="DC.closeCheckout()">×</button>
          <div id="checkout-step-1" class="checkout-step active">
            <div class="checkout-header">
              <h2>Checkout</h2>
              <p>Step 1 of 2 — Your Details</p>
            </div>
            <div class="order-summary" id="order-summary"></div>
            <div class="form-section">
              <h4>Contact Information</h4>
              <div class="form-row">
                <div class="form-group"><label>First Name</label><input type="text" id="f-first" placeholder="Maria"></div>
                <div class="form-group"><label>Last Name</label><input type="text" id="f-last" placeholder="Silva"></div>
              </div>
              <div class="form-group"><label>Email Address</label><input type="email" id="f-email" placeholder="maria@email.com"></div>
            </div>
            <button class="next-btn" onclick="DC.goToPayment()">Continue to Payment →</button>
          </div>

          <div id="checkout-step-2" class="checkout-step">
            <div class="checkout-header">
              <h2>Payment</h2>
              <p>Step 2 of 2 — Secure Checkout</p>
            </div>
            <div class="payment-methods">
              <h4>Choose Payment Method</h4>
              <div class="pay-options">
                <div class="pay-opt active" data-method="card" onclick="DC.selectPayMethod(this,'card')">
                  <span>💳</span><span>Credit / Debit Card</span>
                </div>
                <div class="pay-opt" data-method="paypal" onclick="DC.selectPayMethod(this,'paypal')">
                  <span>🅿️</span><span>PayPal</span>
                </div>
                <div class="pay-opt" data-method="pix" onclick="DC.selectPayMethod(this,'pix')">
                  <span>⚡</span><span>Pix</span>
                </div>
              </div>
            </div>

            <div id="pay-card" class="pay-form active">
              <div class="form-group">
                <label>Card Number</label>
                <input type="text" id="f-card" placeholder="1234 5678 9012 3456" maxlength="19" oninput="DC.fmtCard(this)">
              </div>
              <div class="form-row">
                <div class="form-group"><label>Expiry Date</label><input type="text" id="f-exp" placeholder="MM / YY" maxlength="7" oninput="DC.fmtExp(this)"></div>
                <div class="form-group"><label>CVV</label><input type="text" id="f-cvv" placeholder="123" maxlength="3"></div>
              </div>
              <div class="form-group"><label>Name on Card</label><input type="text" id="f-cname" placeholder="MARIA SILVA"></div>
            </div>

            <div id="pay-paypal" class="pay-form">
              <div class="paypal-box">
                <span>🅿️</span>
                <p>You'll be redirected to PayPal to complete your payment securely.</p>
              </div>
            </div>

            <div id="pay-pix" class="pay-form">
              <div class="pix-box">
                <div class="pix-qr">⚡</div>
                <p>Scan the QR code or copy the Pix key below to pay instantly.</p>
                <div class="pix-key">
                  <code>digitalcreative@pix.com.br</code>
                  <button onclick="DC.copyPix()">Copy</button>
                </div>
              </div>
            </div>

            <div class="secure-badges">
              <span>🔒 SSL Secured</span>
              <span>✅ Instant Download</span>
              <span>💯 Money-back Guarantee</span>
            </div>
            <div class="checkout-nav">
              <button class="back-btn" onclick="DC.goToDetails()">← Back</button>
              <button class="place-btn" onclick="DC.placeOrder()">Place Order →</button>
            </div>
          </div>

          <div id="checkout-step-3" class="checkout-step">
            <div class="success-screen">
              <div class="success-icon">🎉</div>
              <h2>Order Confirmed!</h2>
              <p id="success-msg">Thank you! Your download link has been sent to your email.</p>
              <div class="success-items" id="success-items"></div>
              <button class="done-btn" onclick="DC.closeCheckout(); DC.clearCart();">Continue Shopping →</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(m);
    }

    // Global styles
    if (!document.getElementById('dc-styles')) {
      const s = document.createElement('style');
      s.id = 'dc-styles';
      s.textContent = `
        /* ── Toast ── */
        .dc-toast {
          position:fixed; bottom:2rem; left:50%; transform:translateX(-50%) translateY(80px);
          background:#1A1A2E; color:#fff; padding:0.8rem 1.6rem; border-radius:50px;
          font-family:'Plus Jakarta Sans',sans-serif; font-weight:600; font-size:0.9rem;
          box-shadow:0 8px 30px rgba(0,0,0,0.3); z-index:9999; transition:transform 0.3s ease;
          white-space:nowrap;
        }
        .dc-toast.show { transform:translateX(-50%) translateY(0); }

        /* ── Cart Button ── */
        .cart-btn {
          position:relative; background:#FFD600; color:#1A1A2E; border:none;
          padding:0.6rem 1.4rem; border-radius:50px; font-weight:700;
          font-family:'Plus Jakarta Sans',sans-serif; font-size:0.9rem; cursor:pointer;
          transition:transform 0.2s, background 0.2s; margin-right:0.5rem;
        }
        .cart-btn:hover { transform:scale(1.05); background:#FFC200; }
        .cart-badge {
          position:absolute; top:-6px; right:-6px; background:#FF4D4D; color:#fff;
          width:20px; height:20px; border-radius:50%; font-size:0.7rem; font-weight:700;
          align-items:center; justify-content:center; border:2px solid #0D1B2A;
        }

        /* ── Drawer ── */
        #cart-drawer { position:fixed; inset:0; z-index:1000; pointer-events:none; }
        #cart-drawer.open { pointer-events:all; }
        .cart-overlay { position:absolute; inset:0; background:rgba(0,0,0,0.5); opacity:0; transition:opacity 0.3s; }
        #cart-drawer.open .cart-overlay { opacity:1; }
        .cart-panel {
          position:absolute; top:0; right:0; bottom:0; width:min(420px, 100vw);
          background:#fff; display:flex; flex-direction:column;
          transform:translateX(100%); transition:transform 0.35s cubic-bezier(.4,0,.2,1);
          box-shadow:-8px 0 40px rgba(0,0,0,0.2);
        }
        #cart-drawer.open .cart-panel { transform:translateX(0); }
        .cart-head {
          display:flex; justify-content:space-between; align-items:center;
          padding:1.2rem 1.5rem; border-bottom:2px solid #f0f0f0;
          background:#0D1B2A;
        }
        .cart-head h3 { color:#fff; font-family:'Fraunces',serif; font-size:1.3rem; }
        .cart-close { background:none; border:none; color:#ccc; font-size:1.8rem; cursor:pointer; line-height:1; }
        .cart-body { flex:1; overflow-y:auto; padding:1rem; }
        .cart-empty { text-align:center; padding:3rem 1rem; }
        .cart-empty span { font-size:3rem; display:block; margin-bottom:1rem; opacity:0.4; }
        .cart-empty p { font-weight:700; color:#333; margin-bottom:0.3rem; }
        .cart-empty small { color:#999; font-size:0.85rem; }
        .cart-item {
          display:flex; align-items:center; gap:0.8rem; padding:0.9rem 0.5rem;
          border-bottom:1px solid #f0f0f0;
        }
        .ci-emoji { font-size:2rem; flex-shrink:0; }
        .ci-info { flex:1; min-width:0; }
        .ci-info h5 { font-weight:700; font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ci-cat { font-size:0.75rem; color:#999; }
        .ci-right { display:flex; flex-direction:column; align-items:flex-end; gap:0.3rem; flex-shrink:0; }
        .qty-ctrl { display:flex; align-items:center; gap:0.4rem; }
        .qty-ctrl button { width:26px; height:26px; border-radius:50%; border:2px solid #eee; background:#fff; font-size:1rem; cursor:pointer; font-weight:700; transition:background 0.2s; }
        .qty-ctrl button:hover { background:#FFD600; border-color:#FFD600; }
        .qty-ctrl span { font-weight:700; font-size:0.9rem; min-width:20px; text-align:center; }
        .ci-price { font-weight:900; font-size:0.95rem; color:#0D1B2A; font-family:'Fraunces',serif; }
        .ci-remove { background:none; border:none; color:#ccc; font-size:1.4rem; cursor:pointer; line-height:1; transition:color 0.2s; }
        .ci-remove:hover { color:#FF4D4D; }
        .cart-footer { padding:1rem 1.2rem; border-top:2px solid #f0f0f0; background:#fafafa; }
        .cart-total-row { display:flex; justify-content:space-between; font-weight:700; font-size:1rem; margin-bottom:1rem; }
        .cart-total-val { font-family:'Fraunces',serif; font-size:1.4rem; color:#0D1B2A; }
        .checkout-btn {
          width:100%; padding:1rem; background:#FF4D4D; color:#fff; border:none;
          border-radius:50px; font-family:'Plus Jakarta Sans',sans-serif; font-size:1rem;
          font-weight:700; cursor:pointer; transition:background 0.2s, transform 0.2s;
          margin-bottom:0.5rem;
        }
        .checkout-btn:hover { background:#C62828; transform:translateY(-2px); }
        .clear-btn {
          width:100%; padding:0.6rem; background:none; color:#999; border:none;
          font-family:'Plus Jakarta Sans',sans-serif; font-size:0.85rem; cursor:pointer; transition:color 0.2s;
        }
        .clear-btn:hover { color:#FF4D4D; }

        /* ── Checkout Modal ── */
        #checkout-modal { position:fixed; inset:0; z-index:2000; pointer-events:none; }
        #checkout-modal.open { pointer-events:all; }
        .modal-overlay { position:absolute; inset:0; background:rgba(0,0,0,0.6); opacity:0; transition:opacity 0.3s; }
        #checkout-modal.open .modal-overlay { opacity:1; }
        .modal-panel {
          position:absolute; top:50%; left:50%; transform:translate(-50%,-40%);
          width:min(580px, 96vw); max-height:90vh; overflow-y:auto;
          background:#fff; border-radius:24px; padding:2.5rem 2rem;
          box-shadow:0 30px 80px rgba(0,0,0,0.3);
          opacity:0; transition:transform 0.35s ease, opacity 0.35s ease;
        }
        #checkout-modal.open .modal-panel { transform:translate(-50%,-50%); opacity:1; }
        .modal-close {
          position:absolute; top:1rem; right:1.2rem; background:none; border:none;
          font-size:1.8rem; cursor:pointer; color:#999; line-height:1;
        }
        .checkout-step { display:none; }
        .checkout-step.active { display:block; }
        .checkout-header { margin-bottom:1.5rem; }
        .checkout-header h2 { font-family:'Fraunces',serif; font-size:1.8rem; font-weight:900; }
        .checkout-header p { color:#888; font-size:0.9rem; margin-top:0.3rem; }

        /* Order summary */
        .order-summary { background:#f9f9f9; border-radius:16px; padding:1rem 1.2rem; margin-bottom:1.5rem; }
        .os-item { display:flex; justify-content:space-between; align-items:center; padding:0.5rem 0; border-bottom:1px solid #eee; font-size:0.9rem; }
        .os-item:last-child { border:none; font-weight:700; font-size:1rem; }
        .os-name { display:flex; align-items:center; gap:0.5rem; }

        /* Form */
        .form-section { margin-bottom:1.5rem; }
        .form-section h4 { font-weight:700; margin-bottom:1rem; font-size:0.95rem; color:#555; text-transform:uppercase; letter-spacing:1px; }
        .form-row { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
        .form-group { display:flex; flex-direction:column; gap:0.4rem; margin-bottom:0.8rem; }
        .form-group label { font-size:0.8rem; font-weight:700; color:#555; letter-spacing:0.5px; }
        .form-group input {
          padding:0.8rem 1rem; border:2px solid #eee; border-radius:12px;
          font-family:'Plus Jakarta Sans',sans-serif; font-size:0.9rem; outline:none;
          transition:border-color 0.2s;
        }
        .form-group input:focus { border-color:#FF4D4D; }
        .next-btn, .place-btn {
          width:100%; padding:1rem; background:#FF4D4D; color:#fff; border:none;
          border-radius:50px; font-family:'Plus Jakarta Sans',sans-serif; font-size:1rem;
          font-weight:700; cursor:pointer; transition:background 0.2s, transform 0.2s;
          margin-top:0.5rem;
        }
        .next-btn:hover, .place-btn:hover { background:#C62828; transform:translateY(-2px); }
        .back-btn {
          padding:1rem 2rem; background:#f0f0f0; color:#333; border:none;
          border-radius:50px; font-family:'Plus Jakarta Sans',sans-serif; font-size:1rem;
          font-weight:700; cursor:pointer; transition:background 0.2s;
        }
        .back-btn:hover { background:#e0e0e0; }
        .checkout-nav { display:flex; gap:1rem; margin-top:1rem; }
        .checkout-nav .place-btn { flex:1; }

        /* Payment methods */
        .payment-methods { margin-bottom:1.5rem; }
        .payment-methods h4 { font-weight:700; margin-bottom:0.8rem; font-size:0.95rem; color:#555; text-transform:uppercase; letter-spacing:1px; }
        .pay-options { display:flex; gap:0.8rem; flex-wrap:wrap; margin-bottom:1.5rem; }
        .pay-opt {
          flex:1; min-width:120px; padding:0.8rem 1rem; border:2px solid #eee;
          border-radius:12px; cursor:pointer; display:flex; align-items:center; gap:0.6rem;
          font-weight:600; font-size:0.9rem; transition:all 0.2s;
        }
        .pay-opt:hover { border-color:#FF4D4D; }
        .pay-opt.active { border-color:#FF4D4D; background:#FFF5F5; color:#C62828; }
        .pay-form { display:none; }
        .pay-form.active { display:block; }
        .paypal-box, .pix-box {
          background:#f0f7ff; border:2px dashed #90CAF9; border-radius:16px;
          padding:2rem; text-align:center; margin-bottom:1rem;
        }
        .paypal-box span, .pix-box .pix-qr { font-size:3rem; display:block; margin-bottom:0.8rem; }
        .paypal-box p, .pix-box p { color:#555; font-size:0.9rem; line-height:1.5; }
        .pix-key { display:flex; align-items:center; gap:0.8rem; justify-content:center; margin-top:1rem; flex-wrap:wrap; }
        .pix-key code { background:#fff; border:1px solid #ddd; padding:0.4rem 0.8rem; border-radius:8px; font-size:0.85rem; }
        .pix-key button { background:#1565C0; color:#fff; border:none; padding:0.4rem 1rem; border-radius:8px; cursor:pointer; font-weight:700; font-size:0.85rem; }

        /* Secure badges */
        .secure-badges { display:flex; gap:0.8rem; flex-wrap:wrap; justify-content:center; margin:1rem 0; }
        .secure-badges span { background:#f0f0f0; padding:0.3rem 0.8rem; border-radius:50px; font-size:0.75rem; font-weight:600; color:#555; }

        /* Success */
        .success-screen { text-align:center; padding:1rem 0; }
        .success-icon { font-size:5rem; margin-bottom:1rem; animation:pop 0.5s ease; }
        @keyframes pop { 0%{transform:scale(0)} 60%{transform:scale(1.15)} 100%{transform:scale(1)} }
        .success-screen h2 { font-family:'Fraunces',serif; font-size:2rem; margin-bottom:0.5rem; }
        .success-screen p { color:#666; margin-bottom:1.5rem; }
        .success-items { background:#f9f9f9; border-radius:16px; padding:1rem; margin-bottom:1.5rem; text-align:left; }
        .success-item { display:flex; align-items:center; gap:0.8rem; padding:0.5rem 0; border-bottom:1px solid #eee; font-size:0.9rem; }
        .success-item:last-child { border:none; }
        .done-btn {
          background:#00C9A7; color:#fff; border:none; padding:1rem 2.5rem;
          border-radius:50px; font-family:'Plus Jakarta Sans',sans-serif; font-size:1rem;
          font-weight:700; cursor:pointer; transition:background 0.2s;
        }
        .done-btn:hover { background:#00897B; }
      `;
      document.head.appendChild(s);
    }

    refreshBadge();
    renderCartDrawer();
  }

  // ── Drawer open/close ────────────────────────────────────
  function toggleDrawer() {
    document.getElementById('cart-drawer').classList.toggle('open');
  }
  function closeDrawer() {
    document.getElementById('cart-drawer').classList.remove('open');
  }

  // ── Checkout open/close ───────────────────────────────────
  function openCheckout() {
    closeDrawer();
    renderOrderSummary();
    document.getElementById('checkout-modal').classList.add('open');
    showStep(1);
  }
  function closeCheckout() {
    document.getElementById('checkout-modal').classList.remove('open');
  }

  function showStep(n) {
    document.querySelectorAll('.checkout-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`checkout-step-${n}`).classList.add('active');
  }

  function renderOrderSummary() {
    const items = load();
    const el = document.getElementById('order-summary');
    if (!el) return;
    el.innerHTML = items.map(i => `
      <div class="os-item">
        <span class="os-name">${i.emoji} ${i.name} × ${i.qty}</span>
        <span>$${(i.price * i.qty).toFixed(2)}</span>
      </div>`).join('') +
      `<div class="os-item"><span>Total</span><span>$${getTotal().toFixed(2)}</span></div>`;
  }

  function goToPayment() {
    const first = document.getElementById('f-first')?.value.trim();
    const email = document.getElementById('f-email')?.value.trim();
    if (!first || !email) { alert('Please fill in your name and email.'); return; }
    showStep(2);
  }

  function goToDetails() { showStep(1); }

  function selectPayMethod(el, method) {
    document.querySelectorAll('.pay-opt').forEach(o => o.classList.remove('active'));
    document.querySelectorAll('.pay-form').forEach(f => f.classList.remove('active'));
    el.classList.add('active');
    document.getElementById(`pay-${method}`).classList.add('active');
  }

  function fmtCard(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 16);
    input.value = v.replace(/(.{4})/g, '$1 ').trim();
  }

  function fmtExp(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + ' / ' + v.slice(2);
    input.value = v;
  }

  function placeOrder() {
    const activeMethod = document.querySelector('.pay-opt.active')?.dataset.method;
    if (activeMethod === 'card') {
      const card = document.getElementById('f-card')?.value.replace(/\s/g,'');
      if (!card || card.length < 16) { alert('Please enter a valid card number.'); return; }
      const cvv  = document.getElementById('f-cvv')?.value;
      if (!cvv || cvv.length < 3)  { alert('Please enter your CVV.'); return; }
    }
    const email = document.getElementById('f-email')?.value || 'your email';
    const items = load();
    document.getElementById('success-msg').textContent =
      `Thank you! Your download links have been sent to ${email}.`;
    document.getElementById('success-items').innerHTML = items.map(i =>
      `<div class="success-item"><span>${i.emoji}</span><span>${i.name}</span><span>$${(i.price*i.qty).toFixed(2)}</span></div>`
    ).join('');
    showStep(3);
  }

  function copyPix() {
    navigator.clipboard.writeText('digitalcreative@pix.com.br')
      .then(() => showToast('Pix key copied!'))
      .catch(() => alert('Pix key: digitalcreative@pix.com.br'));
  }

  // ── Init ─────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', injectCartUI);

  return { getItems, getCount, getTotal, addItem, removeItem, updateQty, clearCart,
           toggleDrawer, closeDrawer, openCheckout, closeCheckout,
           goToPayment, goToDetails, selectPayMethod, fmtCard, fmtExp,
           placeOrder, copyPix, refreshBadge, renderCartDrawer };
})();
