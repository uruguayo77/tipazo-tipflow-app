import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Shield,
  UserCheck,
  FileText,
  MapPin,
  AlertTriangle,
  RefreshCw,
  Database,
  Ban
} from 'lucide-react';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';

interface TermsOfServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TermsOfServiceDialog: React.FC<TermsOfServiceDialogProps> = ({ open, onOpenChange }) => {
  const { language } = useTypedLanguage();

  // Переводы для компонента (временно встроенные, до подключения к i18n)
  const translations = {
    en: {
      title: 'Terms of Service',
      lastUpdated: 'Last Updated: January 25, 2025',
      sections: {
        generalProvisions: {
          title: 'General Provisions',
          content: 'RADAR provides a service for displaying danger zones, incidents, and sharing information between users. By using the application, you agree to comply with these terms.'
        },
        registrationAndAccount: {
          title: 'Registration and Account',
          content: 'Registration is required to access main features. Users are obligated to provide accurate information and maintain account security.'
        },
        userContent: {
          title: 'User Content',
          content: 'You are responsible for published content (incidents, comments, videos). It is prohibited to post false, offensive, or illegal information.'
        },
        geolocation: {
          title: 'Geolocation',
          content: 'The application uses your geodata to display relevant information. You can disable geolocation in settings at any time.'
        },
        limitationOfLiability: {
          title: 'Limitation of Liability',
          content: 'RADAR does not guarantee absolute data accuracy and is not responsible for user actions or consequences of using the service.'
        },
        termsChanges: {
          title: 'Terms Changes',
          content: 'We may update these terms. By continuing to use the service, you agree to the changes. Significant changes will be announced in the app.'
        },
        dataUsage: {
          title: 'Data Usage',
          content: 'User-generated content may be used to improve safety analytics and community features, always in accordance with our Privacy Policy.'
        },
        prohibition: {
          title: 'Prohibited Activities',
          content: 'Users may not spam, harass others, share false emergencies, attempt to hack the system, or violate local laws.'
        }
      }
    },
    es: {
      title: 'Términos de Servicio',
      lastUpdated: 'Última actualización: 25 de enero de 2025',
      sections: {
        generalProvisions: {
          title: 'Disposiciones Generales',
          content: 'RADAR proporciona un servicio para mostrar zonas peligrosas, incidentes e intercambio de información entre usuarios. Al usar la aplicación, aceptas cumplir con estos términos.'
        },
        registrationAndAccount: {
          title: 'Registro y Cuenta',
          content: 'Es necesario registrarse para acceder a las funciones principales. Los usuarios están obligados a proporcionar información precisa y mantener la seguridad de la cuenta.'
        },
        userContent: {
          title: 'Contenido del Usuario',
          content: 'Eres responsable del contenido publicado (incidentes, comentarios, videos). Está prohibido publicar información falsa, ofensiva o ilegal.'
        },
        geolocation: {
          title: 'Geolocalización',
          content: 'La aplicación utiliza tus datos de geolocalización para mostrar información relevante. Puedes desactivar la geolocalización en la configuración en cualquier momento.'
        },
        limitationOfLiability: {
          title: 'Limitación de Responsabilidad',
          content: 'RADAR no garantiza la precisión absoluta de los datos y no es responsable de las acciones de los usuarios o las consecuencias del uso del servicio.'
        },
        termsChanges: {
          title: 'Cambios en los Términos',
          content: 'Podemos actualizar estos términos. Al continuar usando el servicio, aceptas los cambios. Los cambios significativos se anunciarán en la aplicación.'
        },
        dataUsage: {
          title: 'Uso de Datos',
          content: 'El contenido generado por usuarios puede usarse para mejorar el análisis de seguridad y las funciones comunitarias, siempre de acuerdo con nuestra Política de Privacidad.'
        },
        prohibition: {
          title: 'Actividades Prohibidas',
          content: 'Los usuarios no pueden hacer spam, acosar a otros, compartir emergencias falsas, intentar hackear el sistema o violar las leyes locales.'
        }
      }
    }
  };

  const currentLanguage = language === 'es' ? 'es' : 'en'; // Только английский и испанский
  const t = translations[currentLanguage];

  const sectionIcons = {
    generalProvisions: Shield,
    registrationAndAccount: UserCheck,
    userContent: FileText,
    geolocation: MapPin,
    limitationOfLiability: AlertTriangle,
    termsChanges: RefreshCw,
    dataUsage: Database,
    prohibition: Ban
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <FileText className="w-5 h-5" />
            {t.title}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Last Updated */}
            <div className="text-sm text-gray-400 italic border-b border-gray-700 pb-2">
              {t.lastUpdated}
            </div>

            {/* Sections */}
            {Object.entries(t.sections).map(([key, section]) => {
              const IconComponent = sectionIcons[key as keyof typeof sectionIcons];
              return (
                <div key={key} className="space-y-3">
                  <h4 className="text-lg font-medium text-white flex items-center gap-2">
                    <IconComponent className="w-4 h-4 text-blue-400" />
                    {section.title}
                  </h4>
                  <p className="text-gray-300 text-sm leading-relaxed pl-6">
                    {section.content}
                  </p>
                </div>
              );
            })}

            {/* Footer */}
            <div className="mt-8 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <p className="text-xs text-gray-400 text-center">
                {currentLanguage === 'es' 
                  ? 'Al usar RADAR, aceptas estos términos de servicio. Para preguntas, contacta a nuestro equipo de soporte.'
                  : 'By using RADAR, you accept these terms of service. For questions, contact our support team.'
                }
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default TermsOfServiceDialog; 