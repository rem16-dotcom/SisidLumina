import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The folder name of YOUR repo inside C:\xampp\htdocs  (the same name you used in `git clone`)
const REPO = 'it304-3b-ucat-remiel'

// In development, React runs on http://localhost:5173 and PHP runs on XAMPP's Apache.
// This proxy forwards every /api/... request to your PHP API, so the login cookie works
// and the code never needs the full URL.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, `/${REPO}/api`),
      },
    },
  },
})
