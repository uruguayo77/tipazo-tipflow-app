import React from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface NotificationToggleProps {
  id: string;
  label: string;
  description?: string;
  enabled: boolean;
  loading?: boolean;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
}

export const NotificationToggle: React.FC<NotificationToggleProps> = ({
  id,
  label,
  description,
  enabled,
  loading = false,
  onToggle
}) => {
  const handleToggleChange = async (checked: boolean) => {
    if (loading) return;
    await onToggle(id, checked);
  };

  return (
    <div className="flex items-center justify-between py-3 px-1 border-b border-border last:border-b-0 transition-colors hover:bg-muted/30">
      <div className="flex-1 min-w-0 pr-4">
        <Label 
          htmlFor={id}
          className="text-base font-medium text-foreground cursor-pointer block"
        >
          {label}
        </Label>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </div>
      
      <div className="flex items-center gap-2 flex-shrink-0">
        {loading && (
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
        )}
        <Switch
          id={id}
          checked={enabled}
          onCheckedChange={handleToggleChange}
          disabled={loading}
          className="data-[state=checked]:bg-primary"
          aria-label={label}
          aria-describedby={description ? `${id}-description` : undefined}
        />
      </div>
      
      {/* Hidden description for screen readers */}
      {description && (
        <div id={`${id}-description`} className="sr-only">
          {description}
        </div>
      )}
    </div>
  );
}; 