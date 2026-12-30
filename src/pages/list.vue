<template>
  <v-container class="list-page">
    <section class="sheet">
      <h1 class="sheet-title">
        未完成
        <span class="sheet-count">{{ list.items.length }}</span>
      </h1>

      <div class="sheet-body">
        <v-text-field
          ref="newItemTextField"
          v-model="newItem"
          clearable
          hint="三個字以上才能新增"
          label="新增事項"
          :rules="[rules.required(), rules.minLength(3)]"
          @keydown.enter="addItem"
          @update:focused="onNewItemFocusUpdate"
        >
          <template #append>
            <v-btn
              color="accent"
              height="56"
              prepend-icon="mdi-plus"
              variant="flat"
              @click="addItem"
            >
              新增
            </v-btn>
          </template>
        </v-text-field>

        <ul v-auto-animate class="items">
          <list-item
            v-for="(item, idx) in list.items"
            :key="item.id"
            :item="item"
            :order="idx + 1"
            @delete="list.delItem(item.id)"
            @update="(text) => list.editItem(item.id, text)"
          />

          <li v-if="list.items.length === 0" key="empty" class="items-empty">
            沒有事項，在上面新增一個吧
          </li>
        </ul>
      </div>
    </section>

    <section class="sheet">
      <h1 class="sheet-title">
        已完成
        <span class="sheet-count">{{ list.finishedItems.length }}</span>
      </h1>

      <div class="sheet-body">
        <ul v-auto-animate class="items">
          <li v-for="(item, idx) in list.finishedItems" :key="item.id" class="item">
            <item-mark class="item-mark" done :number="idx + 1" />

            <span class="item-text">{{ item.text }}</span>

            <div class="item-actions">
              <v-btn
                :aria-label="`刪除「${item.text}」`"
                icon="mdi-delete"
                @click="list.delFinishedItem(item.id)"
              ></v-btn>
            </div>
          </li>

          <li v-if="list.finishedItems.length === 0" key="empty" class="items-empty">
            沒有事項，完成後會收在這裡
          </li>
        </ul>
      </div>
    </section>
  </v-container>
</template>

<script setup>
import { vAutoAnimate } from '@formkit/auto-animate/vue'
import { nextTick, ref, useTemplateRef } from 'vue'
import { useRules } from 'vuetify'
import ItemMark from '@/components/ItemMark.vue'
import ListItem from '@/components/ListItem.vue'
import { useListStore } from '@/stores/list'

const rules = useRules()
const list = useListStore()

const newItem = ref('')
const newItemTextField = useTemplateRef('newItemTextField')

const addItem = () => {
  if (!newItemTextField.value.isValid) return

  list.addItem(newItem.value)

  newItemTextField.value.reset()
}

const onNewItemFocusUpdate = async (focus) => {
  if (!focus && !newItem.value) {
    await nextTick()
    newItemTextField.value.resetValidation()
  }
}
</script>

<route lang="yaml">
meta:
  title: 事項
</route>

<style scoped>
.list-page {
  display: grid;
  gap: 28px;
  align-items: start;
  padding-block: 16px 40px;
}

@media (min-width: 960px) {
  .list-page {
    grid-template-columns: 3fr 2fr;
  }
}

.items {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

/* 每一列的樣式在 ListItem 也會用到 */
.items :deep(.item) {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  padding-block: 6px;
}

.items :deep(.item + .item) {
  border-top: 1px solid rgb(var(--v-theme-rule));
}

.items :deep(.item-mark) {
  flex: none;
  width: 38px;
}

.items :deep(.item-text) {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.items :deep(.item-actions) {
  display: flex;
  flex: none;
  margin-right: -12px;
  color: rgb(var(--v-theme-soft));
}

.items-empty {
  padding-block: 20px;
  color: rgb(var(--v-theme-soft));
}
</style>
