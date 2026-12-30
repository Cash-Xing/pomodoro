<template>
  <li class="item">
    <item-mark class="item-mark" :number="order" />

    <v-text-field
      v-if="edit"
      ref="textField"
      v-model="model"
      autofocus
      class="item-text"
      density="compact"
      hide-details="auto"
      label="修改事項"
      :rules="[rules.required(), rules.minLength(3)]"
    />

    <span v-else class="item-text">{{ item.text }}</span>

    <div class="item-actions">
      <template v-if="edit">
        <v-btn aria-label="取消修改" icon="mdi-undo" @click="cancelEdit"></v-btn>
        <v-btn aria-label="儲存修改" icon="mdi-check" @click="submitEdit"></v-btn>
      </template>

      <template v-else>
        <v-btn :aria-label="`修改「${item.text}」`" icon="mdi-pencil" @click="startEdit"></v-btn>

        <v-btn
          :aria-label="`刪除「${item.text}」`"
          icon="mdi-delete"
          @click="emit('delete')"
        ></v-btn>
      </template>
    </div>
  </li>
</template>

<script setup>
import { ref, useTemplateRef } from 'vue'
import { useRules } from 'vuetify'
import ItemMark from '@/components/ItemMark.vue'

const rules = useRules()

const props = defineProps({
  item: {
    type: Object,
  },
  // 第幾個要做的
  order: {
    type: Number,
  },
})

const emit = defineEmits(['update', 'delete'])

const textField = useTemplateRef('textField')

const edit = ref(false)
const model = ref('')

const startEdit = () => {
  model.value = props.item.text
  edit.value = true
}

const cancelEdit = () => {
  edit.value = false
}

const submitEdit = () => {
  if (!textField.value.isValid) return
  emit('update', model.value)
  edit.value = false
}
</script>
