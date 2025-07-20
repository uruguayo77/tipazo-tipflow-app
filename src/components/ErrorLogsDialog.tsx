import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ErrorLogger, ErrorLog } from '@/utils/errorLogger';
import { Trash2, Bug } from 'lucide-react';

interface ErrorLogsDialogProps {
  children?: React.ReactNode;
}

export const ErrorLogsDialog: React.FC<ErrorLogsDialogProps> = ({ children }) => {
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadLogs = async () => {
    const errorLogs = await ErrorLogger.getLogs();
    setLogs(errorLogs);
  };

  const clearLogs = async () => {
    await ErrorLogger.clearLogs();
    setLogs([]);
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
    }
  }, [isOpen]);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('ru-RU');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm">
            <Bug className="w-4 h-4 mr-2" />
            Логи ошибок ({logs.length})
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Логи ошибок ({logs.length})</span>
            <Button
              onClick={clearLogs}
              variant="outline"
              size="sm"
              disabled={logs.length === 0}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Очистить
            </Button>
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[60vh] w-full">
          {logs.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              Логи ошибок пусты
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="destructive">
                      {log.component || 'Unknown'}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {formatTimestamp(log.timestamp)}
                    </span>
                  </div>
                  <div className="font-medium text-red-600">
                    {log.error}
                  </div>
                  {log.stack && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm text-muted-foreground">
                        Stack trace
                      </summary>
                      <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-x-auto">
                        {log.stack}
                      </pre>
                    </details>
                  )}
                  {log.userAgent && (
                    <div className="text-xs text-muted-foreground">
                      User Agent: {log.userAgent}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}; 