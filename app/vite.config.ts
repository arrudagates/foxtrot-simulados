import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' so the built site works from any path (GitHub Pages project or user site)
export default defineConfig({
  base: './',
  plugins: [react()],
})
