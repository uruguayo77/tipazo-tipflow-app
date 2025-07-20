import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { 
  HelpCircle,
  MessageCircle,
  Clock,
  AlertTriangle,
  Mail,
  Send,
  Share2,
  Bug,
  Headphones
} from 'lucide-react';

interface ContactSupportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ContactSupportDialog: React.FC<ContactSupportDialogProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Headphones className="w-5 h-5" />
            Contact Support
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Main Support Channel */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Send className="w-4 h-4" />
                Official Telegram Channel
              </h4>
              <div className="bg-dark-light rounded-lg p-4 space-y-2">
                <p className="text-gray-400 text-sm">
                  Join our official Telegram channel for the latest updates, announcements, and support:
                </p>
                <Button 
                  variant="outline" 
                  className="w-full justify-center text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                  onClick={() => window.open('https://t.me/radar_alert', '_blank')}
                >
                  <Send className="w-4 h-4 mr-2" />
                  @radar_alert
                </Button>
              </div>
            </div>

            {/* Support Hours */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Support Hours
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Monday - Friday: 9:00 AM - 6:00 PM (GMT)</li>
                <li>• Saturday: 10:00 AM - 4:00 PM (GMT)</li>
                <li>• Emergency support available 24/7 for critical issues</li>
              </ul>
            </div>

            {/* How to Get Help */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                How to Get Help
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Join our Telegram channel for quick updates</li>
                <li>• Check our FAQ section in the app</li>
                <li>• Report technical issues through the app</li>
                <li>• Contact moderators for community-related issues</li>
              </ul>
            </div>

            {/* Report Issues */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Bug className="w-4 h-4" />
                Report Technical Issues
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Provide detailed description of the issue</li>
                <li>• Include steps to reproduce the problem</li>
                <li>• Attach screenshots if possible</li>
                <li>• Mention your device and app version</li>
              </ul>
            </div>

            {/* Emergency Support */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Emergency Support
              </h4>
              <p className="text-gray-400 text-sm">
                For urgent safety-related issues requiring immediate attention, please contact emergency services first, then notify our support team through the Telegram channel.
              </p>
            </div>

            {/* Community Support */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Community Support
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Ask questions in our Telegram community</li>
                <li>• Share your experience with other users</li>
                <li>• Get help from experienced community members</li>
                <li>• Participate in discussions and improvements</li>
              </ul>
            </div>

            {/* Feedback */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                Share Your Feedback
              </h4>
              <p className="text-gray-400 text-sm">
                We value your feedback! Share your suggestions, ideas, and experiences to help us improve RADAR App. Use our Telegram channel or in-app feedback form.
              </p>
            </div>

            {/* Contact Information */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Additional Contacts
              </h4>
              <div className="text-gray-400 text-sm space-y-2">
                <p>For business inquiries and partnerships:</p>
                <ul className="space-y-1">
                  <li>• Official Telegram: @radar_alert</li>
                  <li>• Response time: Within 24-48 hours</li>
                </ul>
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default ContactSupportDialog; 