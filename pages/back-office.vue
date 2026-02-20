<template>
  <div class="app">
    <aside class="app-sidebar">
      <div class="sidebar-logo">RestoPOS</div>
      <nav class="sidebar-nav">
        <div class="sidebar-section">
          <span class="sidebar-section-title">MAIN</span>
          <NuxtLink to="/?tab=Orders" class="sidebar-item">
            <span class="sidebar-icon">🛒</span>
            <span>Orders</span>
          </NuxtLink>
          <NuxtLink to="/?tab=Table" class="sidebar-item">
            <span class="sidebar-icon">▢</span>
            <span>Tables</span>
          </NuxtLink>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">MANAGEMENT</span>
          <NuxtLink to="/?tab=Inventory" class="sidebar-item">
            <span class="sidebar-icon">📦</span>
            <span>Inventory</span>
          </NuxtLink>
          <NuxtLink to="/?tab=Staff" class="sidebar-item">
            <span class="sidebar-icon">👥</span>
            <span>Staff</span>
          </NuxtLink>
          <NuxtLink to="/?tab=Customer" class="sidebar-item">
            <span class="sidebar-icon">👤</span>
            <span>Customers</span>
          </NuxtLink>
          <span class="sidebar-item active">
            <span class="sidebar-icon">☰</span>
            <span>Menu Management</span>
          </span>
          <NuxtLink to="/?tab=Payments" class="sidebar-item">
            <span class="sidebar-icon">💵</span>
            <span>Payments</span>
          </NuxtLink>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">REPORTS</span>
          <NuxtLink to="/?tab=Dashboard" class="sidebar-item">
            <span class="sidebar-icon">📊</span>
            <span>Dashboard</span>
          </NuxtLink>
        </div>
        <div class="sidebar-section">
          <span class="sidebar-section-title">SETTINGS</span>
          <NuxtLink to="/?tab=Settings" class="sidebar-item">
            <span class="sidebar-icon">⚙</span>
            <span>Settings</span>
          </NuxtLink>
        </div>
      </nav>
    </aside>

    <div class="app-main-wrap">
      <header class="topbar">
        <h1 class="topbar-title">Menu Management</h1>
        <div class="topbar-user">
          <span class="topbar-user-name">Admin User</span>
          <span class="topbar-user-role">Manager</span>
          <div class="topbar-avatar">AU</div>
        </div>
      </header>

      <main class="backoffice-main">
        <aside class="backoffice-sidebar">
          <h2 class="sidebar-title">Back Office</h2>
          <ul class="backoffice-menu">
            <li>
              <button
                class="backoffice-menu-btn"
                :class="{ active: activeSection === 'items' }"
                @click="activeSection = 'items'"
              >
                Menu Items
              </button>
            </li>
            <li>
              <button
                class="backoffice-menu-btn"
                :class="{ active: activeSection === 'summary' }"
                @click="activeSection = 'summary'"
              >
                Summary
              </button>
            </li>
          </ul>
        </aside>

        <section class="backoffice-content">
        <section v-if="activeSection === 'items'" class="backoffice-panel">
          <div class="backoffice-panel-header">
            <h2 class="backoffice-title">All Menu Items</h2>
            <NuxtLink to="/add-menu" class="btn-primary">
              + Add Menu
            </NuxtLink>
          </div>

          <div v-if="pending" class="loading-message">
            Loading items...
          </div>
          <div v-else-if="error" class="empty-message">
            Failed to load items. Please try again.
          </div>
          <div v-else-if="!items || items.length === 0" class="empty-message">
            No items found. Start by adding a new menu item.
          </div>
          <template v-else>
            <!-- Mobile: card list with visible Edit/Remove -->
            <div class="backoffice-list-mobile">
              <div
                v-for="(item, index) in items"
                :key="item.id"
                class="backoffice-item-card"
              >
                <div class="backoffice-item-card-main">
                  <span class="backoffice-item-card-name">{{ item.name }}</span>
                  <span class="backoffice-item-card-meta">{{ item.category }} · ${{ item.price.toFixed(2) }}</span>
                  <span v-if="item.imagePath" class="badge badge-success">Image</span>
                  <span v-else class="badge badge-muted">No image</span>
                </div>
                <div class="backoffice-item-card-actions">
                  <button
                    type="button"
                    class="btn-icon btn-edit"
                    @click="openEdit(item)"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    class="btn-icon btn-remove"
                    @click="confirmRemove(item)"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
            <!-- Desktop: table -->
            <div class="backoffice-table-wrapper">
              <table class="backoffice-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th class="align-right">Price</th>
                    <th>Image</th>
                    <th>Created</th>
                    <th class="th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in items" :key="item.id">
                    <td>{{ index + 1 }}</td>
                    <td>{{ item.name }}</td>
                    <td>{{ item.category }}</td>
                    <td class="align-right">${{ item.price.toFixed(2) }}</td>
                    <td>
                      <span v-if="item.imagePath" class="badge badge-success">Yes</span>
                      <span v-else class="badge badge-muted">No</span>
                    </td>
                    <td>{{ formatDate(item.createdAt) }}</td>
                    <td class="td-actions">
                      <button
                        type="button"
                        class="btn-icon btn-edit"
                        title="Edit"
                        @click="openEdit(item)"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        class="btn-icon btn-remove"
                        title="Remove"
                        @click="confirmRemove(item)"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </section>

        <section v-else class="backoffice-panel">
          <h2 class="backoffice-title">Summary</h2>
          <p class="backoffice-summary-text">
            This section can show aggregated statistics (coming soon). For now, use the
            "Menu Items" tab to manage your menu.
          </p>
        </section>
      </section>
    </main>
    </div>

    <!-- Edit modal -->
    <div v-if="editingItem" class="modal-overlay">
      <div class="modal-card">
        <h3 class="modal-title">Edit Menu Item</h3>
        <form class="edit-form" @submit.prevent="submitEdit">
          <div class="form-group">
            <label class="form-label" for="edit-name">Name</label>
            <input
              id="edit-name"
              v-model="editForm.name"
              type="text"
              class="form-input"
              required
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-price">Price</label>
            <input
              id="edit-price"
              v-model.number="editForm.price"
              type="number"
              min="0"
              step="0.01"
              class="form-input"
              required
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-category">Category</label>
            <input
              id="edit-category"
              v-model="editForm.category"
              type="text"
              class="form-input"
              required
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-image">Picture (optional)</label>
            <input
              :key="editingItem ? editingItem.id : 'new'"
              id="edit-image"
              type="file"
              accept="image/*"
              class="form-file"
              @change="onEditImageChange"
            />
            <p v-if="editingItem && editingItem.imagePath" class="form-hint">
              Current image: {{ editingItem.imagePath.replace(/^.*\//, '') }}. Choose a new file to replace.
            </p>
            <p v-else class="form-hint">
              Add or replace the item image.
            </p>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" @click="closeEdit">
              Cancel
            </button>
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Remove confirm -->
    <div v-if="removingItem" class="modal-overlay">
      <div class="modal-card modal-confirm">
        <h3 class="modal-title">Remove item?</h3>
        <p class="modal-message">
          Are you sure you want to remove "{{ removingItem.name }}" from the menu?
        </p>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" @click="cancelRemove">
            Cancel
          </button>
          <button type="button" class="btn-danger" :disabled="isRemoving" @click="submitRemove">
            {{ isRemoving ? 'Removing...' : 'Remove' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'

const activeSection = ref('items')

const { data: menuData, pending, error, refresh } = await useFetch('/api/menu')
const items = computed(() => Array.isArray(menuData.value) ? menuData.value : [])

const formatDate = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return d.toLocaleString()
}

// Edit
const editingItem = ref(null)
const editForm = reactive({ name: '', price: '', category: '', imageFile: null })
const isSaving = ref(false)

function openEdit(item) {
  editingItem.value = item
  editForm.name = item.name
  editForm.price = item.price
  editForm.category = item.category
  editForm.imageFile = null
}

function closeEdit() {
  editingItem.value = null
  editForm.imageFile = null
}

function onEditImageChange(event) {
  const [file] = event.target.files || []
  editForm.imageFile = file || null
}

async function submitEdit() {
  if (!editingItem.value) return
  isSaving.value = true
  try {
    const id = editingItem.value.id
    const url = `/api/menu/${id}`
    if (editForm.imageFile) {
      const formData = new FormData()
      formData.append('name', editForm.name.trim())
      formData.append('price', String(Number(editForm.price)))
      formData.append('category', editForm.category.trim())
      formData.append('image', editForm.imageFile)
      await $fetch(url, { method: 'PUT', body: formData })
    } else {
      await $fetch(url, {
        method: 'PUT',
        body: {
          name: editForm.name.trim(),
          price: Number(editForm.price),
          category: editForm.category.trim(),
        },
      })
    }
    closeEdit()
    await refresh()
  } catch (e) {
    alert(e.data?.statusMessage || e.message || 'Failed to update item')
  } finally {
    isSaving.value = false
  }
}

// Remove
const removingItem = ref(null)
const isRemoving = ref(false)

function confirmRemove(item) {
  removingItem.value = item
}

function cancelRemove() {
  removingItem.value = null
}

async function submitRemove() {
  if (!removingItem.value) return
  isRemoving.value = true
  try {
    await $fetch(`/api/menu/${removingItem.value.id}`, {
      method: 'DELETE',
    })
    cancelRemove()
    await refresh()
  } catch (e) {
    alert(e.data?.statusMessage || e.message || 'Failed to remove item')
  } finally {
    isRemoving.value = false
  }
}
</script>
