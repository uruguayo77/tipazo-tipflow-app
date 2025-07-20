import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AIAnalyticsService } from '@/services/aiAnalyticsService';

interface AIStats {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  avgResponseTime: number;
  cpuUsage: number;
  ramUsage: number;
  gpuUsage: number;
  moderationActions: number;
  spamDetected: number;
  toxicityDetected: number;
}

interface AIModel {
  id: string;
  model_name: string;
  model_type: string;
  huggingface_model: string;
  is_active: boolean;
  auto_update: boolean;
  cache_enabled: boolean;
  confidence_threshold: number;
  max_text_length: number;
  performance_mode: string;
}

interface RiskWeight {
  id: string;
  weight_name: string;
  weight_value: number;
  description: string;
  auto_adjust: boolean;
  consider_seasonality: boolean;
  consider_holidays: boolean;
}

interface AILog {
  id: string;
  log_level: string;
  message: string;
  model_name?: string;
  processing_time_ms?: number;
  created_at: string;
}

interface ModerationConfig {
  id: string;
  auto_moderation_enabled: boolean;
  spam_filter_enabled: boolean;
  toxicity_filter_enabled: boolean;
  threat_detection_enabled: boolean;
  severity_level: string;
  violation_action: string;
  toxicity_threshold: number;
  spam_threshold: number;
  abuse_threshold: number;
}

export const useAIAnalytics = () => {
  const [stats, setStats] = useState<AIStats | null>(null);
  const [models, setModels] = useState<AIModel[]>([]);
  const [weights, setWeights] = useState<RiskWeight[]>([]);
  const [logs, setLogs] = useState<AILog[]>([]);
  const [moderationConfig, setModerationConfig] = useState<ModerationConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Загрузка статистики
  const loadStats = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_analytics_stats')
        .select('*')
        .eq('date', new Date().toISOString().split('T')[0])
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setStats({
          totalQueries: data.total_queries,
          successfulQueries: data.successful_queries,
          failedQueries: data.failed_queries,
          avgResponseTime: data.avg_response_time_ms,
          cpuUsage: data.cpu_usage_percent,
          ramUsage: data.ram_usage_gb,
          gpuUsage: data.gpu_usage_percent,
          moderationActions: data.moderation_actions,
          spamDetected: data.spam_detected,
          toxicityDetected: data.toxicity_detected,
        });
      }
    } catch (err) {
      console.error('Ошибка загрузки статистики:', err);
      setError('Не удалось загрузить статистику');
    }
  };

  // Загрузка моделей
  const loadModels = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_models_config')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setModels(data || []);
    } catch (err) {
      console.error('Ошибка загрузки моделей:', err);
      setError('Не удалось загрузить модели');
    }
  };

  // Загрузка весов рисков
  const loadWeights = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_risk_weights')
        .select('*')
        .order('weight_name');

      if (error) throw error;
      setWeights(data || []);
    } catch (err) {
      console.error('Ошибка загрузки весов:', err);
      setError('Не удалось загрузить веса рисков');
    }
  };

  // Загрузка логов
  const loadLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_usage_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      console.error('Ошибка загрузки логов:', err);
      setError('Не удалось загрузить логи');
    }
  };

  // Загрузка настроек модерации
  const loadModerationConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_moderation_config')
        .select('*')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setModerationConfig(data);
    } catch (err) {
      console.error('Ошибка загрузки настроек модерации:', err);
      setError('Не удалось загрузить настройки модерации');
    }
  };

  // Обновление модели
  const updateModel = async (id: string, updates: Partial<AIModel>) => {
    try {
      const { error } = await supabase
        .from('ai_models_config')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await loadModels();
      
      // Добавляем лог
      await addLog('info', `Модель ${updates.model_name || 'неизвестна'} обновлена`);
    } catch (err) {
      console.error('Ошибка обновления модели:', err);
      throw new Error('Не удалось обновить модель');
    }
  };

  // Обновление веса риска
  const updateWeight = async (id: string, value: number) => {
    try {
      const { error } = await supabase
        .from('ai_risk_weights')
        .update({ weight_value: value, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      await loadWeights();
      
      // Добавляем лог
      await addLog('info', `Вес риска обновлен: ${value}`);
    } catch (err) {
      console.error('Ошибка обновления веса:', err);
      throw new Error('Не удалось обновить вес риска');
    }
  };

  // Обновление настроек модерации
  const updateModerationConfig = async (updates: Partial<ModerationConfig>) => {
    try {
      const { error } = await supabase
        .from('ai_moderation_config')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', moderationConfig?.id);

      if (error) throw error;
      await loadModerationConfig();
      
      // Добавляем лог
      await addLog('info', 'Настройки модерации обновлены');
    } catch (err) {
      console.error('Ошибка обновления настроек модерации:', err);
      throw new Error('Не удалось обновить настройки модерации');
    }
  };

  // Добавление новой модели
  const addModel = async (modelData: Omit<AIModel, 'id'>) => {
    try {
      const { error } = await supabase
        .from('ai_models_config')
        .insert([modelData]);

      if (error) throw error;
      await loadModels();
      
      // Добавляем лог
      await addLog('success', `Новая модель добавлена: ${modelData.model_name}`);
    } catch (err) {
      console.error('Ошибка добавления модели:', err);
      throw new Error('Не удалось добавить модель');
    }
  };

  // Удаление модели
  const deleteModel = async (id: string, modelName: string) => {
    try {
      const { error } = await supabase
        .from('ai_models_config')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadModels();
      
      // Добавляем лог
      await addLog('warning', `Модель удалена: ${modelName}`);
    } catch (err) {
      console.error('Ошибка удаления модели:', err);
      throw new Error('Не удалось удалить модель');
    }
  };

  // Добавление лога
  const addLog = async (level: string, message: string, modelName?: string, processingTime?: number) => {
    try {
      await supabase.rpc('add_ai_log', {
        p_level: level,
        p_message: message,
        p_model_name: modelName,
        p_processing_time: processingTime
      });
    } catch (err) {
      console.error('Ошибка добавления лога:', err);
    }
  };

  // Обновление статистики
  const updateStats = async (queries: number = 1, success: boolean = true, responseTime?: number) => {
    try {
      await supabase.rpc('update_ai_stats', {
        p_queries: queries,
        p_success: success,
        p_response_time: responseTime
      });
      await loadStats();
    } catch (err) {
      console.error('Ошибка обновления статистики:', err);
    }
  };

  // Экспорт данных
  const exportData = async (type: 'stats' | 'logs' | 'config' | 'weights') => {
    try {
      let data;
      let filename;

      switch (type) {
        case 'stats':
          data = stats;
          filename = `ai_stats_${new Date().toISOString().split('T')[0]}.json`;
          break;
        case 'logs':
          data = logs;
          filename = `ai_logs_${new Date().toISOString().split('T')[0]}.json`;
          break;
        case 'config':
          data = { models, moderationConfig };
          filename = `ai_config_${new Date().toISOString().split('T')[0]}.json`;
          break;
        case 'weights':
          data = weights;
          filename = `ai_weights_${new Date().toISOString().split('T')[0]}.json`;
          break;
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      await addLog('info', `Экспорт данных: ${type}`);
    } catch (err) {
      console.error('Ошибка экспорта:', err);
      throw new Error('Не удалось экспортировать данные');
    }
  };

  // Очистка кэша
  const clearCache = async (type: 'models' | 'results' | 'all') => {
    try {
      // В реальном приложении здесь бы была логика очистки кэша
      // Пока просто логируем действие
      await addLog('info', `Очистка кэша: ${type}`);
      
      // Имитируем очистку
      if (type === 'all') {
        // Сброс локального состояния
        setStats(null);
        setModels([]);
        setWeights([]);
        setLogs([]);
        setModerationConfig(null);
        
        // Перезагрузка данных
        await loadAll();
      }
    } catch (err) {
      console.error('Ошибка очистки кэша:', err);
      throw new Error('Не удалось очистить кэш');
    }
  };

  // Сброс настроек
  const resetSettings = async () => {
    try {
      // Восстановление настроек по умолчанию
      const defaultConfig = {
        auto_moderation_enabled: true,
        spam_filter_enabled: true,
        toxicity_filter_enabled: true,
        threat_detection_enabled: false,
        severity_level: 'medium',
        violation_action: 'hide',
        toxicity_threshold: 70,
        spam_threshold: 80,
        abuse_threshold: 60,
      };

      await updateModerationConfig(defaultConfig);
      await addLog('warning', 'Настройки сброшены до значений по умолчанию');
    } catch (err) {
      console.error('Ошибка сброса настроек:', err);
      throw new Error('Не удалось сбросить настройки');
    }
  };

  // Загрузка всех данных
  const loadAll = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        loadStats(),
        loadModels(),
        loadWeights(),
        loadLogs(),
        loadModerationConfig()
      ]);
    } catch (err) {
      console.error('Ошибка загрузки данных:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Обновление данных
  const refreshData = async () => {
    await loadAll();
    await addLog('info', 'Данные обновлены');
  };

  useEffect(() => {
    loadAll();
    
    // Настройка автообновления каждые 30 секунд
    const interval = setInterval(() => {
      loadStats();
      loadLogs();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return {
    // Данные
    stats,
    models,
    weights,
    logs,
    moderationConfig,
    isLoading,
    error,
    
    // Методы
    updateModel,
    updateWeight,
    updateModerationConfig,
    addModel,
    deleteModel,
    addLog,
    updateStats,
    exportData,
    clearCache,
    resetSettings,
    refreshData,
    loadAll
  };
}; 