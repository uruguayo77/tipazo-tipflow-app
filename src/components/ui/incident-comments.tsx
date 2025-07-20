import React, { useState, useEffect } from 'react';
import { Button } from './button';
import { OptimizedTextarea as Textarea } from './optimized-textarea';
import { ScrollArea } from './scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { formatDateTimeAMPM } from '@/utils/locationUtils';
import UserDisplayWrapper from '@/components/UserDisplayWrapper';
import { useUserRole } from '@/hooks/useUserRole';

interface Comment {
  id: string;
  incident_id: string;
  user_id: string;
  content: string;
  created_at: string;
  is_anonymous?: boolean;
  user?: {
    full_name: string;
    avatar_url: string;
  };
}

interface IncidentCommentsProps {
  incidentId: string;
  comments: Comment[];
  onAddComment: (content: string) => Promise<Comment | void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  className?: string;
}

export const IncidentComments: React.FC<IncidentCommentsProps> = ({
  incidentId,
  comments,
  onAddComment,
  onDeleteComment,
  className
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const [commentList, setCommentList] = useState<Comment[]>(comments);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => setCommentList(comments), [comments]);

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    
    setIsSubmitting(true);
    try {
      const newCommentData = await onAddComment(newComment.trim());
      if (newCommentData) {
        setCommentList(prev => [...prev, newCommentData]);
      }
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getUserInitials = (fullName: string) => {
    return fullName
      .split(' ')
      .map(name => name[0])
      .join('')
      .toUpperCase();
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2 text-muted-foreground">
        <MessageSquare className="w-3 h-3" />
        <span className="text-xs font-medium">
          {t('comments')} ({commentList.length})
        </span>
      </div>

      {/* Список комментариев */}
      <ScrollArea className="h-[200px] pr-3">
        <div className="space-y-2">
          {console.log('DEBUG: Rendering comments, list content:', JSON.stringify(commentList, null, 2))}
          {commentList.filter(Boolean).map((comment) => {
            if (!comment || !comment.id) {
              console.error('DEBUG: Skipping invalid comment object:', comment);
              return null; // Дополнительная защита
            }
            const canDelete = user && (comment.user_id === user.id || isAdmin());
            return (
              <div key={comment.id} className="bg-black/20 rounded-xl p-2">
                <div className="flex gap-2">
                  <Avatar className="w-6 h-6">
                    {comment.user?.avatar_url && (
                      <AvatarImage src={comment.user.avatar_url} />
                    )}
                    <AvatarFallback className="bg-primary/10 text-[10px]">
                      {getUserInitials(comment.user?.full_name || '')}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <UserDisplayWrapper
                        userId={comment.user_id}
                        isAnonymous={comment.is_anonymous}
                        fullName={comment.user?.full_name}
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {formatDateTimeAMPM(new Date(comment.created_at))}
                      </span>
                      {canDelete && (
                        <button
                          onClick={async () => {
                            await onDeleteComment(comment.id);
                            setCommentList(prev => prev.filter(c => c.id !== comment.id));
                          }}
                          className="ml-auto text-gray-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">{comment.content}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Форма добавления комментария */}
      {user && (
        <div className="space-y-1.5">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={t('addCommentPlaceholder')}
            className="min-h-[60px] bg-black/20 border-none rounded-xl resize-none focus-visible:ring-primary/20 text-xs"
          />
          
          <div className="flex items-center justify-end">
            <Button
              onClick={handleSubmit}
              disabled={!newComment.trim() || isSubmitting}
              size="sm"
              className="rounded-xl shadow-lg shadow-primary/20 h-7 text-xs"
            >
              <Send className="w-3 h-3 mr-1.5" />
              {t('send')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}; 