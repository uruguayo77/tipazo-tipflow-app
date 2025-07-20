import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Scale,
  Shield,
  UserCheck,
  AlertTriangle,
  Lock,
  FileText
} from 'lucide-react';

interface TermsOfUseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TermsOfUseDialog: React.FC<TermsOfUseDialogProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Scale className="w-5 h-5" />
            Terms of Use
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Introduction */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Introduction
              </h4>
              <p className="text-gray-400 text-sm">
                Welcome to RADAR App. By using our application, you agree to these terms of use. Please read them carefully.
              </p>
            </div>

            {/* User Responsibilities */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                User Responsibilities
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Provide accurate and truthful information</li>
                <li>• Maintain the confidentiality of your account</li>
                <li>• Report only genuine safety concerns</li>
                <li>• Respect the privacy of others</li>
                <li>• Follow community guidelines</li>
              </ul>
            </div>

            {/* Safety Guidelines */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Safety Guidelines
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Verify information before reporting</li>
                <li>• Do not share personal information</li>
                <li>• Report emergency situations to authorities first</li>
                <li>• Use anonymous reporting responsibly</li>
                <li>• Follow local laws and regulations</li>
              </ul>
            </div>

            {/* Privacy & Data */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Privacy & Data
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• We collect location data for safety features</li>
                <li>• Your data is stored securely</li>
                <li>• You control your privacy settings</li>
                <li>• Data is used only for safety purposes</li>
                <li>• You can request data deletion</li>
              </ul>
            </div>

            {/* Prohibited Activities */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Prohibited Activities
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• False reporting</li>
                <li>• Harassment or bullying</li>
                <li>• Sharing inappropriate content</li>
                <li>• Spamming or advertising</li>
                <li>• Attempting to hack or disrupt the service</li>
              </ul>
            </div>

            {/* Legal Notice */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Scale className="w-4 h-4" />
                Legal Notice
              </h4>
              <p className="text-gray-400 text-sm">
                RADAR App reserves the right to modify these terms at any time. Continued use of the application constitutes acceptance of any changes. These terms were last updated on January 25, 2025.
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default TermsOfUseDialog; 