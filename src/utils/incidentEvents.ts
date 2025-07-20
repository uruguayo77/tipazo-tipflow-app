// Простой event emitter для мгновенного обновления реакций инцидентов
type EventPayloads = {
  'incidentReactionUpdate': {
    incidentId: string;
    reactionType: 'confirm' | 'reject' | null;
    countChange: {
      confirm?: number;
      reject?: number;
    };
  };
  'incidentArchived': {
    incidentId: string;
  };
};

type EventName = keyof EventPayloads;

// Используем any для гибкости, но типизируем на уровне emit/subscribe
type EventCallback = (payload: any) => void;

class IncidentEventEmitter {
  private listeners: { [key in EventName]?: EventCallback[] } = {};

  subscribe<E extends EventName>(event: E, callback: (payload: EventPayloads[E]) => void) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(callback);

    // Возвращаем функцию для отписки
    return () => {
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event]!.filter(cb => cb !== callback);
      }
    };
  }

  emit<E extends EventName>(event: E, payload: EventPayloads[E]) {
    console.log(`📡 Emitting event '${event}':`, payload);
    if (this.listeners[event]) {
      this.listeners[event]!.forEach(callback => {
        try {
          callback(payload);
        } catch (error) {
          console.error(`Error in event callback for ${event}:`, error);
        }
      });
    }
  }
}

export const incidentEventEmitter = new IncidentEventEmitter(); 