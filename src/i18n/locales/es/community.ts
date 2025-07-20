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
  title: "Comunidad",
  social: "Social",
  socialFeedTitle: "Feed Social",
  socialFeedDescription: "Feed social estilo Twitter para RADAR Community",
  socialFeedSubtitle: "Aquí se mostrarán publicaciones de usuarios con categorías, likes y comentarios",
  createFirstPost: "Crear primera publicación",
  filterByCategory: "Filtrar por categoría",
  categoryAll: "Todos",
  categorySafety: "Seguridad",
  categoryObservation: "Observación",
  categoryQuestion: "Pregunta",
  categoryDiscussion: "Discusión",
  chat: {
    placeholder: "Escribe un mensaje...",
    send: "Enviar",
    loading: "Cargando mensajes...",
    error: "Error al cargar mensajes",
    empty: "No hay mensajes",
  },
  thread: {
    create: "Crear tema",
    reply: "Responder",
    delete: "Eliminar",
    edit: "Editar",
    report: "Reportar",
    anonymous: "Anónimo",
  },
  moderation: {
    report: "Reporte enviado",
    block: "Bloquear usuario",
    unblock: "Desbloquear usuario",
    delete: "Eliminar mensaje",
    warn: "Advertir usuario",
  },
  notifications: {
    newMessage: "Nuevo mensaje",
    newThread: "Nuevo tema",
    mention: "Te han mencionado",
    reply: "Respuesta a tu mensaje",
  }
}; 