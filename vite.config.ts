import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: false,
    open: true,
    watch: {
      ignored: ["**/android/**"],
    },
    // Настройка для Service Worker
    middlewareMode: false,
  },
  plugins: [
    react(),
    // Плагин для корректной подачи Service Worker
    {
      name: 'configure-server',
      configureServer(server) {
        server.middlewares.use('/firebase-messaging-sw.js', (req, res, next) => {
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Service-Worker-Allowed', '/');
          next();
        });
      }
    }
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: ['chrome87', 'edge88', 'firefox78', 'safari14'],
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tooltip'],
          query: ['@tanstack/react-query'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
    chunkSizeWarningLimit: 1000, // Уменьшаем лимит предупреждений
  },
  optimizeDeps: {
    include: [
      'react', 
      'react-dom', 
      '@supabase/supabase-js',
      'react-router-dom',
      '@tanstack/react-query'
    ],
  },
  // Настройка для статических файлов
  publicDir: 'public',
}));
