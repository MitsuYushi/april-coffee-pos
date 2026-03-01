<template>
  <div class="app">
    <!-- Membership popup (shown before payment) -->
    <div v-if="membershipPopup" class="modal-overlay">
      <div class="modal-card membership-modal" @click.stop>
        <h2 class="modal-title">Customer</h2>
        <div class="membership-tabs">
          <button
            v-if="selectedCustomerForCheckout"
            type="button"
            class="membership-tab-btn"
            :class="{ selected: membershipMode === 'selected' }"
            @click="membershipMode = 'selected'"
          >
            Use {{ selectedCustomerForCheckout.name }}
          </button>
          <button
            type="button"
            class="membership-tab-btn"
            :class="{ selected: membershipMode === 'new' }"
            @click="membershipMode = 'new'"
          >
            Create membership
          </button>
          <button
            type="button"
            class="membership-tab-btn"
            :class="{ selected: membershipMode === 'guest' }"
            @click="membershipMode = 'guest'"
          >
            Guest
          </button>
        </div>

        <div v-if="membershipMode === 'selected' && selectedCustomerForCheckout">
          <p class="membership-help">
            Use {{ selectedCustomerForCheckout.name }} ({{ MEMBERSHIP_TIERS.find(t => t.id === selectedCustomerForCheckout.tier)?.name ?? selectedCustomerForCheckout.tier }}) for this order. They will earn loyalty points.
          </p>
        </div>
        <div v-else-if="membershipMode === 'new'">
          <div class="form-group">
            <label class="form-label">Name</label>
            <input
              v-model="membershipNewCustomer.name"
              type="text"
              class="form-input"
              placeholder="Full name"
            />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input
              v-model="membershipNewCustomer.email"
              type="email"
              class="form-input"
              placeholder="email@example.com"
            />
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input
              v-model="membershipNewCustomer.phone"
              type="tel"
              class="form-input"
              placeholder="Phone number"
            />
          </div>
          <div class="form-group">
            <label class="form-label">Membership tier</label>
            <select v-model="membershipNewCustomer.tier" class="form-input form-select">
              <option v-for="t in MEMBERSHIP_TIERS" :key="t.id" :value="t.id">
                {{ t.name }}
              </option>
            </select>
          </div>
        </div>

        <div v-else-if="membershipMode === 'guest'">
          <p class="membership-help">
            Checkout as guest without saving customer details.
          </p>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" @click="closeMembershipPopup">Cancel</button>
          <button type="button" class="btn-primary" @click="confirmMembershipAndContinue">
            Continue to payment
          </button>
        </div>
      </div>
    </div>

    <!-- Sugar level modal (for Drink items) - must be at root so it shows on Orders tab -->
    <div v-if="productToAddWithSugar" class="modal-overlay" @click.self="closeSugarModal">
      <div class="modal-card sugar-modal">
        <h3 class="modal-title">{{ productToAddWithSugar?.name }}</h3>
        <p class="sugar-modal-subtitle">Select sugar level (%)</p>
        <div class="sugar-level-btns">
          <button
            v-for="level in SUGAR_LEVELS"
            :key="level"
            type="button"
            :class="['sugar-level-btn', { selected: selectedSugarLevel === level }]"
            @click="selectedSugarLevel = level"
          >
            {{ level }}%
          </button>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" @click="closeSugarModal">Cancel</button>
          <button type="button" class="btn-primary" @click="confirmAddDrinkWithSugar">Add to cart</button>
        </div>
      </div>
    </div>

    <!-- Payment method popup -->
    <div v-if="paymentPopup === 'method'" class="modal-overlay">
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
    <div v-if="paymentPopup === 'cash'" class="modal-overlay">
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
    <div v-if="paymentPopup === 'qr'" class="modal-overlay qr-overlay">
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

    <div v-if="receiptData" class="receipt-overlay">
      <div class="receipt-modal" @click.stop>
        <div class="receipt-content" id="receipt-print">
          <div class="receipt-header">
            <h2>April Coffee and Bakery</h2>
            <p class="receipt-meta">{{ receiptData.orderType === 'takeOut' ? 'Take out' : `Table ${receiptData.table}` }} • {{ receiptData.date }}</p>
          </div>
          <hr class="receipt-divider" />
          <div class="receipt-items">
            <div v-for="(item, idx) in receiptData.items" :key="idx" class="receipt-row">
              <span>
                {{ item.name }} × {{ item.qty }}
                <span v-if="item.sugarLevel != null" class="receipt-item-note">(Sugar {{ item.sugarLevel }}%)</span>
              </span>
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

    <!-- Reservations modal -->
    <div v-if="showReservationsModal" class="modal-overlay">
      <div :class="['modal-card', { 'reservation-shake': reservationError }]" @click.stop>
        <h2 class="modal-title">Add reservation</h2>
        <div class="form-group">
          <label class="form-label">Table</label>
          <select v-model.number="newReservation.tableNum" class="form-input form-select" @change="reservationError = false">
            <option :value="null">Select table</option>
            <option v-for="n in TABLE_COUNT" :key="n" :value="n">Table {{ n }} ({{ getTableStatus(n).charAt(0).toUpperCase() + getTableStatus(n).slice(1) }})</option>
          </select>
          <p v-if="reservationError" class="reservation-error-text">Select available table</p>
        </div>
        <div class="form-group">
          <label class="form-label">Time</label>
          <input v-model="newReservation.time" type="text" class="form-input" placeholder="e.g. 7:30 PM" />
        </div>
        <div class="form-group">
          <label class="form-label">Name</label>
          <input v-model="newReservation.name" type="text" class="form-input" placeholder="Party name" />
        </div>
        <div class="form-group">
          <label class="form-label">Guests</label>
          <input v-model.number="newReservation.guests" type="number" min="1" class="form-input" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" @click="showReservationsModal = false">Cancel</button>
          <button type="button" class="btn-primary" @click="saveReservation">Save</button>
        </div>
      </div>
    </div>

    <!-- RestoPOS-style layout: sidebar + main -->
    <aside class="app-sidebar">
      <div class="sidebar-logo">RestoPOS</div>
      <nav class="sidebar-nav">
        <div class="sidebar-section">
          <span class="sidebar-section-title">MAIN</span>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Orders' }]" @click="activeTab = 'Orders'">
            <span class="sidebar-icon">🛒</span>
            <span>Orders</span>
          </button>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Table' }]" @click="activeTab = 'Table'">
            <span class="sidebar-icon">▢</span>
            <span>Tables</span>
          </button>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">MANAGEMENT</span>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Inventory' }]" @click="activeTab = 'Inventory'">
            <span class="sidebar-icon">📦</span>
            <span>Inventory</span>
          </button>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Staff' }]" @click="activeTab = 'Staff'">
            <span class="sidebar-icon">👥</span>
            <span>Staff</span>
          </button>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Customer' }]" @click="activeTab = 'Customer'">
            <span class="sidebar-icon">👤</span>
            <span>Customers</span>
          </button>
          <NuxtLink to="/back-office" class="sidebar-item" active-class="active">
            <span class="sidebar-icon">☰</span>
            <span>Menu Management</span>
          </NuxtLink>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Payments' }]" @click="activeTab = 'Payments'">
            <span class="sidebar-icon">💵</span>
            <span>Payments</span>
          </button>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">REPORTS</span>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Dashboard' }]" @click="activeTab = 'Dashboard'">
            <span class="sidebar-icon">📊</span>
            <span>Dashboard</span>
          </button>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">SETTINGS</span>
          <button type="button" :class="['sidebar-item', { active: activeTab === 'Settings' }]" @click="activeTab = 'Settings'">
            <span class="sidebar-icon">⚙</span>
            <span>Settings</span>
          </button>
        </div>
      </nav>
    </aside>

    <div class="app-main-wrap">
      <header class="topbar">
        <h1 class="topbar-title">{{ pageTitle }}</h1>
        <div class="topbar-user">
          <span class="topbar-user-name">Admin User</span>
          <span class="topbar-user-role">Manager</span>
          <div class="topbar-avatar">AU</div>
        </div>
      </header>

      <main>
        <!-- Dashboard -->
        <section v-if="activeTab === 'Dashboard'" class="dashboard-view">

          <!-- Overview cards: icon right, label top, value big -->
          <div class="overview-cards">
            <div class="overview-card">
              <div class="overview-card-left">
                <span class="overview-card-label">Total Earned</span>
                <span class="overview-card-value">${{ todaySales.toFixed(2) }}</span>
                <span class="overview-card-change up">↑ {{ salesChange }}% from yesterday</span>
              </div>
              <div class="overview-card-icon sales">💰</div>
            </div>
            <div class="overview-card">
              <div class="overview-card-left">
                <span class="overview-card-label">Total Orders</span>
                <span class="overview-card-value">{{ todayOrderCount }}</span>
                <span class="overview-card-change up">↑ {{ orderCountChange }}% from yesterday</span>
              </div>
              <div class="overview-card-icon orders">🛒</div>
            </div>
            <div class="overview-card">
              <div class="overview-card-left">
                <span class="overview-card-label">Active Tables</span>
                <span class="overview-card-value">{{ activeTablesCount }}/{{ TABLE_COUNT }}</span>
                <span class="overview-card-meta">{{ tableOccupancy }}% occupancy</span>
              </div>
              <div class="overview-card-icon tables">📋</div>
            </div>
            <div class="overview-card">
              <div class="overview-card-left">
                <span class="overview-card-label">Avg. Check</span>
                <span class="overview-card-value">${{ avgCheck.toFixed(2) }}</span>
                <span class="overview-card-change down">↓ {{ avgCheckChange }}% from yesterday</span>
              </div>
              <div class="overview-card-icon avg">📊</div>
            </div>
          </div>

          <!-- Widgets: Sales History (wide) + Order Status (narrow) -->
          <div class="dashboard-widgets">
            <div class="widget widget-sales widget-sales-history">
              <div class="widget-header">
                <h3 class="widget-title">Sales History</h3>
              </div>
              <div class="sales-history-list">
                <div
                  v-for="(ord, idx) in completedOrderHistory.slice().reverse()"
                  :key="idx"
                  class="sales-history-item"
                >
                  <span class="sales-history-meta">{{ ord.date }} · {{ ord.orderType === 'takeOut' ? 'Take out' : ord.table ? `Table ${ord.table}` : '—' }}</span>
                  <span class="sales-history-total">${{ (ord.total ?? 0).toFixed(2) }}</span>
                </div>
                <p v-if="completedOrderHistory.length === 0" class="sales-history-empty">No sales recorded yet</p>
              </div>
            </div>
            <div class="widget widget-orders">
              <div class="widget-header">
                <h3 class="widget-title">Order Status</h3>
              </div>
              <div class="widget-chart-area">
                <span class="widget-chart-placeholder-icon">🟠</span>
                <span>Order distribution chart</span>
              </div>
            </div>
          </div>

          <!-- Top Selling Items: best sellers by quantity sold today -->
          <div class="top-selling">
            <div class="top-selling-header">
              <h3 class="top-selling-title">Best Sellers Today</h3>
              <button type="button" class="top-selling-link" @click="activeTab = 'Report'">View All →</button>
            </div>
            <div v-if="topSellingToday.length === 0" class="top-selling-empty-state">
              <span>No sales data yet today</span>
            </div>
            <div v-else class="top-selling-grid">
              <div v-for="(item, idx) in topSellingToday" :key="item.id || idx" class="top-selling-card">
                <span class="top-selling-badge" :class="['rank' + (idx + 1)]">{{ idx + 1 }}</span>
                <img
                  v-if="item.imagePath && !imageErrors[item.id]"
                  :src="getImageUrl(item.imagePath)"
                  :alt="item.name"
                  class="top-selling-img"
                  @error="onImageError($event, { id: item.id })"
                />
                <div v-else class="top-selling-img top-selling-emoji">🍽</div>
                <span class="top-selling-name">{{ item.name }}</span>
                <span class="top-selling-orders">{{ item.qty }} orders</span>
                <span class="top-selling-revenue">${{ (item.price * item.qty).toFixed(2) }}</span>
              </div>
            </div>
          </div>

        </section>

        <!-- Placeholder views (Inventory, Staff, Payments, Analytics, Settings) -->
        <section v-else-if="isPlaceholderView" class="placeholder-view">
          <p class="placeholder-message">{{ pageTitle }} — Coming soon</p>
        </section>

      <section v-else-if="activeTab === 'Report'" class="report-view">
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
      <section v-else-if="activeTab === 'Table'" class="tables-view table-management">
        <div class="table-summary-cards">
          <div class="table-summary-card occupied">
            <span class="table-summary-label">Occupied</span>
            <span class="table-summary-value">{{ tableStatusCounts.occupied }}</span>
          </div>
          <div class="table-summary-card available">
            <span class="table-summary-label">Available</span>
            <span class="table-summary-value">{{ tableStatusCounts.available }}</span>
          </div>
          <div class="table-summary-card reserved">
            <span class="table-summary-label">Reserved</span>
            <span class="table-summary-value">{{ tableStatusCounts.reserved }}</span>
          </div>
        </div>
        <div class="table-legend">
          <span class="table-legend-item"><span class="table-legend-dot available"></span> Available</span>
          <span class="table-legend-item"><span class="table-legend-dot occupied"></span> Occupied</span>
          <span class="table-legend-item"><span class="table-legend-dot reserved"></span> Reserved</span>
        </div>
        <div class="tables-grid table-management-grid">
          <div
            v-for="tableNum in TABLE_COUNT"
            :key="tableNum"
            :class="['table-mgmt-card', 'status-' + getTableStatus(tableNum)]"
          >
            <div class="table-mgmt-header">
              <h3 class="table-mgmt-title">Table {{ tableNum }}</h3>
              <span class="table-mgmt-seats" aria-label="Seats">{{ getTableSeats(tableNum) }}</span>
            </div>
            <span :class="['table-mgmt-badge', 'status-' + getTableStatus(tableNum)]">
              {{ getTableStatus(tableNum).charAt(0).toUpperCase() + getTableStatus(tableNum).slice(1) }}
            </span>
            <template v-if="getTableStatus(tableNum) === 'occupied'">
              <ul class="table-mgmt-order-list">
                <li v-for="(item, idx) in (tableOrders[tableNum] || [])" :key="tableNum + '-' + idx" class="table-mgmt-order-item">
                  <span>{{ item.name }} × {{ item.qty }}</span>
                  <span>${{ (item.price * item.qty).toFixed(2) }}</span>
                </li>
              </ul>
              <div class="table-mgmt-detail table-mgmt-bill">Current Bill: ${{ (getTableTotal(tableNum) * (1 + TAX_RATE)).toFixed(2) }}</div>
            </template>
            <template v-else-if="getTableStatus(tableNum) === 'reserved'">
              <div class="table-mgmt-detail">Time: {{ tableMeta[tableNum]?.reservedTime || '—' }}</div>
              <div class="table-mgmt-detail">Name: {{ tableMeta[tableNum]?.reservedName || '—' }}</div>
              <div class="table-mgmt-detail">Guests: {{ tableMeta[tableNum]?.guests ?? '—' }}</div>
            </template>
            <div class="table-mgmt-actions">
              <button
                v-if="getTableStatus(tableNum) === 'reserved'"
                type="button"
                class="btn-secondary btn-sm"
                @click="removeReservation(tableNum)"
              >
                Remove
              </button>
              <button
                v-else
                type="button"
                class="btn-primary btn-sm"
                @click="openReserveForTable(tableNum)"
              >
                Reserve
              </button>
              <button type="button" class="btn-primary btn-sm" @click="handleTableNewOrder(tableNum)">Order</button>
            </div>
          </div>
        </div>
      </section>
      <section v-else-if="activeTab === 'Customer'" class="customer-view">
        <div class="customer-grid">
          <!-- Customer database -->
          <div class="customer-card">
            <h3 class="customer-card-title">Customer database</h3>
            <div class="customer-card-actions">
              <button type="button" class="btn-primary btn-sm" @click="showAddCustomer = true">Add customer</button>
            </div>
            <div class="customer-table-wrap">
              <table class="customer-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Tier</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="c in customers" :key="c.id" class="customer-row">
                    <td>{{ c.name }}</td>
                    <td>{{ c.email }}</td>
                    <td>{{ c.phone || '—' }}</td>
                    <td><span :class="['tier-badge', c.tier]">{{ c.tier }}</span></td>
                    <td>{{ c.points ?? 0 }}</td>
                  </tr>
                  <tr v-if="customers.length === 0">
                    <td colspan="5" class="empty-cell">No customers yet</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Loyalty program -->
          <div class="customer-card">
            <h3 class="customer-card-title">Loyalty program</h3>
            <p class="customer-card-desc">1 point per $1 spent. Points can be redeemed for discounts.</p>
            <div class="loyalty-summary">
              <span class="loyalty-label">Total points across all customers</span>
              <span class="loyalty-value">{{ totalLoyaltyPoints }}</span>
            </div>
          </div>

          <!-- Order history -->
          <div class="customer-card customer-card-wide">
            <h3 class="customer-card-title">Customer order history</h3>
            <div class="order-history-list">
              <div v-for="(ord, idx) in completedOrderHistory.slice().reverse()" :key="idx" class="order-history-item">
                <span class="order-history-meta">{{ ord.date }} · {{ ord.customerName || 'Guest' }} · {{ ord.orderType === 'takeOut' ? 'Take out' : `Table ${ord.table}` }}</span>
                <span class="order-history-total">${{ ord.total?.toFixed(2) ?? '0.00' }}</span>
              </div>
              <p v-if="completedOrderHistory.length === 0" class="empty-cell">No orders recorded yet</p>
            </div>
          </div>

          <!-- Discounts and promotions -->
          <div class="customer-card">
            <h3 class="customer-card-title">Discounts and promotions</h3>
            <div class="customer-card-actions">
              <button type="button" class="btn-primary btn-sm" @click="openAddPromo">Add promotion</button>
            </div>
            <ul class="promo-list">
              <li v-for="p in promotions" :key="p.id" class="promo-item">
                <div class="promo-item-content">
                  <span class="promo-name">{{ p.name }}</span>
                  <span v-if="p.code" class="promo-code">Code: {{ p.code }}</span>
                  <span class="promo-value">{{ p.type === 'percent' ? p.value + '% off' : '$' + p.value + ' off' }}</span>
                  <span v-if="p.validUntil" class="promo-until">Until {{ p.validUntil }}</span>
                </div>
                <button type="button" class="btn-icon btn-edit btn-sm" @click="openEditPromo(p)">Edit</button>
              </li>
              <li v-if="promotions.length === 0" class="empty-cell">No promotions</li>
            </ul>
          </div>

          <!-- Membership tiers -->
          <div class="customer-card">
            <h3 class="customer-card-title">Membership tiers</h3>
            <div class="tiers-list">
              <div v-for="tier in MEMBERSHIP_TIERS" :key="tier.id" :class="['tier-card', tier.id]">
                <span class="tier-name">{{ tier.name }}</span>
                <span class="tier-desc">{{ tier.description }}</span>
                <span class="tier-benefit">{{ tier.benefit }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Add customer modal -->
        <div v-if="showAddCustomer" class="modal-overlay">
          <div class="modal-card" @click.stop>
            <h2 class="modal-title">Add customer</h2>
            <div class="form-group">
              <label class="form-label">Name</label>
              <input v-model="newCustomer.name" type="text" class="form-input" placeholder="Full name" />
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input v-model="newCustomer.email" type="email" class="form-input" placeholder="email@example.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone</label>
              <input v-model="newCustomer.phone" type="tel" class="form-input" placeholder="Phone number" />
            </div>
            <div class="form-group">
              <label class="form-label">Membership tier</label>
              <select v-model="newCustomer.tier" class="form-input form-select">
                <option v-for="t in MEMBERSHIP_TIERS" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" @click="showAddCustomer = false">Cancel</button>
              <button type="button" class="btn-primary" @click="addCustomer">Save</button>
            </div>
          </div>
        </div>

        <!-- Add/Edit promotion modal -->
        <div v-if="showPromoModal" class="modal-overlay" @click.self="closePromoModal">
          <div class="modal-card" @click.stop>
            <h2 class="modal-title">{{ editingPromo ? 'Edit promotion' : 'Add promotion' }}</h2>
            <div class="form-group">
              <label class="form-label">Name</label>
              <input v-model="newPromo.name" type="text" class="form-input" placeholder="e.g. Summer 10% off" />
            </div>
            <div class="form-group">
              <label class="form-label">Discount code</label>
              <input v-model="newPromo.code" type="text" class="form-input" placeholder="e.g. SUMMER10" />
              <p class="form-hint">Code customers enter at checkout (e.g. SUMMER10)</p>
            </div>
            <div class="form-group">
              <label class="form-label">Type</label>
              <select v-model="newPromo.type" class="form-input form-select">
                <option value="percent">Percentage off</option>
                <option value="fixed">Fixed amount off</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">{{ newPromo.type === 'percent' ? 'Percent (%)' : 'Amount ($)' }}</label>
              <input v-model.number="newPromo.value" type="number" step="0.01" min="0" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label">Valid until (optional)</label>
              <input v-model="newPromo.validUntil" type="text" class="form-input" placeholder="e.g. 2025-12-31" />
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" @click="closePromoModal">Cancel</button>
              <button type="button" class="btn-primary" @click="savePromotion">{{ editingPromo ? 'Update' : 'Save' }}</button>
            </div>
          </div>
        </div>

      </section>
      <section v-else-if="activeTab === 'Orders'" class="orders-view">
        <div class="orders-left">
          <div class="orders-search-row">
            <input
              type="text"
              placeholder="Search menu items..."
              class="orders-search-input"
              v-model="searchQuery"
            />
          </div>
          <div class="orders-chips-row">
            <button
              v-for="chip in ['All Items', ...CATEGORIES]"
              :key="chip"
              type="button"
              :class="['orders-chip', { active: (!selectedCategory && chip === 'All Items') || selectedCategory === chip }]"
              @click="setOrdersCategory(chip)"
            >
              {{ chip }}
            </button>
          </div>
          <div class="orders-products">
            <div v-if="isLoading" class="loading-message">Loading menu items...</div>
            <div v-else-if="filteredProducts.length === 0" class="empty-message">
              No items found.
            </div>
            <div v-else class="orders-products-grid">
              <button
                v-for="product in filteredProducts"
                :key="product.id"
                type="button"
                class="orders-product-card"
                @click="onProductClick(product)"
              >
                <div class="orders-product-image-wrap">
                  <img
                    v-if="product && product.imagePath && !imageErrors[product.id]"
                    :src="getImageUrl(product.imagePath)"
                    :alt="product.name"
                    class="orders-product-image"
                    @error="onImageError($event, product)"
                  />
                  <div v-else class="orders-product-placeholder">🍕</div>
                </div>
                <span class="orders-product-name">{{ product.name }}</span>
                <span class="orders-product-price">${{ product.price.toFixed(2) }}</span>
              </button>
            </div>
          </div>
        </div>

        <aside class="orders-cart">
          <div class="orders-cart-header">
            <div>
              <div class="orders-cart-title">
                <span v-if="orderType === 'dineIn' && selectedTable">Table {{ selectedTable }}</span>
                <span v-else-if="orderType === 'dineIn'">Dine in · Select table</span>
                <span v-else>Take out order</span>
              </div>
            </div>
          </div>

          <div class="orders-cart-body">
            <div class="orders-cart-items">
              <p v-if="cart.length === 0" class="empty-cart">No items yet</p>
              <div v-for="(item, idx) in cart" :key="`${item.id}-${item.sugarLevel ?? 'n'}-${idx}`" class="orders-cart-item">
                <span class="orders-item-qty">{{ item.qty }}</span>
                <div class="orders-item-main">
                  <span class="orders-item-name">{{ item.name }}</span>
                  <span class="orders-item-note">{{ item.sugarLevel != null ? `Sugar ${item.sugarLevel}%` : 'No notes' }}</span>
                </div>
                <span class="orders-item-price">${{ (item.price * item.qty).toFixed(2) }}</span>
                <button type="button" class="orders-item-remove" @click="removeFromCart(idx)">
                  Remove
                </button>
              </div>
            </div>

            <div class="orders-cart-extra">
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
              <div class="customer-selector">
                <span class="table-selector-label">Customer</span>
                <select v-model="orderCartCustomerId" class="form-input form-select orders-customer-select">
                  <option :value="null">Guest</option>
                  <option v-for="c in customers" :key="c.id" :value="c.id">
                    {{ c.name }} ({{ MEMBERSHIP_TIERS.find(t => t.id === c.tier)?.name ?? c.tier }})
                  </option>
                </select>
              </div>
              <div class="discount-code-row">
                <span class="table-selector-label">Discount code</span>
                <div class="discount-code-input-wrap">
                  <input
                    v-model="discountCodeInput"
                    type="text"
                    class="form-input discount-code-input"
                    placeholder="e.g. SUMMER10"
                    @keyup.enter="applyDiscountCode"
                  />
                  <button
                    v-if="appliedPromo"
                    type="button"
                    class="btn-secondary btn-sm"
                    @click="removeDiscountCode"
                  >
                    Remove
                  </button>
                  <button
                    v-else
                    type="button"
                    class="btn-primary btn-sm"
                    :disabled="!discountCodeInput.trim()"
                    @click="applyDiscountCode"
                  >
                    Apply
                  </button>
                </div>
                <p v-if="promoError" class="promo-error">{{ promoError }}</p>
                <p v-else-if="appliedPromo" class="promo-applied">
                  ✓ {{ appliedPromo.name }} applied
                </p>
              </div>
            </div>
          </div>

          <div class="orders-cart-footer">
            <div class="cart-totals">
              <div v-if="orderCartDiscountPercent > 0" class="totals-row totals-discount">
                <span>Membership ({{ orderCartDiscountPercent }}%)</span>
                <span>-${{ membershipDiscountAmount.toFixed(2) }}</span>
              </div>
              <div v-if="promoDiscountAmount > 0" class="totals-row totals-discount">
                <span>Promo ({{ appliedPromo?.name }})</span>
                <span>-${{ promoDiscountAmount.toFixed(2) }}</span>
              </div>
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
            <div class="orders-cart-actions">
              <button type="button" class="btn-secondary orders-btn-hold">
                Hold
              </button>
              <button
                type="button"
                class="btn-primary orders-btn-charge"
                @click="handleCheckout"
                :disabled="cart.length === 0 || (orderType === 'dineIn' && !selectedTable)"
              >
                Charge ${{ total.toFixed(2) }}
              </button>
            </div>
          </div>
        </aside>
      </section>
    </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import QRCode from 'qrcode'

const TAX_RATE = 0.1
const TABLE_COUNT = 15
const SUGAR_LEVELS = [0, 30, 50, 75, 100]

const PRODUCTS = ref([])
const CATEGORIES = ref([])
const activeTab = ref('Dashboard')

// Persist tab so returning from Menu Management (separate route) restores it
const POS_STATE_KEY = 'restopos-state'
function loadPosState() {
  if (import.meta.client) {
    try {
      const s = sessionStorage.getItem(POS_STATE_KEY)
      if (s) {
        const data = JSON.parse(s)
        if (data.activeTab) activeTab.value = data.activeTab
      }
    } catch (_) {}
  }
}
function savePosState() {
  if (import.meta.client) {
    try {
      sessionStorage.setItem(POS_STATE_KEY, JSON.stringify({ activeTab: activeTab.value }))
    } catch (_) {}
  }
}
const selectedCategory = ref('')
const cart = ref([])
const searchQuery = ref('')
const orderType = ref('dineIn') // 'dineIn' | 'takeOut'
const selectedTable = ref(null)
const orderCartCustomerId = ref(null) // Customer selected for current order (membership discount)
const discountCodeInput = ref('')
const appliedPromo = ref(null)
const promoError = ref('')
const productToAddWithSugar = ref(null)
const selectedSugarLevel = ref(50)
const receiptData = ref(null)
const isLoading = ref(true)

// Payment flow state
const paymentPopup = ref(null) // null | 'method' | 'cash' | 'qr'
const pendingOrder = ref(null)
const cashReceived = ref(0)
const qrDataUrl = ref('')

// Membership / customer selection before payment
const membershipPopup = ref(false)
const membershipMode = ref('guest') // 'new' | 'guest'
const membershipNewCustomer = ref({
  name: '',
  email: '',
  phone: '',
  tier: 'bronze',
})

const tableOrders = ref(
  Object.fromEntries(Array.from({ length: TABLE_COUNT }, (_, i) => [i + 1, []]))
)

// Table management: optional status override (reserved). Occupied = has orders.
const tableMeta = ref({
  4: { status: 'reserved', reservedTime: '7:30 PM', reservedName: 'Johnson Party', guests: 4, seats: 4 },
  10: { status: 'reserved', reservedTime: '8:00 PM', reservedName: 'Smith Family', guests: 6, seats: 6 },
})
const showReservationsModal = ref(false)
const reservationError = ref(false)
const newReservation = ref({ tableNum: null, time: '', name: '', guests: 4 })
const tableServers = ref({
  1: 'Sarah M.',
  3: 'Mike R.',
  9: 'Tom K.',
})
const getTableSeats = (n) => [2, 4, 6, 4, 2, 4, 8, 2, 4, 6, 4, 2, 4, 6, 2][(n - 1) % 15] || 4
const getTableStatus = (tableNum) => {
  const hasOrders = (tableOrders.value[tableNum] || []).length > 0
  if (hasOrders) return 'occupied'
  const meta = tableMeta.value[tableNum]
  const status = meta?.status || 'available'
  return status === 'cleaning' ? 'available' : status
}
const tableStatusCounts = computed(() => {
  let occupied = 0, available = 0, reserved = 0
  for (let n = 1; n <= TABLE_COUNT; n++) {
    const s = getTableStatus(n)
    if (s === 'occupied') occupied++
    else if (s === 'available') available++
    else reserved++
  }
  return { occupied, available, reserved }
})
const openReserveForTable = (tableNum) => {
  newReservation.value = { tableNum, time: '', name: '', guests: 4 }
  reservationError.value = false
  showReservationsModal.value = true
}
const removeReservation = (tableNum) => {
  const next = { ...tableMeta.value }
  delete next[tableNum]
  tableMeta.value = next
}
const handleTableNewOrder = (tableNum) => {
  orderType.value = 'dineIn'
  selectedTable.value = tableNum
  activeTab.value = 'Orders'
}
const saveReservation = () => {
  const t = newReservation.value.tableNum
  if (!t || getTableStatus(t) !== 'available') {
    reservationError.value = true
    return
  }
  reservationError.value = false
  const time = (newReservation.value.time || '').trim()
  const name = (newReservation.value.name || '').trim()
  const guests = Math.max(1, Number(newReservation.value.guests) || 4)
  if (!time || !name) return
  tableMeta.value = { ...tableMeta.value, [t]: { status: 'reserved', reservedTime: time, reservedName: name, guests, seats: guests } }
  newReservation.value = { tableNum: null, time: '', name: '', guests: 4 }
  showReservationsModal.value = false
}
const tableOccupiedSince = ref({ 1: Date.now() - 45 * 60 * 1000, 3: Date.now() - 75 * 60 * 1000, 9: Date.now() - 52 * 60 * 1000 })
const formatElapsed = (tableNum) => {
  const start = tableOccupiedSince.value[tableNum]
  if (!start) return '—'
  const mins = Math.floor((Date.now() - start) / 60000)
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`
  return `${mins} mins`
}

// Customer Management
const MEMBERSHIP_TIERS = [
  { id: 'bronze', name: 'Bronze', description: 'Starter tier', benefit: '5% off selected items', discountPercent: 5 },
  { id: 'silver', name: 'Silver', description: 'Regular customers', benefit: '10% off + free drink on birthday', discountPercent: 10 },
  { id: 'gold', name: 'Gold', description: 'VIP', benefit: '15% off + priority seating + birthday reward', discountPercent: 15 },
]
const getTierDiscountPercent = (tierId) => MEMBERSHIP_TIERS.find((t) => t.id === tierId)?.discountPercent ?? 0

const { data: customersData, refresh: refreshCustomers } = await useFetch('/api/customers')
const customers = computed(() => Array.isArray(customersData.value) ? customersData.value : [])
const selectedCustomerForCheckout = computed(() => {
  if (!orderCartCustomerId.value) return null
  return customers.value.find((c) => c.id === orderCartCustomerId.value) ?? null
})

const completedOrderHistory = ref([])
const { data: promotionsData, refresh: refreshPromotions } = await useFetch('/api/promotions')
const promotions = computed(() => Array.isArray(promotionsData.value) ? promotionsData.value : [])
const showAddCustomer = ref(false)
const showPromoModal = ref(false)
const editingPromo = ref(null)
const newCustomer = ref({ name: '', email: '', phone: '', tier: 'bronze', points: 0 })
const newPromo = ref({ name: '', code: '', type: 'percent', value: 10, validUntil: '' })

const totalLoyaltyPoints = computed(() =>
  customers.value.reduce((sum, c) => sum + (c.points ?? 0), 0)
)

// Dashboard & layout
const salesPeriod = ref('week')
const PAGE_TITLES = {
  Dashboard: 'Dashboard',
  Orders: 'Orders',
  Table: 'Table Management',
  Customer: 'Customers',
  Report: 'Sales Reports',
  Analytics: 'Analytics',
  Inventory: 'Inventory',
  Staff: 'Staff',
  Payments: 'Payments',
  Settings: 'Settings',
}
const isPlaceholderView = computed(() =>
  ['Inventory', 'Staff', 'Payments', 'Analytics', 'Settings'].includes(activeTab.value)
)
const pageTitle = computed(() => PAGE_TITLES[activeTab.value] || activeTab.value)

const parseOrderDate = (o) => {
  if (o.orderDateISO) return new Date(o.orderDateISO)
  const d = new Date(o.date)
  if (!isNaN(d.getTime())) return d
  const m = (o.date || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m) return new Date(+m[3], +m[2] - 1, +m[1])
  return null
}
const todayOrders = computed(() => {
  const today = new Date().toDateString()
  return completedOrderHistory.value.filter((o) => {
    const d = parseOrderDate(o)
    return d && d.toDateString() === today
  })
})
const todaySales = computed(() =>
  todayOrders.value.reduce((sum, o) => sum + (o.total ?? 0), 0)
)
const todayOrderCount = computed(() => todayOrders.value.length)
const yesterdayOrders = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const yesterday = d.toDateString()
  return completedOrderHistory.value.filter((o) => {
    const ordDate = parseOrderDate(o)
    return ordDate && ordDate.toDateString() === yesterday
  })
})
const yesterdaySales = computed(() =>
  yesterdayOrders.value.reduce((sum, o) => sum + (o.total ?? 0), 0)
)
const salesChange = computed(() => {
  if (yesterdaySales.value === 0) return todaySales.value > 0 ? 100 : 0
  return (((todaySales.value - yesterdaySales.value) / yesterdaySales.value) * 100).toFixed(1)
})
const orderCountChange = computed(() => {
  if (yesterdayOrders.value.length === 0) return todayOrderCount.value > 0 ? 100 : 0
  return (((todayOrderCount.value - yesterdayOrders.value.length) / yesterdayOrders.value.length) * 100).toFixed(1)
})
const activeTablesCount = computed(() => {
  return Object.keys(tableOrders.value)
    .filter((k) => k !== 'takeOut' && Number.isInteger(Number(k)))
    .filter((k) => (tableOrders.value[k] || []).length > 0).length
})
const tableOccupancy = computed(() =>
  TABLE_COUNT ? Math.round((activeTablesCount.value / TABLE_COUNT) * 100) : 0
)
const avgCheck = computed(() =>
  todayOrderCount.value > 0 ? todaySales.value / todayOrderCount.value : 0
)
const avgCheckChange = computed(() => {
  if (yesterdayOrders.value.length === 0) return 0
  const yesterdayAvg = yesterdaySales.value / yesterdayOrders.value.length
  if (yesterdayAvg === 0) return 0
  return (((avgCheck.value - yesterdayAvg) / yesterdayAvg) * 100).toFixed(1)
})
const topSellingToday = computed(() => {
  const count = {}
  for (const order of todayOrders.value) {
    for (const item of order.items || []) {
      const id = item.id
      if (!count[id]) count[id] = { ...item, qty: 0 }
      count[id].qty += item.qty || 0
    }
  }
  return Object.values(count)
    .sort((a, b) => (b.qty || 0) - (a.qty || 0))
    .slice(0, 8)
})

const addCustomer = async () => {
  const name = (newCustomer.value.name || '').trim()
  const email = (newCustomer.value.email || '').trim()
  if (!name || !email) return
  try {
    await $fetch('/api/customers', {
      method: 'POST',
      body: {
        name,
        email,
        phone: (newCustomer.value.phone || '').trim() || null,
        tier: newCustomer.value.tier || 'bronze',
        points: 0,
      },
    })
    await refreshCustomers()
    newCustomer.value = { name: '', email: '', phone: '', tier: 'bronze', points: 0 }
    showAddCustomer.value = false
  } catch (e) {
    alert(e.data?.statusMessage || e.message || 'Failed to add customer')
  }
}

const openAddPromo = () => {
  editingPromo.value = null
  newPromo.value = { name: '', code: '', type: 'percent', value: 10, validUntil: '' }
  showPromoModal.value = true
}

const openEditPromo = (p) => {
  editingPromo.value = p
  newPromo.value = {
    name: p.name || '',
    code: p.code || '',
    type: p.type || 'percent',
    value: p.value ?? 10,
    validUntil: p.validUntil || '',
  }
  showPromoModal.value = true
}

const closePromoModal = () => {
  showPromoModal.value = false
  editingPromo.value = null
  newPromo.value = { name: '', code: '', type: 'percent', value: 10, validUntil: '' }
}

const savePromotion = async () => {
  const name = (newPromo.value.name || '').trim()
  const code = (newPromo.value.code || '').trim().toUpperCase()
  if (!name || !code) {
    alert('Name and discount code are required')
    return
  }
  const body = {
    name,
    code,
    type: newPromo.value.type || 'percent',
    value: newPromo.value.value ?? 10,
    validUntil: (newPromo.value.validUntil || '').trim() || null,
  }
  try {
    if (editingPromo.value) {
      await $fetch(`/api/promotions/${editingPromo.value.id}`, {
        method: 'PUT',
        body,
      })
    } else {
      await $fetch('/api/promotions', {
        method: 'POST',
        body,
      })
    }
    await refreshPromotions()
    closePromoModal()
    if (appliedPromo.value && editingPromo.value && appliedPromo.value.id === editingPromo.value.id) {
      appliedPromo.value = promotions.value.find((p) => p.id === editingPromo.value.id) ?? appliedPromo.value
    }
  } catch (e) {
    alert(e.data?.statusMessage || e.message || 'Failed to save promotion')
  }
}

// Load menu items from API
onMounted(async () => {
  const route = useRoute()
  const tabFromUrl = route?.query?.tab
  if (tabFromUrl && ['Dashboard', 'Orders', 'Table', 'Inventory', 'Staff', 'Customer', 'Payments', 'Report', 'Analytics', 'Settings'].includes(tabFromUrl)) {
    activeTab.value = tabFromUrl
  } else {
    loadPosState()
  }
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

watch(activeTab, savePosState)
onBeforeUnmount(savePosState)

const filteredProducts = computed(() => {
  return PRODUCTS.value.filter(
    (p) =>
      (!selectedCategory.value || p.category === selectedCategory.value) &&
      p.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const setOrdersCategory = (chip) => {
  if (chip === 'All Items') {
    selectedCategory.value = ''
  } else {
    selectedCategory.value = chip
  }
}

const onProductClick = (product) => {
  if (product.category === 'Drink') {
    productToAddWithSugar.value = product
    selectedSugarLevel.value = 50
  } else {
    addToCart(product)
  }
}

const closeSugarModal = () => {
  productToAddWithSugar.value = null
}

const confirmAddDrinkWithSugar = () => {
  if (productToAddWithSugar.value) {
    addToCart(productToAddWithSugar.value, selectedSugarLevel.value)
    closeSugarModal()
  }
}

const addToCart = (product, sugarLevel = null) => {
  const isDrink = product.category === 'Drink'
  const matchFn = (item) => {
    if (item.id !== product.id) return false
    if (isDrink && sugarLevel != null) return item.sugarLevel === sugarLevel
    if (!isDrink) return item.sugarLevel == null
    return false
  }
  const existing = cart.value.find(matchFn)
  if (existing) {
    existing.qty += 1
  } else {
    const item = { ...product, qty: 1 }
    if (isDrink && sugarLevel != null) item.sugarLevel = sugarLevel
    cart.value.push(item)
  }
}

const updateQuantity = (id, sugarLevel, delta) => {
  const matchFn = (item) => item.id === id && (sugarLevel == null ? item.sugarLevel == null : item.sugarLevel === sugarLevel)
  const item = cart.value.find(matchFn)
  if (item) {
    item.qty = Math.max(0, item.qty + delta)
    if (item.qty === 0) {
      const idx = cart.value.findIndex(matchFn)
      if (idx >= 0) cart.value.splice(idx, 1)
    }
  }
}

const removeFromCart = (index) => {
  cart.value.splice(index, 1)
}

const rawSubtotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + item.price * item.qty, 0)
})

const orderCartDiscountPercent = computed(() => {
  if (!orderCartCustomerId.value) return 0
  const customer = customers.value.find((c) => c.id === orderCartCustomerId.value)
  return customer?.tier ? getTierDiscountPercent(customer.tier) : 0
})

const membershipDiscountAmount = computed(() => {
  return rawSubtotal.value * (orderCartDiscountPercent.value / 100)
})

const afterMembershipSubtotal = computed(() => {
  return Math.max(0, rawSubtotal.value - membershipDiscountAmount.value)
})

const promoDiscountAmount = computed(() => {
  const promo = appliedPromo.value
  if (!promo) return 0
  const sub = afterMembershipSubtotal.value
  if (promo.type === 'percent') {
    return sub * (Number(promo.value) / 100)
  }
  // fixed
  return Math.min(Number(promo.value) || 0, sub)
})

const subtotal = computed(() => {
  return Math.max(0, afterMembershipSubtotal.value - promoDiscountAmount.value)
})

const isPromoValid = (promo) => {
  if (!promo?.code) return false
  if (promo.validUntil) {
    const until = new Date(promo.validUntil)
    if (!isNaN(until.getTime()) && until < new Date()) return false
  }
  return true
}

const applyDiscountCode = () => {
  const code = (discountCodeInput.value || '').trim().toUpperCase()
  promoError.value = ''
  appliedPromo.value = null
  if (!code) return
  const promo = promotions.value.find(
    (p) => p.code && String(p.code).toUpperCase() === code && isPromoValid(p)
  )
  if (promo) {
    appliedPromo.value = promo
  } else {
    const found = promotions.value.find((p) => p.code && String(p.code).toUpperCase() === code)
    promoError.value = found ? 'This promotion has expired' : 'Invalid or expired discount code'
  }
}

const removeDiscountCode = () => {
  discountCodeInput.value = ''
  appliedPromo.value = null
  promoError.value = ''
}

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
  pendingOrder.value = {
    items: cart.value.map((i) => ({ ...i })),
    subtotal: subtotal.value,
    tax: tax.value,
    total: total.value,
    orderType: orderType.value,
    table: orderType.value === 'dineIn' ? selectedTable.value : null,
    date: new Date().toLocaleString(),
    appliedPromo: appliedPromo.value ? { id: appliedPromo.value.id, name: appliedPromo.value.name, type: appliedPromo.value.type, value: appliedPromo.value.value } : null,
  }
  membershipMode.value = orderCartCustomerId.value ? 'selected' : 'new'
  membershipNewCustomer.value = {
    name: '',
    email: '',
    phone: '',
    tier: 'bronze',
  }
  membershipPopup.value = true
}

const closeMembershipPopup = () => {
  membershipPopup.value = false
  membershipMode.value = 'guest'
  membershipNewCustomer.value = {
    name: '',
    email: '',
    phone: '',
    tier: 'bronze',
  }
  pendingOrder.value = null
}

const confirmMembershipAndContinue = async () => {
  if (!pendingOrder.value) return

  let attached = {}
  if (membershipMode.value === 'selected' && selectedCustomerForCheckout.value) {
    const c = selectedCustomerForCheckout.value
    attached = {
      customerId: c.id,
      customerName: c.name,
      membershipTier: c.tier,
    }
  } else if (membershipMode.value === 'new') {
    const name = (membershipNewCustomer.value.name || '').trim()
    const email = (membershipNewCustomer.value.email || '').trim()
    if (!name || !email) return
    const tier = membershipNewCustomer.value.tier || 'bronze'
    try {
      const created = await $fetch('/api/customers', {
        method: 'POST',
        body: {
          name,
          email,
          phone: (membershipNewCustomer.value.phone || '').trim() || null,
          tier,
          points: 0,
        },
      })
      await refreshCustomers()
      attached = {
        customerId: created.id,
        customerName: created.name,
        membershipTier: created.tier,
      }
      membershipNewCustomer.value = {
        name: '',
        email: '',
        phone: '',
        tier: 'bronze',
      }
    } catch (e) {
      alert(e.data?.statusMessage || e.message || 'Failed to create customer')
      return
    }
  } else {
    // Guest checkout
    attached = {
      customerId: null,
      customerName: 'Guest',
      membershipTier: null,
    }
  }

  const tier = attached.membershipTier
  const discountPct = tier ? getTierDiscountPercent(tier) : 0
  const rawSub = pendingOrder.value.items.reduce((s, i) => s + i.price * i.qty, 0)
  let discSub = Math.max(0, rawSub * (1 - discountPct / 100))
  const promo = pendingOrder.value.appliedPromo
  if (promo) {
    const promoDisc = promo.type === 'percent'
      ? discSub * (Number(promo.value) / 100)
      : Math.min(Number(promo.value) || 0, discSub)
    discSub = Math.max(0, discSub - promoDisc)
  }
  const tx = discSub * TAX_RATE
  const tot = discSub + tx

  pendingOrder.value = {
    ...pendingOrder.value,
    ...attached,
    subtotal: discSub,
    tax: tx,
    total: tot,
  }

  membershipPopup.value = false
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

const finalizeOrder = async (paymentInfo = {}) => {
  if (!pendingOrder.value) return
  const data = pendingOrder.value
  const targetKey = data.orderType === 'takeOut' ? 'takeOut' : data.table
  const existing = (tableOrders.value[targetKey] || []).map((i) => ({ ...i }))
  const merged = [...existing]
  for (const item of data.items) {
    const matchFn = (m) => m.id === item.id && (m.sugarLevel == null ? item.sugarLevel == null : m.sugarLevel === item.sugarLevel)
    const idx = merged.findIndex(matchFn)
    if (idx >= 0) {
      merged[idx] = { ...merged[idx], qty: merged[idx].qty + item.qty }
    } else {
      merged.push({ ...item })
    }
  }
  tableOrders.value[targetKey] = merged
  const tableNum = data.orderType === 'dineIn' ? data.table : null
  if (tableNum && !tableOccupiedSince.value[tableNum]) {
    tableOccupiedSince.value[tableNum] = Date.now()
  }

  // Award loyalty points: 1 point per $1 spent (membership customers only)
  if (data.customerId && data.total > 0) {
    const pointsToAdd = Math.floor(data.total)
    if (pointsToAdd > 0) {
      try {
        await $fetch(`/api/customers/${data.customerId}`, {
          method: 'PATCH',
          body: { addPoints: pointsToAdd },
        })
        await refreshCustomers()
      } catch (e) {
        console.error('Failed to award loyalty points:', e)
      }
    }
  }

  receiptData.value = { ...data, ...paymentInfo }
  completedOrderHistory.value.push({ ...data, ...paymentInfo, orderDateISO: new Date().toISOString() })
  closePaymentPopup()
  cart.value = []
  selectedTable.value = null
  removeDiscountCode()
}

// Generate QR code when QR popup opens
watch(showReservationsModal, (open) => {
  if (open) reservationError.value = false
})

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
