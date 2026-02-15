<template>
  <div class="app">
    <!-- Payment method popup -->
    <div v-if="paymentPopup === 'method'" class="modal-overlay" @click="closePaymentPopup">
      <div class="modal-card payment-method-modal" @click.stop>
        <h2 class="modal-title">Select Payment Method</h2>
        <div class="payment-method-btns">
          <button type="button" class="payment-method-btn" @click="selectPaymentMethod('qr')">
            <span class="payment-method-icon">📱</span>
            <span>Scan QR code</span>
          </button>
          <button type="button" class="payment-method-btn" @click="selectPaymentMethod('cash')">
            <span class="payment-method-icon">💵</span>
            <span>Cash</span>
          </button>
        </div>
        <button type="button" class="btn-secondary" style="width:100%;margin-top:1rem" @click="closePaymentPopup">Cancel</button>
      </div>
    </div>

    <!-- Cash payment popup -->
    <div v-if="paymentPopup === 'cash'" class="modal-overlay" @click="closePaymentPopup">
      <div class="modal-card cash-payment-modal" @click.stop>
        <h2 class="modal-title">Cash Payment</h2>
        <div class="cash-total-row">
          <span>Total to pay</span>
          <span class="cash-total-value">${{ (pendingOrder?.total ?? 0).toFixed(2) }} USD</span>
        </div>
        <div class="form-group">
          <label class="form-label">Amount received ($)</label>
          <input
            v-model.number="cashReceived"
            type="number"
            step="0.01"
            min="0"
            class="form-input cash-input"
            placeholder="0.00"
          />
        </div>
        <div v-if="cashReceived >= (pendingOrder?.total ?? 0)" class="cash-change-row">
          <span>Change to give</span>
          <span class="cash-change-value">${{ changeAmount.toFixed(2) }} USD</span>
        </div>
        <div v-else-if="cashReceived > 0" class="cash-insufficient">
          Amount received is less than total. Please enter a higher amount.
        </div>
        <div class="modal-actions" style="margin-top:1.25rem">
          <button type="button" class="btn-secondary" @click="closePaymentPopup">Cancel</button>
          <button
            type="button"
            class="btn-primary"
            :disabled="cashReceived < (pendingOrder?.total ?? 0)"
            @click="completeCashPayment"
          >
            Complete Payment
          </button>
        </div>
      </div>
    </div>

    <!-- QR payment popup (dark theme like reference) -->
    <div v-if="paymentPopup === 'qr'" class="modal-overlay qr-overlay" @click="closePaymentPopup">
      <div class="qr-payment-card" @click.stop>
        <div class="qr-card-header">
          <span class="qr-logo">April Coffee</span>
        </div>
        <div class="qr-card-body">
          <p class="qr-recipient">April Coffee and Bakery, Mr</p>
          <p class="qr-amount">
            {{ (pendingOrder?.total ?? 0).toFixed(2) }}
            <sup class="qr-currency">USD</sup>
          </p>
          <hr class="qr-divider" />
          <div class="qr-code-wrapper">
            <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR Code" class="qr-code-img" />
          </div>
          <button type="button" class="qr-pay-btn" @click="completeQrPayment">
            Pay
          </button>
        </div>
      </div>
    </div>

    <div v-if="receiptData" class="receipt-overlay" @click="receiptData = null">
      <div class="receipt-modal" @click.stop>
        <div class="receipt-content" id="receipt-print">
          <div class="receipt-header">
            <h2>April Coffee and Bakery</h2>
            <p class="receipt-meta">{{ receiptData.orderType === 'takeOut' ? 'Take out' : `Table ${receiptData.table}` }} • {{ receiptData.date }}</p>
          </div>
          <hr class="receipt-divider" />
          <div class="receipt-items">
            <div v-for="item in receiptData.items" :key="item.id" class="receipt-row">
              <span>{{ item.name }} × {{ item.qty }}</span>
              <span>${{ (item.price * item.qty).toFixed(2) }}</span>
            </div>
          </div>
          <hr class="receipt-divider" />
          <div class="receipt-totals">
            <div class="receipt-row">
              <span>Subtotal</span>
              <span>${{ receiptData.subtotal.toFixed(2) }}</span>
            </div>
            <div class="receipt-row">
              <span>Tax (10%)</span>
              <span>${{ receiptData.tax.toFixed(2) }}</span>
            </div>
            <div class="receipt-row receipt-total">
              <span>Total</span>
              <span>${{ receiptData.total.toFixed(2) }}</span>
            </div>
          </div>
          <div v-if="receiptData.paymentMethod === 'cash'" class="receipt-payment">
            <hr class="receipt-divider" />
            <div class="receipt-row">
              <span>Payment</span>
              <span>Cash</span>
            </div>
            <div class="receipt-row">
              <span>Cash received</span>
              <span>${{ receiptData.cashReceived?.toFixed(2) ?? '0.00' }}</span>
            </div>
            <div class="receipt-row">
              <span>Change</span>
              <span>${{ receiptData.change?.toFixed(2) ?? '0.00' }}</span>
            </div>
          </div>
          <div v-else-if="receiptData.paymentMethod === 'qr'" class="receipt-payment">
            <hr class="receipt-divider" />
            <div class="receipt-row">
              <span>Payment</span>
              <span>Scan QR code</span>
            </div>
          </div>
          <p class="receipt-thanks">Thank you!</p>
        </div>
        <div class="receipt-actions no-print">
          <button type="button" class="receipt-btn receipt-print-btn" @click="handlePrintReceipt">
            Print
          </button>
          <button type="button" class="receipt-btn receipt-close-btn" @click="receiptData = null">
            Close
          </button>
        </div>
      </div>
    </div>
    <header class="header">
      <h1 class="brand" role="button" tabindex="0" @click="activeTab = 'Menu'" @keydown.enter="activeTab = 'Menu'">
        April Coffee and Bakery
      </h1>
      <nav class="nav">
        <button
          v-for="tab in ['Menu', 'Table', 'Report']"
          :key="tab"
          :class="['nav-btn', { active: activeTab === tab }]"
          @click="activeTab = tab"
        >
          {{ tab }}
        </button>
        <NuxtLink to="/back-office" class="nav-btn nav-btn-highlight">
          Back Office
        </NuxtLink>
      </nav>
    </header>

    <main :class="['main', { 'main-tables': activeTab === 'Table', 'main-report': activeTab === 'Report' }]">
      <section v-if="activeTab === 'Report'" class="report-view">
        <h2 class="report-title">Report</h2>
        <div class="report-summary">
          <div class="report-card report-card-main">
            <span class="report-label">Total Earnings</span>
            <span class="report-value">${{ totalEarnings.toFixed(2) }}</span>
          </div>
          <div class="report-card">
            <span class="report-label">Subtotal</span>
            <span class="report-value">${{ reportSubtotal.toFixed(2) }}</span>
          </div>
          <div class="report-card">
            <span class="report-label">Tax (10%)</span>
            <span class="report-value">${{ reportTax.toFixed(2) }}</span>
          </div>
          <div class="report-card">
            <span class="report-label">Items Sold</span>
            <span class="report-value">{{ orderCount }}</span>
          </div>
          <div class="report-card">
            <span class="report-label">Tables with Orders</span>
            <span class="report-value">{{ tablesWithOrders }}</span>
          </div>
        </div>
      </section>
      <section v-else-if="activeTab === 'Table'" class="tables-view">
        <h2 class="tables-title">Tables</h2>
        <div class="tables-grid">
          <div v-for="tableNum in TABLE_COUNT" :key="tableNum" class="table-card">
            <h3 class="table-card-title">Table {{ tableNum }}</h3>
            <p v-if="tableOrders[tableNum].length === 0" class="table-empty">No orders</p>
            <ul v-else class="table-order-list">
              <li v-for="item in tableOrders[tableNum]" :key="`${tableNum}-${item.id}`" class="table-order-item">
                <span>{{ item.name }} × {{ item.qty }}</span>
                <span>${{ (item.price * item.qty).toFixed(2) }}</span>
              </li>
              <li class="table-order-total">
                <span>Total</span>
                <span>${{ (getTableTotal(tableNum) * (1 + TAX_RATE)).toFixed(2) }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <template v-else>
        <aside class="sidebar categories">
          <h2 class="sidebar-title">Categories</h2>
          <ul class="category-list">
            <li v-for="cat in CATEGORIES" :key="cat">
              <button
                :class="['category-btn', { selected: selectedCategory === cat }]"
                @click="selectedCategory = cat"
              >
                {{ cat }}
              </button>
            </li>
          </ul>
        </aside>

        <section class="products-section">
          <h2 class="section-title">{{ selectedCategory }}s</h2>
          <input
            type="text"
            placeholder="Search products..."
            class="search-input"
            v-model="searchQuery"
          />
          <div v-if="isLoading" class="loading-message">Loading menu items...</div>
          <div v-else-if="filteredProducts.length === 0" class="empty-message">
            No items found in this category.
          </div>
          <div v-else class="product-grid">
            <div v-for="product in filteredProducts" :key="product.id" class="product-card">
              <img
                v-if="product && product.imagePath && !imageErrors[product.id]"
                :src="getImageUrl(product.imagePath)"
                :alt="product.name"
                class="product-image"
                @error="onImageError($event, product)"
              />
              <h3 class="product-name">{{ product.name }}</h3>
              <p class="product-price">${{ product.price.toFixed(2) }}</p>
              <button class="add-btn" @click="addToCart(product)">
                Add
              </button>
            </div>
          </div>
        </section>

        <aside class="sidebar cart">
          <h2 class="sidebar-title">Order</h2>
          <div class="cart-items">
            <p v-if="cart.length === 0" class="empty-cart">No items yet</p>
            <div v-for="item in cart" :key="item.id" class="cart-item">
              <div class="cart-item-info">
                <span class="cart-item-name">{{ item.name }}</span>
                <span class="cart-item-price">${{ item.price.toFixed(2) }}</span>
              </div>
              <div class="cart-item-controls">
                <button
                  class="qty-btn"
                  @click="updateQuantity(item.id, -1)"
                  aria-label="Decrease"
                >
                  −
                </button>
                <span class="qty-value">{{ item.qty }}</span>
                <button
                  class="qty-btn"
                  @click="updateQuantity(item.id, 1)"
                  aria-label="Increase"
                >
                  +
                </button>
                <button
                  class="remove-btn"
                  @click="removeFromCart(item.id)"
                  aria-label="Remove"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
          <div class="order-type-switch">
            <span class="table-selector-label">Order type</span>
            <div class="switch-row">
              <button
                type="button"
                :class="['switch-btn', { selected: orderType === 'dineIn' }]"
                @click="orderType = 'dineIn'"
              >
                Dine in
              </button>
              <button
                type="button"
                :class="['switch-btn', { selected: orderType === 'takeOut' }]"
                @click="orderType = 'takeOut'"
              >
                Take out
              </button>
            </div>
          </div>
          <div v-show="orderType === 'dineIn'" class="table-selector">
            <span class="table-selector-label">Table</span>
            <div class="table-btns">
              <button
                v-for="n in TABLE_COUNT"
                :key="n"
                type="button"
                :class="['table-btn', { selected: selectedTable === n }]"
                @click="selectedTable = n"
              >
                {{ n }}
              </button>
            </div>
          </div>
          <div class="cart-totals">
            <div class="totals-row">
              <span>Subtotal</span>
              <span>${{ subtotal.toFixed(2) }}</span>
            </div>
            <div class="totals-row">
              <span>Tax (10%)</span>
              <span>${{ tax.toFixed(2) }}</span>
            </div>
            <div class="totals-row total">
              <span>Total</span>
              <span>${{ total.toFixed(2) }}</span>
            </div>
          </div>
          <button
            class="checkout-btn"
            @click="handleCheckout"
            :disabled="cart.length === 0 || (orderType === 'dineIn' && !selectedTable)"
          >
            {{ orderType === 'takeOut' ? 'Checkout (Take out)' : `Checkout to Table ${selectedTable || '…'}` }}
          </button>
        </aside>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import QRCode from 'qrcode'

const TAX_RATE = 0.1
const TABLE_COUNT = 15

const PRODUCTS = ref([])
const CATEGORIES = ref([])
const activeTab = ref('Menu')
const selectedCategory = ref('')
const cart = ref([])
const searchQuery = ref('')
const orderType = ref('dineIn') // 'dineIn' | 'takeOut'
const selectedTable = ref(null)
const receiptData = ref(null)
const isLoading = ref(true)

// Payment flow state
const paymentPopup = ref(null) // null | 'method' | 'cash' | 'qr'
const pendingOrder = ref(null)
const cashReceived = ref(0)
const qrDataUrl = ref('')

const tableOrders = ref(
  Object.fromEntries(Array.from({ length: TABLE_COUNT }, (_, i) => [i + 1, []]))
)

// Load menu items from API
onMounted(async () => {
  try {
    const items = await $fetch('/api/menu')
    PRODUCTS.value = items
    
    // Extract unique categories
    const uniqueCategories = [...new Set(items.map(item => item.category))]
    CATEGORIES.value = uniqueCategories.length > 0 ? uniqueCategories : ['Drink', 'Bakery', 'Food']
    
    // Set default selected category
    if (CATEGORIES.value.length > 0) {
      selectedCategory.value = CATEGORIES.value[0]
    }
  } catch (error) {
    console.error('Failed to load menu items:', error)
    // Fallback to default categories
    CATEGORIES.value = ['Drink', 'Bakery', 'Food']
    selectedCategory.value = CATEGORIES.value[0]
  } finally {
    isLoading.value = false
  }
})

const filteredProducts = computed(() => {
  return PRODUCTS.value.filter(
    (p) =>
      p.category === selectedCategory.value &&
      p.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const addToCart = (product) => {
  const existing = cart.value.find((item) => item.id === product.id)
  if (existing) {
    existing.qty += 1
  } else {
    cart.value.push({ ...product, qty: 1 })
  }
}

const updateQuantity = (id, delta) => {
  const item = cart.value.find((item) => item.id === id)
  if (item) {
    item.qty = Math.max(0, item.qty + delta)
    if (item.qty === 0) {
      removeFromCart(id)
    }
  }
}

const removeFromCart = (id) => {
  cart.value = cart.value.filter((item) => item.id !== id)
}

const subtotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + item.price * item.qty, 0)
})

const tax = computed(() => {
  return subtotal.value * TAX_RATE
})

const total = computed(() => {
  return subtotal.value + tax.value
})

const handleCheckout = () => {
  if (orderType.value === 'dineIn' && !selectedTable.value) {
    alert('Please select a table first.')
    return
  }
  const sub = cart.value.reduce((s, i) => s + i.price * i.qty, 0)
  const tx = sub * TAX_RATE
  const tot = sub + tx
  pendingOrder.value = {
    items: cart.value.map((i) => ({ ...i })),
    subtotal: sub,
    tax: tx,
    total: tot,
    orderType: orderType.value,
    table: orderType.value === 'dineIn' ? selectedTable.value : null,
    date: new Date().toLocaleString(),
  }
  paymentPopup.value = 'method'
}

const closePaymentPopup = () => {
  paymentPopup.value = null
  pendingOrder.value = null
  cashReceived.value = 0
  qrDataUrl.value = ''
}

const selectPaymentMethod = (method) => {
  if (method === 'cash') {
    cashReceived.value = 0
    paymentPopup.value = 'cash'
  } else if (method === 'qr') {
    paymentPopup.value = 'qr'
  }
}

const changeAmount = computed(() => {
  const tot = pendingOrder.value?.total ?? 0
  return Math.max(0, (cashReceived.value || 0) - tot)
})

const completeCashPayment = () => {
  if (!pendingOrder.value || cashReceived.value < pendingOrder.value.total) return
  finalizeOrder({
    paymentMethod: 'cash',
    cashReceived: cashReceived.value,
    change: changeAmount.value,
  })
}

const completeQrPayment = () => {
  if (!pendingOrder.value) return
  finalizeOrder({ paymentMethod: 'qr' })
}

const finalizeOrder = (paymentInfo = {}) => {
  if (!pendingOrder.value) return
  const data = pendingOrder.value
  const targetKey = data.orderType === 'takeOut' ? 'takeOut' : data.table
  const existing = (tableOrders.value[targetKey] || []).map((i) => ({ ...i }))
  const merged = [...existing]
  for (const item of data.items) {
    const idx = merged.findIndex((m) => m.id === item.id)
    if (idx >= 0) {
      merged[idx] = { ...merged[idx], qty: merged[idx].qty + item.qty }
    } else {
      merged.push({ ...item })
    }
  }
  tableOrders.value[targetKey] = merged
  receiptData.value = { ...data, ...paymentInfo }
  closePaymentPopup()
  cart.value = []
  selectedTable.value = null
}

// Generate QR code when QR popup opens
watch(
  () => paymentPopup.value === 'qr',
  async (isQr) => {
    if (!isQr || !pendingOrder.value) return
    const url = `https://aprilcoffee.pay/total/${pendingOrder.value.total}`
    try {
      qrDataUrl.value = await QRCode.toDataURL(url, { width: 200, margin: 1 })
    } catch (e) {
      console.error('QR generation failed:', e)
      qrDataUrl.value = ''
    }
  }
)

const handlePrintReceipt = () => {
  window.print()
}

const getTableTotal = (tableNum) => {
  const orders = tableOrders.value[tableNum] || []
  return orders.reduce((s, i) => s + i.price * i.qty, 0)
}

const allOrders = computed(() => {
  return Object.values(tableOrders.value).flat()
})

const reportSubtotal = computed(() => {
  return allOrders.value.reduce((s, i) => s + i.price * i.qty, 0)
})

const reportTax = computed(() => {
  return reportSubtotal.value * TAX_RATE
})

const totalEarnings = computed(() => {
  return reportSubtotal.value + reportTax.value
})

const orderCount = computed(() => {
  return allOrders.value.reduce((s, i) => s + i.qty, 0)
})

const tablesWithOrders = computed(() => {
  return Object.keys(tableOrders.value)
    .filter((k) => k !== 'takeOut' && Number.isInteger(Number(k)))
    .filter((k) => (tableOrders.value[k] || []).length > 0).length
})

// Serve images via API so uploads work (public folder may not be served in dev)
function getImageUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  // Old DB paths /uploads/xxx → /api/uploads/xxx
  const apiPath = path.startsWith('/uploads/')
    ? '/api/uploads/' + path.slice('/uploads/'.length)
    : path.startsWith('/api/uploads/')
      ? path
      : path
  if (import.meta.client && typeof window !== 'undefined') {
    return window.location.origin + (apiPath.startsWith('/') ? apiPath : '/' + apiPath)
  }
  return apiPath
}

const imageErrors = ref({})
function onImageError(event, product) {
  if (product && product.id) imageErrors.value[product.id] = true
}
</script>
