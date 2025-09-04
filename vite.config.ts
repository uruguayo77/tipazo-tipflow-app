import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: '0.0.0.0', // Явно указываем все интерфейсы
    port: 8081, // Используем порт 8081
    open: false,
    strictPort: true, // Не менять порт если занят
    cors: true // Разрешаем CORS для внешних запросов
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})
