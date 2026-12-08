import { defineConfig, loadEnv } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'

const createProxyEntry = (target, rewriteCookies = false, secure = true) => ({
  target,
  changeOrigin: true,
  secure,
  ...(rewriteCookies
    ? {
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes, req) => {
            const isHttps =
              Boolean(req.socket?.encrypted) ||
              req.headers['x-forwarded-proto'] === 'https'
            const setCookie = proxyRes.headers['set-cookie']
            if (!isHttps && Array.isArray(setCookie)) {
              proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
                cookie
                  .replace(/;\s*Secure/gi, '')
                  .replace(/;\s*Domain=[^;]+/gi, ''),
              )
            }
          })
        },
      }
    : {}),
})

const createProxyConfig = (authTarget, apiTarget, backendTarget) => ({
  // New gateway: /backend/lets/{auth|acm|oms}/... is forwarded as-is.
  ...(backendTarget
    ? { '/backend': createProxyEntry(backendTarget, true, false) }
    : {}),
  '/auth': createProxyEntry(authTarget, true),
  '/access-control': createProxyEntry(apiTarget, false),
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const authTarget =
    env.VITE_AUTH_PROXY_TARGET || 'https://auth-1-k5wy.onrender.com'
  const apiTarget =
    env.VITE_API_PROXY_TARGET || 'https://access-control-ty60.onrender.com'
  const backendTarget = env.VITE_BACKEND_PROXY_TARGET || ''
  const proxy = createProxyConfig(authTarget, apiTarget, backendTarget)

  return {
    plugins: [
      tailwindcss(),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
    server: { proxy },
    preview: { proxy },
  }
})
