// Конфигурация оптимизации для системы переводов
// Phase 5: Bundle Size Optimization & Hot Reload

export interface OptimizationConfig {
  // Bundle size оптимизация
  treeShaking: boolean;
  lazyLoading: boolean;
  moduleChunking: boolean;
  
  // Hot reload поддержка
  hmrEnabled: boolean;
  devMode: boolean;
  
  // Кэширование
  cacheTranslations: boolean;
  cacheDuration: number;
  
  // Валидация
  runtimeValidation: boolean;
  compileTimeValidation: boolean;
}

// Конфигурация по умолчанию
export const defaultOptimizationConfig: OptimizationConfig = {
  // Bundle optimization
  treeShaking: true,
  lazyLoading: true,
  moduleChunking: true,
  
  // Hot reload
  hmrEnabled: process.env.NODE_ENV === 'development',
  devMode: process.env.NODE_ENV === 'development',
  
  // Caching
  cacheTranslations: true,
  cacheDuration: 5 * 60 * 1000, // 5 минут
  
  // Validation
  runtimeValidation: process.env.NODE_ENV === 'development',
  compileTimeValidation: true,
};

// Vite конфигурация для оптимизации переводов
export const viteI18nOptimization = {
  build: {
    rollupOptions: {
      output: {
        // Разделение переводов по языкам
        manualChunks: {
          'i18n-en': ['./src/i18n/locales/en/index.ts'],
          'i18n-es': ['./src/i18n/locales/es/index.ts'],
          'i18n-ru': ['./src/i18n/locales/ru/index.ts'],
        },
      },
    },
    // Минификация переводов
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  
  // Hot Module Replacement для переводов
  server: {
    hmr: {
      overlay: true,
    },
  },
  
  // Оптимизация зависимостей
  optimizeDeps: {
    include: [
      'src/i18n/index.ts',
      'src/i18n/legacy.ts',
      'src/i18n/hooks/useLanguage.ts',
      'src/i18n/hooks/useTypedLanguage.ts',
    ],
  },
};

// Webpack конфигурация (если используется)
export const webpackI18nOptimization = {
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        i18n: {
          test: /[\\/]src[\\/]i18n[\\/]/,
          name: 'i18n',
          chunks: 'all',
          priority: 10,
        },
        'i18n-locales': {
          test: /[\\/]src[\\/]i18n[\\/]locales[\\/]/,
          name: 'i18n-locales',
          chunks: 'all',
          priority: 20,
        },
      },
    },
  },
  
  // Tree shaking для переводов
  module: {
    rules: [
      {
        test: /[\\/]src[\\/]i18n[\\/].*\.ts$/,
        sideEffects: false, // Включаем tree shaking
      },
    ],
  },
};

// Lazy loading утилиты
export const createLazyLocale = (locale: string) => {
  return () => {
    switch (locale) {
      case 'en':
        return import('../locales/en');
      case 'es':
        return import('../locales/es');
      case 'ru':
        return import('../locales/ru');
      default:
        return import('../locales/en'); // fallback
    }
  };
};

// Кэширование переводов
class TranslationCache {
  private cache = new Map<string, string>();
  private cacheTimestamps = new Map<string, number>();
  private config: OptimizationConfig;

  constructor(config: OptimizationConfig = defaultOptimizationConfig) {
    this.config = config;
  }

  get(key: string): string | undefined {
    if (!this.config.cacheTranslations) {
      return undefined;
    }

    const timestamp = this.cacheTimestamps.get(key);
    if (timestamp && Date.now() - timestamp > this.config.cacheDuration) {
      this.cache.delete(key);
      this.cacheTimestamps.delete(key);
      return undefined;
    }

    return this.cache.get(key);
  }

  set(key: string, value: string): void {
    if (!this.config.cacheTranslations) {
      return;
    }

    this.cache.set(key, value);
    this.cacheTimestamps.set(key, Date.now());
  }

  clear(): void {
    this.cache.clear();
    this.cacheTimestamps.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

// Singleton instance кэша
export const translationCache = new TranslationCache();

// Hot reload поддержка
export const setupHotReload = () => {
  if (!defaultOptimizationConfig.hmrEnabled) {
    return;
  }

  // Vite HMR
  if (import.meta.hot) {
    import.meta.hot.accept(['../locales/en', '../locales/es', '../locales/ru'], () => {
      console.log('🔄 Translations hot reloaded');
      translationCache.clear();
      
      // Уведомляем компоненты об обновлении
      window.dispatchEvent(new CustomEvent('i18n-hot-reload'));
    });
  }

  // Webpack HMR
  if (module.hot) {
    module.hot.accept(['../locales/en', '../locales/es', '../locales/ru'], () => {
      console.log('🔄 Translations hot reloaded');
      translationCache.clear();
      
      window.dispatchEvent(new CustomEvent('i18n-hot-reload'));
    });
  }
};

// Performance monitoring
export class PerformanceMonitor {
  private metrics = new Map<string, number[]>();

  startTimer(operation: string): () => void {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      if (!this.metrics.has(operation)) {
        this.metrics.set(operation, []);
      }
      
      this.metrics.get(operation)!.push(duration);
      
      if (defaultOptimizationConfig.devMode) {
        console.debug(`⏱️ ${operation}: ${duration.toFixed(2)}ms`);
      }
    };
  }

  getAverageTime(operation: string): number {
    const times = this.metrics.get(operation) || [];
    if (times.length === 0) return 0;
    
    return times.reduce((sum, time) => sum + time, 0) / times.length;
  }

  getMetrics(): Record<string, { average: number; count: number; total: number }> {
    const result: Record<string, { average: number; count: number; total: number }> = {};
    
    this.metrics.forEach((times, operation) => {
      const total = times.reduce((sum, time) => sum + time, 0);
      result[operation] = {
        average: total / times.length,
        count: times.length,
        total,
      };
    });
    
    return result;
  }

  reset(): void {
    this.metrics.clear();
  }
}

// Singleton instance монитора
export const performanceMonitor = new PerformanceMonitor();

// Development утилиты
export const DevTools = {
  // Проверка bundle size
  analyzeBundleSize: () => {
    if (!defaultOptimizationConfig.devMode) {
      return;
    }

    console.group('📦 I18n Bundle Analysis');
    console.log('Cache size:', translationCache.size());
    console.log('Performance metrics:', performanceMonitor.getMetrics());
    console.groupEnd();
  },

  // Валидация производительности
  validatePerformance: () => {
    const metrics = performanceMonitor.getMetrics();
    const issues: string[] = [];

    Object.entries(metrics).forEach(([operation, data]) => {
      if (data.average > 10) { // Более 10ms считается медленным
        issues.push(`⚠️ ${operation} is slow: ${data.average.toFixed(2)}ms average`);
      }
    });

    if (issues.length > 0) {
      console.warn('Performance issues detected:', issues);
    } else {
      console.log('✅ All i18n operations are performing well');
    }
  },

  // Проверка tree shaking
  checkTreeShaking: () => {
    console.log('🌳 Tree shaking enabled:', defaultOptimizationConfig.treeShaking);
    console.log('📦 Lazy loading enabled:', defaultOptimizationConfig.lazyLoading);
    console.log('🔄 HMR enabled:', defaultOptimizationConfig.hmrEnabled);
  },
};

// Экспорт для внешнего использования
export {
  TranslationCache,
  PerformanceMonitor,
  createLazyLocale,
  setupHotReload,
}; 