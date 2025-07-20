import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Info, 
  Shield, 
  Globe, 
  Code, 
  Cpu,
  BookOpen,
  Scale,
  Heart
} from 'lucide-react';

interface AboutAppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const APP_VERSION = '1.0.0';
const BUILD_NUMBER = '2025.01.25.001';

const AboutAppDialog: React.FC<AboutAppDialogProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Info className="w-5 h-5" />
            About Radar App
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-6">
            {/* App Logo and Version */}
            <div className="flex flex-col items-center text-center space-y-3 py-4">
              <img 
                src="https://i.ibb.co/Cs02JMtj/A-20250622-231910-0000.png"
                alt="Radar Logo" 
                className="w-24 h-24 object-contain"
              />
              <div>
                <h3 className="text-xl font-semibold text-white">Radar App</h3>
                <p className="text-sm text-gray-400">Version {APP_VERSION} (Build {BUILD_NUMBER})</p>
              </div>
            </div>

            {/* About */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Info className="w-4 h-4" />
                About
              </h4>
              <p className="text-gray-400 text-sm">
                RADAR App is a community-driven safety platform designed to help keep neighborhoods secure and informed.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Features
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Real-time community alerts</li>
                <li>• Interactive safety map</li>
                <li>• Community discussion threads</li>
                <li>• Anonymous reporting</li>
                <li>• Smart notifications</li>
              </ul>
            </div>

            {/* Languages */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Supported Languages
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• English</li>
                <li>• Spanish</li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Scale className="w-4 h-4" />
                Legal Information
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Copyright © RADAR App 2025</li>
                <li>• Patent No: RAD-2025-001</li>
                <li>• All Rights Reserved</li>
              </ul>
            </div>

            {/* Credits */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Credits
              </h4>
              <ul className="text-gray-400 text-sm space-y-2">
                <li>• Developed by RADAR Team</li>
                <li>• Special thanks to our contributors</li>
                <li>• Last updated: January 2025</li>
              </ul>
            </div>

            {/* Technical Info */}
            <div className="space-y-2">
              <h4 className="text-lg font-medium text-white flex items-center gap-2">
                <Code className="w-4 h-4" />
                Technical Information
              </h4>
              <div className="bg-dark-light rounded-lg p-3 font-mono text-xs text-gray-400">
                <p>App Version: {APP_VERSION}</p>
                <p>Build Number: {BUILD_NUMBER}</p>
                <p>Last Updated: January 25, 2025</p>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="flex justify-end pt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-gray-400 hover:text-white"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AboutAppDialog; 