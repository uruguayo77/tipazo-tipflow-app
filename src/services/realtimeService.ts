import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Singleton-обёртка над Supabase Realtime.
 * Полностью предотвращает дублирование подписок.
 */
class RealtimeService {
  private channels: Record<string, RealtimeChannel> = {};
  private subscriptionQueue: Record<string, Promise<RealtimeChannel>> = {};
  private channelCounter = 0;

  /** Получить (или создать) канал. subscribe вызывается ровно один раз */
  getChannel(name: string): RealtimeChannel {
    console.log(`[Realtime] 🚫 ALL REALTIME DISABLED - Channel '${name}' blocked`);
    
    // ВРЕМЕННО ОТКЛЮЧАЕМ ВСЕ РЕАЛТАЙМ ПОДПИСКИ
    return this.createDummyChannel();
  }

  private normalizeChannelName(name: string): string {
    // Убираем пользовательские ID и другие динамические части
    if (name.includes('incidents_notifications_')) {
      return 'incidents_notifications_global';
    }
    if (name.includes('user_stats_changes_')) {
      return 'user_stats_changes_global';
    }
    if (name.includes('notifications-changes-')) {
      return 'notifications-changes-global';
    }
    if (name.includes('community-messages-')) {
      return 'community-messages-global';
    }
    
    // Для остальных каналов возвращаем как есть
    return name;
  }

  private async createChannelInternal(name: string): Promise<RealtimeChannel> {
    return new Promise((resolve, reject) => {
      try {
        // Генерируем уникальное имя канала
        const uniqueName = `${name}_${++this.channelCounter}_${Date.now()}`;
        
        console.log(`[Realtime] 🔄 Creating channel '${name}' with unique name '${uniqueName}'`);

        // Создаем канал БЕЗ подписки
        const channel = supabase.channel(uniqueName);

        // Подписываемся
        const subscribedChannel = channel.subscribe();

        // Сохраняем в кеш
        this.channels[name] = subscribedChannel;

        console.log(`[Realtime] ✅ Channel '${name}' created successfully`);
        
        // Небольшая задержка для предотвращения race conditions
        setTimeout(() => {
          resolve(subscribedChannel);
        }, 10);
        
      } catch (error) {
        console.error(`[Realtime] ❌ Error creating channel '${name}':`, error);
        delete this.channels[name];
        reject(error);
      }
    });
  }

  /** Синхронная версия для обратной совместимости */
  getChannelSync(name: string): RealtimeChannel {
    // Если канал уже существует, возвращаем его
    if (this.channels[name]) {
    return this.channels[name];
    }

    // Если канал создается, возвращаем пустой канал
    if (this.subscriptionQueue[name]) {
      return this.createDummyChannel();
    }

    // Создаем канал синхронно
    return this.createChannelSync(name);
  }

  private createChannelSync(name: string): RealtimeChannel {
    try {
      const uniqueName = `${name}_${++this.channelCounter}_${Date.now()}`;
      
      const channel = supabase.channel(uniqueName);
      const subscribedChannel = channel.subscribe();
      
      this.channels[name] = subscribedChannel;
      console.log(`[Realtime] ✅ Channel '${name}' created`);
      
      return subscribedChannel;
    } catch (error) {
      console.error(`[Realtime] ❌ Error creating channel '${name}':`, error);
      delete this.channels[name];
      return this.createDummyChannel();
    }
  }

  private createDummyChannel(): RealtimeChannel {
    return {
      on: () => ({ subscribe: () => ({}) }),
      subscribe: () => ({}),
      unsubscribe: () => {},
      send: () => {},
      presence: { track: () => {}, untrack: () => {}, subscribe: () => {}, state: {} }
    } as any;
  }

  /** Полностью закрыть канал, если он больше не нужен */
  dropChannel(name: string) {
    const ch = this.channels[name];
    if (ch) {
      try {
      ch.unsubscribe();
      delete this.channels[name];
        delete this.subscriptionQueue[name];
      } catch (error) {
        console.error(`[Realtime] ❌ Error dropping channel '${name}':`, error);
        // Все равно удаляем из кеша
        delete this.channels[name];
        delete this.subscriptionQueue[name];
      }
    }
  }

  /** Получить информацию о текущих каналах для отладки */
  getDebugInfo() {
    console.log('[Realtime] 📊 Current channels:', Object.keys(this.channels));
    console.log('[Realtime] 🔄 Subscription queue:', Object.keys(this.subscriptionQueue));
    return {
      channels: Object.keys(this.channels),
      subscriptionQueue: Object.keys(this.subscriptionQueue),
      channelCount: Object.keys(this.channels).length,
      queueCount: Object.keys(this.subscriptionQueue).length,
      channelCounter: this.channelCounter
    };
  }

  /** Принудительно очистить все каналы */
  forceReset() {
    console.log('[Realtime] 🔄 Force reset all channels and queue');
    Object.keys(this.channels).forEach(name => {
      try {
        this.channels[name].unsubscribe();
      } catch (error) {
        console.error(`[Realtime] ❌ Error during force reset for '${name}':`, error);
    }
    });
    this.channels = {};
    this.subscriptionQueue = {};
    this.channelCounter = 0;
    console.log('[Realtime] ✅ All channels and queue reset');
  }
}

export const realtimeService = new RealtimeService(); 

// Добавляем глобальный доступ для отладки
if (typeof window !== 'undefined') {
  (window as any).realtimeService = realtimeService;
  (window as any).realtimeDebug = () => realtimeService.getDebugInfo();
  (window as any).realtimeReset = () => realtimeService.forceReset();
} 