import { ErrorTranslations } from "../../types";

export const errors: ErrorTranslations = {
  general: {
    unknown: "Произошла неизвестная ошибка",
    network: "Ошибка сети",
    timeout: "Превышено время ожидания",
    server: "Ошибка сервера",
    validation: "Ошибка валидации данных",
  },
  auth: {
    notAuthenticated: "Необходима авторизация",
    sessionExpired: "Сессия истекла",
    invalidToken: "Недействительный токен",
    accessDenied: "Доступ запрещен",
  },
  data: {
    notFound: "Данные не найдены",
    invalidFormat: "Неверный формат данных",
    saveFailed: "Ошибка сохранения",
    deleteFailed: "Ошибка удаления",
    updateFailed: "Ошибка обновления",
  },
  location: {
    unavailable: "Геолокация недоступна",
    permissionDenied: "Доступ к геолокации запрещен",
    timeout: "Превышено время определения местоположения",
  },
  app: {
    initialization: "Ошибка инициализации приложения",
    configuration: "Ошибка конфигурации",
    version: "Несовместимая версия",
  }
}; 