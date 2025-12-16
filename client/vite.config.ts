import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vitejs.dev/config/
export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        // FIXME: Wait for bootstrap upgrade that fixes deprecated sass utils
        silenceDeprecations: [ 'import', 'color-functions', 'global-builtin', 'if-function' ]
      }
    }
  },
  plugins: [
    vue(),
    vueDevTools(),
    visualizer({ open: true })
  ],
  server: {
    port: 8080
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
