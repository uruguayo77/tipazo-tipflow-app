import { TranslationModule } from '../../types';

export const notificationsRu: TranslationModule = {
  // Onboarding permissions
  allowLocationAccess: 'Разрешить доступ к геолокации',
  locationPermissionDesc: 'Мы используем геолокацию для отправки уведомлений об инцидентах поблизости. Данные удаляются через 30 дней.',
  allowNotifications: 'Разрешить уведомления',
  notificationPermissionDesc: 'Для получения уведомлений об инцидентах в реальном времени',
  
  // General notification settings
  notifications: 'Уведомления',
  pushNotifications: 'Push-уведомления',
  enable: 'Включить',
  disable: 'Отключить',
  settings: 'Настройки',
  
  // Reply functionality
  replyingTo: 'Ответ на',
  swipeToReply: 'Свайп вправо для ответа',
  
  // General notifications
  'general.newAlert': 'Новое предупреждение',
  'general.updateAvailable': 'Доступно обновление',
  'general.systemMessage': 'Системное сообщение',
  
  // Incident notifications
  'incidents.new': 'Новый инцидент поблизости',
  'incidents.update': 'Обновление инцидента',
  'incidents.resolved': 'Инцидент разрешен',
  'incidents.nearby': 'Инцидент в вашем районе',
  
  // Community notifications
  'community.newMessage': 'Новое сообщение в сообществе',
  'community.mention': 'Вас упомянули',
  'community.reply': 'Ответ на ваше сообщение',
  'community.threadUpdate': 'Обновление треда',
  
  // Settings notifications
  'settings.enabled': 'Уведомления включены',
  'settings.disabled': 'Уведомления отключены',
  'settings.permission': 'Разрешить уведомления',

  // HeroUI Alert notification types
  'zone_entry.title': '🚨 Оповещение об Опасной Зоне',
  'zone_entry.message': 'Вы вошли в зону повышенного риска. Будьте внимательны и следуйте рекомендациям безопасности.',
  'zone_entry.action': 'Советы Безопасности',

  'time_risk.title': '⚠️ Временное Предупреждение',
  'time_risk.message': 'Текущее время повышает риски безопасности в данной области. Рекомендуется дополнительная осторожность.',
  'time_risk.action': 'Показать Альтернативы',

  'incident_nearby.title': '🔔 Инцидент Рядом',
  'incident_nearby.message': 'В вашей близости зарегистрирован инцидент безопасности.',
  'incident_nearby.action': 'Подробнее',

  'weather_risk.title': '🌧️ Погодный Риск',
  'weather_risk.message': 'Текущие погодные условия могут повлиять на безопасность в этой области.',
  'weather_risk.action': 'Прогноз Погоды',

  'crowd_density.title': '👥 Скопление Людей',
  'crowd_density.message': 'Обнаружена высокая плотность толпы. Рассмотрите альтернативные маршруты.',
  'crowd_density.action': 'Найти Маршрут',

  'ai_prediction.title': '🧠 ИИ Прогноз Безопасности',
  'ai_prediction.message': 'Наша система ИИ предсказывает повышение риска на основе текущих паттернов.',
  'ai_prediction.action': 'Узнать Больше',

  'traffic_alert.title': '🚗 Дорожная Информация',
  'traffic_alert.message': 'Обновлена информация о дорожных условиях для вашего маршрута.',
  'traffic_alert.action': 'Посмотреть Маршрут',

  'success.title': '✅ Успешно',
  'success.message': 'Действие выполнено успешно.',
  'success.action': 'Продолжить',

  'error.title': '❌ Ошибка',
  'error.message': 'Произошла ошибка. Пожалуйста, попробуйте снова.',
  'error.action': 'Повторить',

  'info.title': 'ℹ️ Информация',
  'info.message': 'Доступна новая информация.',
  'info.action': 'Посмотреть',

  'warning.title': '⚠️ Предупреждение',
  'warning.message': 'Пожалуйста, обратите внимание на это важное уведомление.',
  'warning.action': 'Понятно',

  'default.title': '🔔 Уведомление',
  'default.message': 'У вас есть новое уведомление.',
  'default.action': 'Посмотреть',
  
  // Danger Zone notifications
  'dangerZone.entryTitle.level5': '🚨 ВНУТРИ: Зона Крайне Высокого Риска',
  'dangerZone.entryTitle.level4': '🚨 ВНУТРИ: Зона Высокого Риска',
  'dangerZone.entryTitle.level3': '🚨 ВНУТРИ: Зона Повышенного Риска',
  'dangerZone.entryTitle.level2': '🚨 ВНУТРИ: Зона Умеренного Риска',
  'dangerZone.entryTitle.level1': '🚨 ВНУТРИ: Зона Внимания',
  
  'dangerZone.entryMessage': 'Вы находитесь в зоне повышенного риска "{zoneName}"',
  
  'dangerZone.proximityTitle.level5': '⚠️ ПРИБЛИЖЕНИЕ: Зона Крайне Высокого Риска',
  'dangerZone.proximityTitle.level4': '⚠️ ПРИБЛИЖЕНИЕ: Зона Высокого Риска',
  'dangerZone.proximityTitle.level3': '⚠️ ПРИБЛИЖЕНИЕ: Зона Повышенного Риска',
  'dangerZone.proximityTitle.level2': '⚠️ ПРИБЛИЖЕНИЕ: Зона Умеренного Риска',
  'dangerZone.proximityTitle.level1': '⚠️ ПРИБЛИЖЕНИЕ: Зона Внимания',
  
  'dangerZone.proximityMessage': 'Вы приближаетесь к зоне повышенного риска "{zoneName}" ({distance}м)',
  
  'dangerZone.predictiveTitle': '🔮 ПРЕДУПРЕЖДЕНИЕ: Движение к опасной зоне',
  'dangerZone.predictiveMessage': 'Основываясь на вашем текущем направлении, вы приближаетесь к области "{zoneName}" (риск: {riskLevel}/5). Рассмотрите изменение маршрута.',
  
  'dangerZone.nearBy': 'Рядом с {zoneName}',
  'dangerZone.directionTo': 'Направление к {zoneName}',
  
  // Suggested actions - flattened for TranslationModule compatibility
  'dangerZone.actions.basic.0': 'Будьте внимательны',
  'dangerZone.actions.basic.1': 'Не демонстрируйте ценные вещи',
  'dangerZone.actions.basic.2': 'Избегайте использования телефона на улице',
  
  'dangerZone.actions.highRisk.inside.0': 'НЕМЕДЛЕННО покиньте эту область',
  'dangerZone.actions.highRisk.inside.1': 'Переместитесь в людные места',
  'dangerZone.actions.highRisk.inside.2': 'Вызовите такси, если возможно',
  'dangerZone.actions.highRisk.inside.3': 'Уведомите семью о вашем местоположении',
  
  'dangerZone.actions.highRisk.approaching.0': 'Избегайте входа в эту область',
  'dangerZone.actions.highRisk.approaching.1': 'Выберите альтернативный маршрут',
  'dangerZone.actions.highRisk.approaching.2': 'Если необходимо пройти - делайте это быстро',
  
  'dangerZone.actions.moderate.0': 'Будьте особенно осторожны',
  'dangerZone.actions.moderate.1': 'Предпочитайте людные улицы',
  'dangerZone.actions.moderate.2': 'Не задерживайтесь в этой области',
  
  'dangerZone.actions.predictive.0': 'Измените маршрут',
  'dangerZone.actions.predictive.1': 'Выберите альтернативный путь',
  'dangerZone.actions.predictive.2': 'Рассмотрите использование общественного транспорта',
  'dangerZone.actions.predictive.3': 'Уведомите семью о вашем маршруте',
  
  'dangerZone.actions.timeSpecific.night.0': 'Избегайте ходить в одиночку ночью',
  'dangerZone.actions.timeSpecific.night.1': 'Используйте хорошо освещенные улицы',
  'dangerZone.actions.timeSpecific.night.2': 'Старайтесь находиться в группах',
  
  'dangerZone.actions.timeSpecific.evening.0': 'Будьте особенно бдительны',
  'dangerZone.actions.timeSpecific.evening.1': 'Избегайте изолированных областей',
  'dangerZone.actions.timeSpecific.evening.2': 'Держите экстренные контакты под рукой'
}; 