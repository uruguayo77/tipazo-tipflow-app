import { IncidentTranslations } from "../../types";

export const incidents: IncidentTranslations = {
  title: "Incidentes",
  create: {
    title: "Reportar incidente",
    location: "Ubicación",
    description: "Descripción",
    type: "Tipo",
    severity: "Severidad",
    submit: "Enviar reporte",
  },
  types: {
    accident: "Accidente",
    crime: "Crimen",
    fire: "Incendio",
    medical: "Emergencia médica",
    other: "Otro",
  },
  severity: {
    low: "Baja",
    medium: "Media",
    high: "Alta",
    critical: "Crítica",
  },
  status: {
    active: "Activo",
    resolved: "Resuelto",
    pending: "Pendiente",
    investigating: "Investigando",
  },
  actions: {
    report: "Reportar",
    update: "Actualizar",
    resolve: "Resolver",
    delete: "Eliminar",
    share: "Compartir",
  },
  filters: {
    all: "Todos",
    nearby: "Cercanos",
    recent: "Recientes",
    resolved: "Resueltos",
  },
  notifications: {
    new: "Nuevo incidente reportado",
    update: "Incidente actualizado",
    resolved: "Incidente resuelto",
  },
  validation: {
    locationRequired: "Ubicación requerida",
    descriptionRequired: "Descripción requerida",
    typeRequired: "Tipo requerido",
  }
}; 