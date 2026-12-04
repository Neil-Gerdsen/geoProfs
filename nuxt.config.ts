import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  modules: [
    '@nuxtjs/supabase',
    '@nuxt/ui'
  ],

  vite: {
    plugins: [tailwindcss()]
  },

  supabase: {
    redirect: true,
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      exclude: []
    },
    cookieOptions: {
      maxAge: 60 * 60 * 2, // 2 uur
      sameSite: 'lax',
      secure: !import.meta.dev
    }
  }
})