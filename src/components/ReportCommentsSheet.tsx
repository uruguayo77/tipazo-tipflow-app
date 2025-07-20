import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, User, EyeOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { MUIInput } from '@/components/ui/mui-input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { UserRoleBadgeWrapper } from './UserRoleBadgeWrapper';
import { useUserRole } from '@/hooks/useUserRole';
import { formatTimeAMPM } from '@/utils/locationUtils';

// Avatar component for better error handling
const CommentAvatar: React.FC<{ 
  avatarUrl?: string | null; 
  userName?: string; 
  isAnonymous: boolean;
}> = ({ avatarUrl, userName, isAnonymous }) => {
  const [imageError, setImageError] = useState(false);

  if (isAnonymous) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-gray-600 to-gray-800 flex items-center justify-center">
        <EyeOff className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
      </div>
    );
  }

  if (avatarUrl && !imageError) {
    return (
      <img 
        src={avatarUrl} 
        alt={userName || 'User avatar'}
        className="w-full h-full object-cover"
        onError={() => setImageError(true)}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
      <User className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
    </div>
  );
};

interface ReportComment {
  id: string;
  report_id: string;
  user_id: string;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
  user?: {
    full_name?: string;
    email: string;
    avatar_url?: string;
  };
}

interface ReportCommentsSheetProps {
  reportId: string;
  commentsCount: number;
  children: React.ReactNode;
}

const ReportCommentsSheet: React.FC<ReportCommentsSheetProps> = ({
  reportId,
  commentsCount,
  children
}) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isAdmin, isMasterAdmin } = useUserRole();
  const [comments, setComments] = useState<ReportComment[]>([]);

  // --- ОПТИМИЗАЦИЯ ВВОДА ---
  const [newComment, setNewComment] = useState(''); // Основное состояние, обновляется с задержкой
  const [inputNewComment, setInputNewComment] = useState(''); // Локальное состояние для UI

  // Debounce-эффект для поля нового комментария
  useEffect(() => {
    const handler = setTimeout(() => {
      setNewComment(inputNewComment);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [inputNewComment]);
  // --- КОНЕЦ ОПТИМИЗАЦИИ ВВОДА ---

  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Fetch comments when sheet opens
  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, reportId]);

  // Auto-scroll to bottom when new comments are added
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [comments]);

  const fetchComments = async () => {
    setIsLoading(true);
    try {
      // First get comments
      const { data: commentsData, error: commentsError } = await supabase
        .from('report_comments')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: true });

      if (commentsError) {
        // If table doesn't exist, show empty comments
        if (commentsError.code === '42P01') {
          console.warn('report_comments table does not exist yet');
          setComments([]);
          return;
        }
        throw commentsError;
      }

      if (!commentsData || commentsData.length === 0) {
        setComments([]);
        return;
      }

      // Get user profiles with avatars
      const userIds = [...new Set(commentsData.map(comment => comment.user_id))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, email, avatar_url')
        .in('id', userIds);

      // Get user roles to hide admin names
      const { data: userRolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      // Combine comments with user data
      const commentsWithUsers = commentsData.map(comment => {
        const userProfile = profilesData?.find(profile => profile.id === comment.user_id) || {
          full_name: 'Usuario desconocido',
          email: 'unknown@example.com',
          avatar_url: null
        };

        const userRole = userRolesData?.find(role => role.user_id === comment.user_id);
        const isUserAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
        
        // For admins and specific user (ALEKSEY LVOV), don't show name - only role will be shown via UserRoleBadgeWrapper
        const shouldHideName = isUserAdmin || 
                             userProfile.full_name === 'ALEKSEY LVOV' ||
                             userProfile.email === 'bb@bbbbb.cc';

        return {
          ...comment,
          user: shouldHideName ? { 
            full_name: '', 
            email: userProfile.email,
            avatar_url: userProfile.avatar_url 
          } : userProfile
        };
      });

      setComments(commentsWithUsers);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendComment = async () => {
    if (!user || !newComment.trim()) return;

    setIsSending(true);
    try {
      const { error } = await supabase
        .from('report_comments')
        .insert({
          report_id: reportId,
          user_id: user.id,
          content: newComment.trim(),
          is_anonymous: isAnonymous
        });

      if (error) {
        // If table doesn't exist, show specific error
        if (error.code === '42P01') {
          toast({
            title: t('errorTitle'),
            description: 'Comments feature is not available yet. Please contact support.',
            variant: 'destructive',
          });
          return;
        }
        throw error;
      }

      setNewComment('');
      setInputNewComment(''); // Сброс локального состояния
      await fetchComments(); // Refresh comments

      toast({
        title: t('commentAdded'),
        description: t('commentAddedDesc'),
      });
    } catch (error) {
      console.error('Error sending comment:', error);
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteComment = async (commentId: string, commentUserId: string) => {
    if (!user) return;

    // Check if user can delete this comment
    const canDelete = user.id === commentUserId || isAdmin || isMasterAdmin;
    if (!canDelete) {
      toast({
        title: t('errorTitle'),
        description: t('noPermissionDelete'),
        variant: 'destructive',
      });
      return;
    }

    if (!window.confirm(t('deleteCommentConfirm'))) return;

    try {
      const { error } = await supabase
        .from('report_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      await fetchComments(); // Refresh comments

      toast({
        title: t('commentDeleted'),
        description: t('commentDeletedDesc'),
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendComment();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent 
        side="bottom" 
        className="h-[85vh] max-h-[90vh] w-full max-w-full bg-gray-900/95 backdrop-blur-xl border-t border-gray-700/50 p-4 sm:p-6 overflow-hidden"
      >
        <SheetHeader className="pb-3 sm:pb-4 flex-shrink-0 overflow-hidden">
          <SheetTitle className="text-white flex items-center space-x-2 text-lg sm:text-xl">
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
            <span>{t('comments')} ({commentsCount})</span>
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col h-full max-h-[calc(85vh-120px)] min-h-0 overflow-hidden">
          {/* Comments List */}
          <ScrollArea className="flex-1 pr-2 sm:pr-4 mb-4 overflow-hidden" ref={scrollAreaRef}>
            {isLoading ? (
              <div className="text-center text-gray-400 py-8">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 animate-pulse" />
                <p>{t('loading')}</p>
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>{t('noCommentsYet')}</p>
                <p className="text-sm">{t('beFirstToComment')}</p>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4 pb-4 px-1 overflow-hidden">
                {comments.map((comment, index) => (
                  <div key={comment.id} className="overflow-hidden">
                    <div className="flex items-start space-x-2 sm:space-x-3 overflow-hidden">
                      {/* Avatar */}
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                        <CommentAvatar 
                          avatarUrl={comment.user?.avatar_url}
                          userName={comment.user?.full_name}
                          isAnonymous={comment.is_anonymous}
                        />
                      </div>

                      <div className="flex-1 min-w-0 overflow-hidden">
                        {/* Comment Header */}
                        <div className="flex items-center justify-between mb-1 min-w-0 overflow-hidden">
                          <div className="flex items-center space-x-2 flex-1 min-w-0 overflow-hidden">
                            {comment.is_anonymous ? (
                              <>
                                <span className="text-xs sm:text-sm font-medium text-blue-400 truncate">
                                  {t('anonymously')}
                                </span>
                                <Badge variant="outline" className="text-xs px-1 py-0 h-4 hidden sm:flex flex-shrink-0">
                                  <EyeOff className="w-2 h-2 mr-1" />
                                  {t('anonymously')}
                                </Badge>
                              </>
                            ) : (
                              <>
                                <div className="flex-shrink-0">
                                  <UserRoleBadgeWrapper 
                                    userId={comment.user_id}
                                    showIcon={true}
                                    size="sm"
                                    className="text-xs"
                                  />
                                </div>
                                {comment.user?.full_name && (
                                  <span className="text-xs sm:text-sm font-medium text-blue-400 truncate min-w-0">
                                    {comment.user.full_name}
                                  </span>
                                )}
                              </>
                            )}
                            {comment.user_id === user?.id && (
                              <Badge variant="outline" className="border-green-500 text-green-400 text-xs px-1 py-0 h-4 flex-shrink-0">
                                {t('you')}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 flex-shrink-0 overflow-hidden">
                            <span className="text-xs text-gray-500 whitespace-nowrap">
                              {formatTimeAMPM(new Date(comment.created_at))}
                            </span>
                            {(comment.user_id === user?.id || isAdmin || isMasterAdmin) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteComment(comment.id, comment.user_id)}
                                className="w-6 h-6 text-red-400 hover:text-red-300 hover:bg-red-500/20 flex-shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Comment Content */}
                        <div className="bg-gray-800/50 rounded-2xl px-2 sm:px-3 py-2 backdrop-blur-sm border border-gray-700/30 overflow-hidden">
                          <p className="text-xs sm:text-sm text-gray-100 leading-relaxed break-words overflow-hidden">
                            {comment.content}
                          </p>
                        </div>
                      </div>
                    </div>
                    {index < comments.length - 1 && <Separator className="mt-4 bg-gray-700/50" />}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Comment Input */}
          <div className="pt-3 sm:pt-4 border-t border-gray-700/50 bg-gray-900/70 rounded-t-lg flex-shrink-0 overflow-hidden">
            <div className="flex items-center space-x-2 mb-3 px-3 sm:px-4 overflow-hidden">
              <Switch
                id="anonymous-comment"
                checked={isAnonymous}
                onCheckedChange={setIsAnonymous}
                className="data-[state=checked]:bg-blue-600 scale-90 sm:scale-100 flex-shrink-0"
              />
              <Label htmlFor="anonymous-comment" className="text-gray-300 text-xs sm:text-sm truncate">
                {t('commentAnonymously')}
              </Label>
            </div>
            <div className="flex space-x-2 sm:space-x-3 px-3 sm:px-4 pb-3 sm:pb-4 overflow-hidden">
              <MUIInput
                placeholder={t('writeCommentPlaceholder')}
                value={inputNewComment}
                onChange={(e) => setInputNewComment(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-grow bg-background text-foreground"
                disabled={isSending}
              />
              <Button 
                type="button" 
                size="icon" 
                onClick={handleSendComment} 
                disabled={isSending || !newComment.trim()}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Send className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ReportCommentsSheet; 