import { ErrorTranslations } from "../../types";

export const errors: ErrorTranslations = {
  general: {
    unknown: "Ha ocurrido un error desconocido",
    network: "Error de red",
    timeout: "Tiempo de espera agotado",
    server: "Error del servidor",
    validation: "Error de validación de datos",
  },
  auth: {
    notAuthenticated: "Autenticación requerida",
    sessionExpired: "Sesión expirada",
    invalidToken: "Token inválido",
    accessDenied: "Acceso denegado",
  },
  data: {
    notFound: "Datos no encontrados",
    invalidFormat: "Formato de datos inválido",
    saveFailed: "Error al guardar",
    deleteFailed: "Error al eliminar",
    updateFailed: "Error al actualizar",
  },
  location: {
    unavailable: "Geolocalización no disponible",
    permissionDenied: "Permiso de geolocalización denegado",
    timeout: "Tiempo de espera de geolocalización agotado",
  },
  app: {
    initialization: "Error de inicialización de la aplicación",
    configuration: "Error de configuración",
    version: "Versión incompatible",
  }
}; 