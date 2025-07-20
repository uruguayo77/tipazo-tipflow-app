import { Preferences } from '@capacitor/preferences';

export interface ErrorLog {
  timestamp: string;
  error: string;
  stack?: string;
  component?: string;
  userAgent?: string;
}

export class ErrorLogger {
  private static readonly LOG_KEY = 'app_error_logs';
  private static readonly MAX_LOGS = 50;

  static async logError(error: Error, component?: string) {
    try {
      const errorLog: ErrorLog = {
        timestamp: new Date().toISOString(),
        error: error.message,
        stack: error.stack,
        component,
        userAgent: navigator.userAgent
      };

      console.error('Error logged:', errorLog);

      // Получаем существующие логи
      const existingLogs = await this.getLogs();
      
      // Добавляем новый лог
      existingLogs.unshift(errorLog);
      
      // Ограничиваем количество логов
      if (existingLogs.length > this.MAX_LOGS) {
        existingLogs.splice(this.MAX_LOGS);
      }

      // Сохраняем обратно
      await Preferences.set({
        key: this.LOG_KEY,
        value: JSON.stringify(existingLogs)
      });

    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  static async getLogs(): Promise<ErrorLog[]> {
    try {
      const { value } = await Preferences.get({ key: this.LOG_KEY });
      return value ? JSON.parse(value) : [];
    } catch {
      return [];
    }
  }

  static async clearLogs() {
    try {
      await Preferences.remove({ key: this.LOG_KEY });
    } catch (error) {
      console.error('Failed to clear logs:', error);
    }
  }
}

// Глобальный обработчик ошибок
window.addEventListener('error', (event) => {
  ErrorLogger.logError(new Error(event.message), 'Global Error Handler');
});

window.addEventListener('unhandledrejection', (event) => {
  ErrorLogger.logError(new Error(event.reason), 'Unhandled Promise Rejection');
}); 