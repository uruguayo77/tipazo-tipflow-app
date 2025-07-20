import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { OptimizedTextarea as Textarea } from '@/components/ui/optimized-textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, MessageCircle, Clock, User, Crown, Edit, Trash2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCommunityThreads, useCommunityMutations, useUserRole } from '@/hooks/useCommunity';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import UserRoleBadge from './UserRoleBadge';
import UserRoleBadgeWrapper from './UserRoleBadgeWrapper';
import { formatDateOnly } from '@/utils/locationUtils';

interface CommunityThreadListProps {
  onSelectThread: (threadId: string) => void;
  selectedThreadId?: string;
}

const CommunityThreadList = ({ onSelectThread, selectedThreadId }: CommunityThreadListProps) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { threads, isLoading } = useCommunityThreads();
  const { isMasterAdmin } = useUserRole();
  const { createThread, deleteThread, updateThread, createMainThread, setAsMainThread, isCreatingThread, isDeletingThread, isUpdatingThread, isSettingMainThread } = useCommunityMutations();
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingThread, setEditingThread] = useState<any>(null);
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [newThreadDescription, setNewThreadDescription] = useState('');
  const [mainThreadCreated, setMainThreadCreated] = useState(false);

  console.log('CommunityThreadList render:', { 
    threadsCount: threads.length, 
    isLoading, 
    user: user?.id, 
    isMasterAdmin 
  });

  // Check if user already has a thread
  const userHasThread = threads.some(thread => thread.creator_id === user?.id && !thread.is_main);
  const hasMainThread = threads.some(thread => thread.is_main);
  
  // Create main thread if it doesn't exist - only once
  React.useEffect(() => {
    if (!isLoading && !hasMainThread && user && !mainThreadCreated) {
      console.log('Creating main thread...');
      setMainThreadCreated(true);
      createMainThread.mutate(undefined, {
        onError: () => {
          console.log('Main thread creation failed');
          setMainThreadCreated(false);
        }
      });
    }
  }, [isLoading, hasMainThread, user, mainThreadCreated, createMainThread]);

  const handleCreateThread = async () => {
    console.log('handleCreateThread called', { newThreadTitle, newThreadDescription });
    
    if (!newThreadTitle.trim()) {
      toast({
        title: t('validationError'),
        description: t('fillAllFields'),
        variant: 'destructive',
      });
      return;
    }

    console.log('Starting thread creation mutation...');
    
    createThread.mutate({
      title: newThreadTitle,
      description: newThreadDescription || undefined
    }, {
      onSuccess: (data) => {
        console.log('Thread created successfully:', data);
        
        // Clear form and close dialog
        setNewThreadTitle('');
        setNewThreadDescription('');
        setShowCreateDialog(false);
        
        const successToast = toast({
          title: t('threadCreated'),
          description: t('threadCreatedMessage'),
        });

        // Auto-dismiss the toast after 3 seconds
        setTimeout(() => {
          if (successToast.dismiss) {
            successToast.dismiss();
          }
        }, 3000);
      },
      onError: (error: any) => {
        console.error('Error creating thread:', error);
        const errorToast = toast({
          title: t('errorTitle'),
          description: error.message?.includes('ya tiene una discusión') 
            ? t('userAlreadyHasThread')
            : t('connectionError'),
          variant: 'destructive',
        });

        // Auto-dismiss error toast after 4 seconds
        setTimeout(() => {
          if (errorToast.dismiss) {
            errorToast.dismiss();
          }
        }, 4000);
      }
    });
  };

  const handleEditThread = (thread: any) => {
    setEditingThread(thread);
    setNewThreadTitle(thread.title);
    setNewThreadDescription(thread.description || '');
    setShowEditDialog(true);
  };

  const handleUpdateThread = async () => {
    if (!editingThread || !newThreadTitle.trim()) {
      toast({
        title: t('validationError'),
        description: t('fillAllFields'),
        variant: 'destructive',
      });
      return;
    }

    updateThread.mutate({
      threadId: editingThread.id,
      title: newThreadTitle,
      description: newThreadDescription || undefined
    }, {
      onSuccess: () => {
        setShowEditDialog(false);
        setEditingThread(null);
        setNewThreadTitle('');
        setNewThreadDescription('');
        
        const successToast = toast({
          title: t('threadUpdated'),
          description: t('threadUpdatedMessage'),
        });

        // Auto-dismiss after 3 seconds
        setTimeout(() => {
          if (successToast.dismiss) {
            successToast.dismiss();
          }
        }, 3000);
      },
      onError: (error: any) => {
        console.error('Error updating thread:', error);
        toast({
          title: t('errorTitle'),
          description: t('connectionError'),
          variant: 'destructive',
        });
      }
    });
  };

  const handleDeleteThread = async (threadId: string, threadTitle: string) => {
    if (!confirm(`${t('deleteThreadConfirm')} "${threadTitle}"?`)) {
      return;
    }

    try {
      await deleteThread.mutateAsync(threadId);
    } catch (error) {
      console.error('Delete thread error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="text-center text-gray-500 py-8">
        <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>{t('loading')}</p>
      </div>
    );
  }

  console.log('Rendering threads:', threads.map(t => ({ id: t.id, title: t.title, creator_id: t.creator_id })));

  return (
    <div className="space-y-2 pt-2">
      {/* Create Thread Button */}
      {(!userHasThread || isMasterAdmin) && (
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3">
              <Plus className="w-4 h-4 mr-2" />
              {t('createThread')}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-white">{t('createNewThread')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder={t('threadTitle')}
                value={newThreadTitle}
                onChange={(e) => setNewThreadTitle(e.target.value)}
                className="bg-dark-light border-border text-white"
              />
              <Textarea
                placeholder={t('threadDescription')}
                value={newThreadDescription}
                onChange={(e) => setNewThreadDescription(e.target.value)}
                className="bg-dark-light border-border text-white"
                rows={3}
              />
              <div className="flex space-x-2">
                <Button
                  onClick={handleCreateThread}
                  disabled={isCreatingThread}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {isCreatingThread ? t('creating') : t('create')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                  className="border-border text-gray-400"
                >
                  {t('cancel')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Thread Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-white">{t('editThread')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder={t('threadTitle')}
              value={newThreadTitle}
              onChange={(e) => setNewThreadTitle(e.target.value)}
              className="bg-dark-light border-border text-white"
            />
            <Textarea
              placeholder={t('threadDescription')}
              value={newThreadDescription}
              onChange={(e) => setNewThreadDescription(e.target.value)}
              className="bg-dark-light border-border text-white"
              rows={3}
            />
            <div className="flex space-x-2">
              <Button
                onClick={handleUpdateThread}
                disabled={isUpdatingThread}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                {isUpdatingThread ? t('updating') : t('update')}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowEditDialog(false)}
                className="border-border text-gray-400"
              >
                {t('cancel')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Threads List */}
      <div className="space-y-1.5">
        {threads.map((thread) => (
          <Card 
            key={thread.id} 
            className={`bg-card/90 border-border cursor-pointer transition-all duration-200 hover:bg-card/70 hover:scale-[1.01] ${
              selectedThreadId === thread.id ? 'ring-2 ring-blue-500 shadow-lg' : ''
            }`}
            onClick={() => onSelectThread(thread.id)}
          >
            <CardContent className="p-2.5">
              <div className="flex items-start justify-between mb-1.5">
                <div className="flex items-center space-x-2 flex-1">
                  <h3 className="font-semibold text-white truncate">{thread.title}</h3>
                  {thread.is_main && (
                    <Badge className="bg-yellow-600 text-white">
                      <Crown className="w-3 h-3 mr-1" />
                      {t('mainThread')}
                    </Badge>
                  )}
                  {thread.creator_id === user?.id && !thread.is_main && (
                    <Badge variant="outline" className="border-blue-500 text-blue-400 text-xs">
                      {t('createdByYou')}
                    </Badge>
                  )}
                </div>
                
                {/* Master Admin Controls */}
                {isMasterAdmin && !thread.is_main && (
                  <div className="flex items-center space-x-1 ml-2" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setAsMainThread.mutate(thread.id)}
                      disabled={isSettingMainThread}
                      className="h-6 w-6 p-0 text-gray-400 hover:text-yellow-400"
                      title="Сделать главным"
                    >
                      <Crown className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditThread(thread)}
                      className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteThread(thread.id, thread.title)}
                      disabled={isDeletingThread}
                      className="h-6 w-6 p-0 text-gray-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
              
              {thread.description && (
                <p className="text-gray-400 text-sm mb-1.5 line-clamp-2">{thread.description}</p>
              )}
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    <UserRoleBadgeWrapper 
                      userId={thread.creator_id}
                      showIcon={true}
                      size="sm"
                      className="text-xs"
                    />
                    {thread.user?.full_name && (
                      <span className="text-xs text-gray-400 truncate max-w-24">
                        {thread.user.full_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center">
                    <MessageCircle className="w-3 h-3 mr-1" />
                    <span className="font-medium">{thread.message_count || 0}</span>
                  </div>
                </div>
                <div className="flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  <span>{formatDateOnly(new Date(thread.updated_at))}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {threads.length === 0 && !isLoading && (
        <div className="text-center text-gray-500 py-8">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>{t('noThreadsYet')}</p>
          <p className="text-sm">{t('createFirstThread')}</p>
        </div>
      )}
    </div>
  );
};

export default CommunityThreadList;
