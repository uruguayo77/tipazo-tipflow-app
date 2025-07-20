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
  MessageSquare,
  Map,
  Bell,
  UserCheck
} from 'lucide-react';

interface PrivacyPolicyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PrivacyPolicyDialog: React.FC<PrivacyPolicyDialogProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Privacy Policy
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Introduction */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Introduction
              </h4>
              <p className="text-gray-400 text-sm">
                At RADAR App, we take your privacy seriously. This Privacy Policy explains how we collect, use, and protect your personal information. By using our application, you agree to the collection and use of information in accordance with this policy.
              </p>
            </div>

            {/* Information We Collect */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Information We Collect
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Account information (email, name if provided)</li>
                <li>• Location data (when using the app)</li>
                <li>• Device information</li>
                <li>• Usage statistics</li>
                <li>• Community reports and interactions</li>
              </ul>
            </div>

            {/* How We Use Your Information */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Database className="w-4 h-4" />
                How We Use Your Information
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Provide safety alerts and notifications</li>
                <li>• Display relevant safety information on the map</li>
                <li>• Improve our services and user experience</li>
                <li>• Maintain community features</li>
                <li>• Ensure platform security</li>
              </ul>
            </div>

            {/* Location Services */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Map className="w-4 h-4" />
                Location Services
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Location data is used only when the app is active</li>
                <li>• You can disable location services at any time</li>
                <li>• Location history is not stored permanently</li>
                <li>• Anonymous reporting hides your location from others</li>
              </ul>
            </div>

            {/* Data Sharing */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                Data Sharing
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• We never sell your personal data</li>
                <li>• Data is shared only for app functionality</li>
                <li>• Anonymous reports protect your identity</li>
                <li>• Third-party services are carefully vetted</li>
              </ul>
            </div>

            {/* Community Guidelines */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Community Features
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Public posts are visible to all users</li>
                <li>• Anonymous posting is available</li>
                <li>• Report inappropriate content</li>
                <li>• Moderation ensures community safety</li>
              </ul>
            </div>

            {/* Notifications */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Notifications
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Safety alerts based on your location</li>
                <li>• Community updates and announcements</li>
                <li>• Customize notification preferences</li>
                <li>• Opt-out options available</li>
              </ul>
            </div>

            {/* User Rights */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                Your Rights
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Access your personal data</li>
                <li>• Request data correction</li>
                <li>• Delete your account and data</li>
                <li>• Control privacy settings</li>
                <li>• Opt-out of non-essential features</li>
              </ul>
            </div>

            {/* Data Deletion */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                Data Deletion
              </h4>
              <p className="text-gray-400 text-sm">
                You can request complete deletion of your account and associated data at any time. Some information may be retained for legal or security purposes. Contact our support team for data deletion requests.
              </p>
            </div>

            {/* Updates to Policy */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Updates to Privacy Policy
              </h4>
              <p className="text-gray-400 text-sm">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date. Last Updated: January 25, 2025
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default PrivacyPolicyDialog; 