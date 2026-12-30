/**
 * plugins/vuetify.js
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Composables
import { createVuetify } from 'vuetify'
import { zhHant } from 'vuetify/locale'
import { THEMES } from '@/constants/themes'
// Styles
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: 'system',
    // 先用預設主題的顏色，App.vue 會再換成使用者選的
    themes: THEMES[0].palettes,
  },
  defaults: {
    VBtn: { rounded: 'lg', variant: 'text' },
    VTextField: { color: 'accent', variant: 'outlined' },
  },
  locale: {
    locale: 'zhHant',
    messages: { zhHant },
  },
})
