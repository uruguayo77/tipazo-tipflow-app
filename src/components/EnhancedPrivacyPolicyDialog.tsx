import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Lock,
  Shield,
  Eye,
  Database,
  Share2,
  Trash2,
  MapPin,
  Bell,
  UserCheck,
  Server,
  Clock
} from 'lucide-react';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';

interface EnhancedPrivacyPolicyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EnhancedPrivacyPolicyDialog: React.FC<EnhancedPrivacyPolicyDialogProps> = ({ open, onOpenChange }) => {
  const { language } = useTypedLanguage();

  // Переводы для компонента (временно встроенные, до подключения к i18n)
  const translations = {
    en: {
      title: 'Privacy Policy',
      lastUpdated: 'Last Updated: January 25, 2025',
      introduction: 'At RADAR App, we take your privacy seriously. This Privacy Policy explains how we collect, use, and protect your personal information.',
      sections: {
        dataCollection: {
          title: 'Data Collection',
          items: [
            'Account information (email, name, username)',
            'Location data when using the app',
            'Device information and technical specifications',
            'Usage statistics and app interactions',
            'Community reports and user-generated content',
            'Push notification preferences'
          ]
        },
        dataUsage: {
          title: 'How We Use Your Data',
          items: [
            'Provide safety alerts and real-time notifications',
            'Display relevant safety information on the map',
            'Improve our services and user experience',
            'Maintain community features and moderation',
            'Ensure platform security and prevent abuse',
            'Analyze usage patterns for app optimization'
          ]
        },
        locationServices: {
          title: 'Location Services',
          items: [
            'Location data is used only when the app is active',
            'Background location for danger zone monitoring (if enabled)',
            'You can disable location services at any time',
            'Location history is not stored permanently',
            'Anonymous reporting hides your location from other users'
          ]
        },
        dataSharing: {
          title: 'Data Sharing',
          items: [
            'We never sell your personal data to third parties',
            'Data is shared only for essential app functionality',
            'Anonymous reports protect your identity',
            'Third-party services (Supabase, Firebase) are carefully vetted',
            'Government requests only with valid legal process'
          ]
        },
        userRights: {
          title: 'Your Rights',
          items: [
            'Access and download your personal data',
            'Request correction of inaccurate information',
            'Delete your account and associated data',
            'Control privacy and notification settings',
            'Opt-out of non-essential features',
            'Data portability upon request'
          ]
        },
        dataSecurity: {
          title: 'Data Security',
          items: [
            'Industry-standard encryption for data transmission',
            'Secure cloud storage with access controls',
            'Regular security audits and updates',
            'Two-factor authentication available',
            'Incident response procedures in place'
          ]
        },
        dataRetention: {
          title: 'Data Retention',
          content: 'We retain your data only as long as necessary for service provision. Account deletion removes personal data within 30 days, though some anonymized data may be retained for analytics.'
        },
        policyUpdates: {
          title: 'Policy Updates',
          content: 'We may update this Privacy Policy periodically. Significant changes will be announced in the app with a 30-day notice period.'
        }
      }
    },
    es: {
      title: 'Política de Privacidad',
      lastUpdated: 'Última actualización: 25 de enero de 2025',
      introduction: 'En la aplicación RADAR, tomamos tu privacidad en serio. Esta Política de Privacidad explica cómo recopilamos, usamos y protegemos tu información personal.',
      sections: {
        dataCollection: {
          title: 'Recopilación de Datos',
          items: [
            'Información de cuenta (email, nombre, nombre de usuario)',
            'Datos de ubicación al usar la aplicación',
            'Información del dispositivo y especificaciones técnicas',
            'Estadísticas de uso e interacciones en la aplicación',
            'Reportes comunitarios y contenido generado por usuarios',
            'Preferencias de notificaciones push'
          ]
        },
        dataUsage: {
          title: 'Cómo Usamos Tus Datos',
          items: [
            'Proporcionar alertas de seguridad y notificaciones en tiempo real',
            'Mostrar información de seguridad relevante en el mapa',
            'Mejorar nuestros servicios y experiencia del usuario',
            'Mantener funciones comunitarias y moderación',
            'Asegurar la seguridad de la plataforma y prevenir abusos',
            'Analizar patrones de uso para optimización de la aplicación'
          ]
        },
        locationServices: {
          title: 'Servicios de Localización',
          items: [
            'Los datos de ubicación se usan solo cuando la aplicación está activa',
            'Ubicación en segundo plano para monitoreo de zonas peligrosas (si está habilitado)',
            'Puedes desactivar los servicios de ubicación en cualquier momento',
            'El historial de ubicación no se almacena permanentemente',
            'Los reportes anónimos ocultan tu ubicación de otros usuarios'
          ]
        },
        dataSharing: {
          title: 'Compartir Datos',
          items: [
            'Nunca vendemos tus datos personales a terceros',
            'Los datos se comparten solo para funcionalidad esencial de la aplicación',
            'Los reportes anónimos protegen tu identidad',
            'Servicios de terceros (Supabase, Firebase) son cuidadosamente evaluados',
            'Solicitudes gubernamentales solo con proceso legal válido'
          ]
        },
        userRights: {
          title: 'Tus Derechos',
          items: [
            'Acceder y descargar tus datos personales',
            'Solicitar corrección de información inexacta',
            'Eliminar tu cuenta y datos asociados',
            'Controlar configuraciones de privacidad y notificaciones',
            'Excluirte de funciones no esenciales',
            'Portabilidad de datos bajo solicitud'
          ]
        },
        dataSecurity: {
          title: 'Seguridad de Datos',
          items: [
            'Cifrado estándar de la industria para transmisión de datos',
            'Almacenamiento en nube seguro con controles de acceso',
            'Auditorías de seguridad y actualizaciones regulares',
            'Autenticación de dos factores disponible',
            'Procedimientos de respuesta a incidentes implementados'
          ]
        },
        dataRetention: {
          title: 'Retención de Datos',
          content: 'Conservamos tus datos solo el tiempo necesario para proporcionar el servicio. La eliminación de cuenta elimina datos personales en 30 días, aunque algunos datos anonimizados pueden conservarse para análisis.'
        },
        policyUpdates: {
          title: 'Actualizaciones de Política',
          content: 'Podemos actualizar esta Política de Privacidad periódicamente. Los cambios significativos se anunciarán en la aplicación con un período de aviso de 30 días.'
        }
      }
    }
  };

  const currentLanguage = language === 'es' ? 'es' : 'en'; // Только английский и испанский
  const t = translations[currentLanguage];

  const sectionIcons = {
    dataCollection: Eye,
    dataUsage: Database,
    locationServices: MapPin,
    dataSharing: Share2,
    userRights: UserCheck,
    dataSecurity: Shield,
    dataRetention: Clock,
    policyUpdates: Bell
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-green-400" />
            {t.title}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Last Updated */}
            <div className="text-sm text-gray-400 italic border-b border-gray-700 pb-2">
              {t.lastUpdated}
            </div>

            {/* Introduction */}
            <div className="p-4 bg-blue-900/20 rounded-lg border border-blue-800/30">
              <p className="text-gray-300 text-sm leading-relaxed">
                {t.introduction}
              </p>
            </div>

            {/* Sections */}
            {Object.entries(t.sections).map(([key, section]) => {
              const IconComponent = sectionIcons[key as keyof typeof sectionIcons];
              return (
                <div key={key} className="space-y-3">
                  <h4 className="text-lg font-medium text-white flex items-center gap-2">
                    <IconComponent className="w-4 h-4 text-green-400" />
                    {section.title}
                  </h4>
                  
                  {/* Handle different section types */}
                  {'items' in section ? (
                    <ul className="space-y-2 pl-6">
                      {section.items.map((item: string, index: number) => (
                        <li key={index} className="text-gray-300 text-sm leading-relaxed flex items-start gap-2">
                          <span className="text-green-400 text-xs mt-2">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-300 text-sm leading-relaxed pl-6">
                      {section.content}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Footer */}
            <div className="mt-8 p-4 bg-green-900/20 rounded-lg border border-green-800/30">
              <div className="flex items-center gap-2 mb-2">
                <Server className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-white">
                  {currentLanguage === 'es' ? 'Contacto' : 'Contact'}
                </span>
              </div>
              <p className="text-xs text-gray-400">
                {currentLanguage === 'es' 
                  ? 'Si tienes preguntas sobre esta política de privacidad o deseas ejercer tus derechos, contáctanos a través del soporte en la aplicación.'
                  : 'If you have questions about this privacy policy or wish to exercise your rights, contact us through in-app support.'
                }
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedPrivacyPolicyDialog; 