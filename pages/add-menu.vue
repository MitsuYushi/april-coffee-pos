<template>
  <div class="app">
    <header class="header">
      <h1 class="brand">
        April Coffee and Bakery
      </h1>
      <nav class="nav">
        <NuxtLink to="/back-office" class="nav-btn">← Menu Management</NuxtLink>
        <NuxtLink to="/" class="nav-btn">POS</NuxtLink>
      </nav>
    </header>

    <main class="add-menu-page">
      <section class="add-menu-card">
        <h2 class="add-menu-title">Add Menu Item</h2>
        <p class="add-menu-subtitle">
          Create a new item for your cafe menu.
        </p>

        <form class="add-menu-form" @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label" for="menu-name">Name</label>
            <input
              id="menu-name"
              v-model="name"
              type="text"
              class="form-input"
              placeholder="e.g. Iced Latte"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="menu-price">Price</label>
            <input
              id="menu-price"
              v-model.number="price"
              type="number"
              min="0"
              step="0.01"
              class="form-input"
              placeholder="e.g. 4.50"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="menu-image">Picture</label>
            <input
              id="menu-image"
              type="file"
              accept="image/*"
              class="form-file"
              @change="onFileChange"
            />
            <p class="form-hint">
              Optional. JPG or PNG is recommended.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label" for="menu-category">Category</label>
            <div class="add-menu-categories-row">
              <select
                id="menu-category"
                v-model="selectedCategory"
                class="form-select"
                @change="onCategoryChange"
              >
                <option
                  v-for="cat in availableCategories"
                  :key="cat"
                  :value="cat"
                >
                  {{ cat }}
                </option>
                <option value="__new">+ Add new category…</option>
              </select>

              <input
                v-if="useCustomCategory"
                v-model="customCategory"
                type="text"
                class="form-input"
                placeholder="New category name"
              />
              <p class="form-hint">
                Choose an existing category or add a new one if needed.
              </p>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary" @click="goBack">
              Cancel
            </button>
            <button
              type="submit"
              class="btn-primary"
              :disabled="!canSubmit || isSubmitting"
            >
              {{ isSubmitting ? 'Saving...' : 'Save Menu' }}
            </button>
          </div>
        </form>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const name = ref('')
const price = ref(null)
const imageFile = ref(null)

const availableCategories = ref(['Drink', 'Bakery', 'Food'])
const selectedCategory = ref(availableCategories.value[0])
const useCustomCategory = ref(false)
const customCategory = ref('')

const onCategoryChange = () => {
  if (selectedCategory.value === '__new') {
    useCustomCategory.value = true
    customCategory.value = ''
  } else {
    useCustomCategory.value = false
  }
}

const onFileChange = (event) => {
  const [file] = event.target.files || []
  imageFile.value = file || null
}

const canSubmit = computed(() => {
  if (!name.value || price.value == null || price.value < 0) return false
  if (useCustomCategory.value) {
    return !!customCategory.value.trim()
  }
  return !!selectedCategory.value && selectedCategory.value !== '__new'
})

const isSubmitting = ref(false)

const handleSubmit = async () => {
  const finalCategory = useCustomCategory.value
    ? customCategory.value.trim()
    : selectedCategory.value

  if (!finalCategory) return

  isSubmitting.value = true

  try {
    const formData = new FormData()
    formData.append('name', name.value.trim())
    formData.append('price', price.value.toString())
    formData.append('category', finalCategory)
    if (imageFile.value) {
      formData.append('image', imageFile.value)
    }

    const response = await $fetch('/api/menu', {
      method: 'POST',
      body: formData,
    })

    if (response && response.success) {
      alert('Menu item created successfully!')
      // Reset form
      name.value = ''
      price.value = null
      imageFile.value = null
      selectedCategory.value = availableCategories.value[0]
      useCustomCategory.value = false
      customCategory.value = ''
      router.push('/back-office')
    }
  } catch (error) {
    console.error('Error creating menu item:', error)
    const message =
      (error && error.data && (error.data.message || error.data.statusMessage)) ||
      (error && error.message) ||
      'Failed to create menu item. Please try again.'
    alert(message)
  } finally {
    isSubmitting.value = false
  }
}

const goBack = () => {
  router.push('/back-office')
}
</script>

