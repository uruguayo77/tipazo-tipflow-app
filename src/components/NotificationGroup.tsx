import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface NotificationGroupProps {
  title: string;
  icon: React.ReactNode;
  description?: string;
  children: React.ReactNode;
}

export const NotificationGroup: React.FC<NotificationGroupProps> = ({
  title,
  icon,
  description,
  children
}) => {
  return (
    <Card className="bg-card border-border transition-all duration-200 hover:shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-3 text-lg font-semibold text-foreground">
          <div className="text-primary">
            {icon}
          </div>
          {title}
        </CardTitle>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-0">
        {children}
      </CardContent>
    </Card>
  );
}; 