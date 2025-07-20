import { TranslationModule } from '../../types';

export const incidentsRu: TranslationModule = {
  // Main screen
  neighborhood: 'Район',
  activity: 'Активность',
  quickActions: 'Быстрые действия',
  reportIncident: 'Сообщить об инциденте',
  viewReports: 'Просмотр отчетов',
  recentActivity: 'Недавняя активность',
  safetyScore: 'Индекс безопасности',
  
  // Incident types
  typeLabel: 'Тип',
  dateLabel: 'Дата',
  other: 'Другое',
  theft: 'Кража',
  assault: 'Нападение',
  vandalism: 'Вандализм',
  suspicious: 'Подозрительная активность',
  traffic_accident: 'ДТП',
  
  // Incident status
  incidentPendingDeletion: 'Этот инцидент будет удален через 30 минут из-за высокого процента отклонений',
  errorSavingReaction: 'Ошибка сохранения вашей реакции',
  incidentDeleted: 'Инцидент удален',
  incidentDeletedMessage: 'Инцидент был успешно удален.',
  
  // Comments
  addCommentPlaceholder: 'Добавьте ваш комментарий...',
  postAnonymously: 'Опубликовать анонимно',
  anonymous: 'Анонимно',
  errorAddingComment: 'Ошибка добавления комментария',
  
  // Historical markers
  historyMarkersEnabled: 'Исторические метки',
  historyMarkersEnabledDesc: 'Показывать метки исторических инцидентов на карте',
  
  // Demo incidents for onboarding
  demoIncidents: [
    '0.3 км от вас — Вооруженное ограбление на ул. Главная. Избегайте район.',
    '0.15 км от вас — ДТП на шоссе 101. Пробки.',
    '0.8 км от вас — Подозрительная активность у Центрального парка. Будьте бдительны.',
    '0.5 км от вас — Пожарная ситуация на ул. Дубовая. Экстренные службы реагируют.'
  ],
  
  // Severity levels
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
}; 