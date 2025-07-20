interface CommunityTranslations {
  title: string;
  social: string;
  socialFeedTitle: string;
  socialFeedDescription: string;
  socialFeedSubtitle: string;
  createFirstPost: string;
  filterByCategory: string;
  categoryAll: string;
  categorySafety: string;
  categoryObservation: string;
  categoryQuestion: string;
  categoryDiscussion: string;
  chat: {
    placeholder: string;
    send: string;
    loading: string;
    error: string;
    empty: string;
  };
  thread: {
    create: string;
    reply: string;
    delete: string;
    edit: string;
    report: string;
    anonymous: string;
  };
  moderation: {
    report: string;
    block: string;
    unblock: string;
    delete: string;
    warn: string;
  };
  notifications: {
    newMessage: string;
    newThread: string;
    mention: string;
    reply: string;
  };
}

export const community: CommunityTranslations = {
  title: "Сообщество",
  social: "Лента",
  socialFeedTitle: "Социальная лента",
  socialFeedDescription: "Социальный фид в стиле Twitter для RADAR Community",
  socialFeedSubtitle: "Здесь будут отображаться посты пользователей с категориями, лайками и комментариями",
  createFirstPost: "Создать первый пост",
  filterByCategory: "Фильтр по категории",
  categoryAll: "Все",
  categorySafety: "Безопасность",
  categoryObservation: "Наблюдение",
  categoryQuestion: "Вопрос",
  categoryDiscussion: "Обсуждение",
  chat: {
    placeholder: "Написать сообщение...",
    send: "Отправить",
    loading: "Загрузка сообщений...",
    error: "Ошибка загрузки сообщений",
    empty: "Нет сообщений",
  },
  thread: {
    create: "Создать тему",
    reply: "Ответить",
    delete: "Удалить",
    edit: "Редактировать",
    report: "Пожаловаться",
    anonymous: "Анонимно",
  },
  moderation: {
    report: "Жалоба отправлена",
    block: "Заблокировать пользователя",
    unblock: "Разблокировать пользователя",
    delete: "Удалить сообщение",
    warn: "Предупредить пользователя",
  },
  notifications: {
    newMessage: "Новое сообщение",
    newThread: "Новая тема",
    mention: "Вас упомянули",
    reply: "Ответ на ваше сообщение",
  }
}; 