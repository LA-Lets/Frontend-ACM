import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    proxy: {
      '/auth': {
        target: 'https://auth-1-k5wy.onrender.com',
        changeOrigin: true,
        secure: true,
      },
      '/access-control': {
        target: 'https://access-control-ty60.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
