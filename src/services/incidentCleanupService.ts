import { supabase } from '@/integrations/supabase/client';
import { INCIDENT_DURATION_LIMITS } from '@/utils/locationUtils';

export class IncidentCleanupService {
  private static instance: IncidentCleanupService;
  private cleanupInterval: NodeJS.Timeout | null = null;

  static getInstance(): IncidentCleanupService {
    if (!IncidentCleanupService.instance) {
      IncidentCleanupService.instance = new IncidentCleanupService();
    }
    return IncidentCleanupService.instance;
  }

  /**
   * Запускает автоматическую очистку истекших инцидентов
   * @param intervalMinutes - Интервал проверки в минутах (по умолчанию 30 минут)
   */
  startCleanup(intervalMinutes: number = 30): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    // Запускаем сразу при старте
    this.cleanupExpiredIncidents();

    // Устанавливаем интервал
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredIncidents();
    }, intervalMinutes * 60 * 1000);

    console.log(`🧹 Incident cleanup service started with ${intervalMinutes} minute intervals`);
  }

  /**
   * Останавливает автоматическую очистку
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      console.log('🛑 Incident cleanup service stopped');
    }
  }

  /**
   * Очищает истекшие инциденты из базы данных (с улучшенным мониторингом)
   */
  async cleanupExpiredIncidents(): Promise<number> {
    const startTime = Date.now();
    try {
      console.log(`🧹 [${new Date().toISOString()}] Starting cleanup of expired incidents...`);

      const now = new Date();
      const expiredIncidents = [];
      const processingStats: Record<string, number> = {};

      // Проверяем каждый тип инцидента отдельно
      for (const [incidentType, durationHours] of Object.entries(INCIDENT_DURATION_LIMITS)) {
        const expirationTime = new Date(now.getTime() - (durationHours * 60 * 60 * 1000));

        // Получаем истекшие инциденты этого типа
        // Исправляем проблему с enum - заменяем "suspicious" на "suspicious_activity"
        const dbIncidentType = incidentType === 'suspicious' ? 'suspicious_activity' : incidentType;
        
        const { data: incidents, error } = await supabase
          .from('incidents')
          .select('id, incident_type, created_at')
          .eq('incident_type', dbIncidentType)
          .lt('created_at', expirationTime.toISOString());

        if (error) {
          console.error(`❌ Error fetching expired ${incidentType} incidents:`, error);
          continue;
        }

        if (incidents && incidents.length > 0) {
          expiredIncidents.push(...incidents);
          processingStats[incidentType] = incidents.length;
          console.log(`📋 Found ${incidents.length} expired ${incidentType} incidents`);
        }
      }

      if (expiredIncidents.length === 0) {
        const processingTime = Date.now() - startTime;
        console.log(`✅ [${processingTime}ms] No expired incidents found`);
        return 0;
      }

      console.log(`🗑️ Found ${expiredIncidents.length} total expired incidents to remove`);
      console.log('📊 Processing stats by type:', processingStats);

      // Архивируем истекшие инциденты вместо прямого удаления
      let successfullyArchived = 0;
      
      for (const incident of expiredIncidents) {
        try {
          const { error } = await supabase.rpc('archive_and_delete_incident', {
            incident_id: incident.id,
          });

          if (error) {
            console.error(`❌ Error archiving incident ${incident.id}:`, error);
          } else {
            successfullyArchived++;
          }
        } catch (error) {
          console.error(`❌ Error archiving incident ${incident.id}:`, error);
        }
      }

      const processingTime = Date.now() - startTime;
      console.log(`✅ [${processingTime}ms] Successfully archived ${successfullyArchived}/${expiredIncidents.length} expired incidents`);
      
      // Логируем статистику по типам
      const typeStats = expiredIncidents.reduce((acc, incident) => {
        acc[incident.incident_type] = (acc[incident.incident_type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      console.log('📊 Final cleanup statistics:', typeStats);
      console.log(`⚡ Cleanup completed in ${processingTime}ms`);

      return successfullyArchived;
    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error(`❌ [${processingTime}ms] Error in cleanup process:`, error);
      return 0;
    }
  }

  /**
   * Получает статистику по инцидентам и их времени жизни
   */
  async getIncidentStats(): Promise<{
    total: number;
    byType: Record<string, { count: number; avgAge: number; expiringSoon: number }>;
  }> {
    try {
      const { data: incidents, error } = await supabase
        .from('incidents')
        .select('incident_type, created_at');

      if (error) {
        console.error('❌ Error fetching incident stats:', error);
        return { total: 0, byType: {} };
      }

      if (!incidents) {
        return { total: 0, byType: {} };
      }

      const now = new Date();
      const stats: Record<string, { count: number; avgAge: number; expiringSoon: number }> = {};

      for (const incident of incidents) {
        const type = incident.incident_type;
        const createdAt = new Date(incident.created_at);
        const ageHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        const durationLimit = INCIDENT_DURATION_LIMITS[type as keyof typeof INCIDENT_DURATION_LIMITS] || 24;
        const remainingHours = durationLimit - ageHours;

        if (!stats[type]) {
          stats[type] = { count: 0, avgAge: 0, expiringSoon: 0 };
        }

        stats[type].count++;
        stats[type].avgAge += ageHours;
        
        // Считаем "скоро истекающие" как инциденты с остатком менее 25% от времени жизни
        if (remainingHours > 0 && remainingHours < durationLimit * 0.25) {
          stats[type].expiringSoon++;
        }
      }

      // Вычисляем средний возраст
      for (const type in stats) {
        stats[type].avgAge = stats[type].avgAge / stats[type].count;
      }

      return {
        total: incidents.length,
        byType: stats
      };
    } catch (error) {
      console.error('❌ Error calculating incident stats:', error);
      return { total: 0, byType: {} };
    }
  }

  /**
   * Принудительная очистка всех истекших инцидентов (для тестирования)
   */
  async forceCleanup(): Promise<number> {
    console.log('🚀 Force cleanup triggered');
    return await this.cleanupExpiredIncidents();
  }
} 