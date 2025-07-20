import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { MUIInput } from '@/components/ui/mui-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Send, MessageCircle, ArrowLeft, MoreVertical, Trash2, Search, X, Heart } from 'lucide-react';
import { useThreadMessages, useCommunityMutations } from '@/hooks/useCommunity';
import { useAuth } from '@/contexts/AuthContext';
import { UserRoleBadgeWrapper } from './UserRoleBadgeWrapper';
import { formatTimeAMPM } from '@/utils/locationUtils';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/use-toast';
import { ThreadMessage } from '@/integrations/supabase/types';

interface CommunityChatProps {
  threadId: string;
  threadTitle: string;
  onBack: () => void;
}

export const CommunityChat: React.FC<CommunityChatProps> = ({ threadId, threadTitle, onBack }) => {
  const [newMessage, setNewMessage] = useState('');
  const [inputNewMessage, setInputNewMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userAvatars, setUserAvatars] = useState<Map<string, string>>(new Map());
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<any | null>(null);
  const [swipingMessageId, setSwipingMessageId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [deleteConfirmMessageId, setDeleteConfirmMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const touchStart = useRef<number | null>(null);
  
  // 1. Добавить состояние для раскрытия поиска
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const { user } = useAuth();
  const { t } = useLanguage();
  
  const { messages, isLoading } = useThreadMessages(threadId);
  const typedMessages = messages as ThreadMessage[];
  const { sendMessage, deleteMessage } = useCommunityMutations();

  useEffect(() => {
    const handler = setTimeout(() => {
      setNewMessage(inputNewMessage);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [inputNewMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const loadUserAvatars = async () => {
      if (!Array.isArray(messages)) return;
      const userIds = [...new Set(messages.map(msg => msg.user_id))];
      if (user?.id && !userIds.includes(user.id)) {
        userIds.push(user.id);
      }
      
      const newAvatars = new Map(userAvatars);
      let changed = false;

      for (const userId of userIds) {
        if (!newAvatars.has(userId)) {
          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('avatar_url')
              .eq('id', userId)
              .single();

            if (profile?.avatar_url) {
              newAvatars.set(userId, profile.avatar_url);
              changed = true;
            }
          } catch (error) {
            console.error('Error loading avatar for user:', userId, error);
          }
        }
      }

      if (changed) {
        setUserAvatars(newAvatars);
      }
    };

    if ((Array.isArray(messages) && messages.length > 0) || user?.id) {
      loadUserAvatars();
    }
  }, [messages, user?.id]);

  const checkIfUserBlocked = useCallback(async () => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('is_blocked, blocked_until')
        .eq('id', user?.id)
        .single();

      if (error) throw error;

      if (profile?.is_blocked) {
        const blockedUntil = profile.blocked_until ? new Date(profile.blocked_until) : null;
        if (!blockedUntil || blockedUntil > new Date()) {
          return {
            isBlocked: true,
            message: blockedUntil 
              ? `Вы заблокированы до ${new Date(blockedUntil).toLocaleDateString()}`
              : 'Вы заблокированы'
          };
        }
      }
      return { isBlocked: false };
    } catch (error) {
      console.error('Error checking block status:', error);
      return { isBlocked: false };
    }
  }, [user?.id]);

  const handleSendMessage = useCallback(async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) {
    e.preventDefault();
    }
    
    const blockStatus = await checkIfUserBlocked();
    if (blockStatus.isBlocked) {
      toast({
        title: t('accessDenied'),
        description: blockStatus.message,
        variant: 'destructive',
      });
      return;
    }

    if (!newMessage.trim()) return;

    try {
      await sendMessage.mutateAsync({
        threadId,
        content: newMessage.trim(),
        isAnonymous,
        replyToId: replyTo
      });
      setNewMessage('');
      setInputNewMessage('');
      setReplyTo(null);
      setReplyToMessage(null);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: t('error'),
        description: t('messageSendError'),
        variant: 'destructive',
      });
    }
  }, [threadId, newMessage, isAnonymous, replyTo, checkIfUserBlocked, sendMessage, t]);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  }, [handleSendMessage]);

  const handleDeleteMessage = useCallback(async (messageId: string) => {
      try {
        await deleteMessage.mutateAsync({ threadId, messageId });
      } catch (error) {
        console.error('Error deleting message:', error);
      toast({
        title: t('error'),
        description: t('deleteMessageError'),
        variant: 'destructive',
      });
    }
  }, [threadId, deleteMessage, t]);

  const getInitials = useCallback((name: string, email: string) => {
    if (name && name.trim()) {
      return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
    }
    return email[0].toUpperCase();
  }, []);

  const getAvatarColor = useCallback((userId: string) => {
    const colors = [
      'bg-danger', 'bg-warning', 'bg-blue-600', 'bg-green-600', 
      'bg-purple-600', 'bg-indigo-600', 'bg-pink-600', 'bg-teal-600'
    ];
    const index = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[index % colors.length];
  }, []);

  const isAdminUser = useCallback((messageUser: any) => {
    if (!messageUser) return false;
    const userRole = messageUser.role;
    return userRole === 'admin' || userRole === 'master_admin';
  }, []);

  const getMessageStyle = useCallback((messageUser: any, isOwnMessage: boolean) => {
    if (!messageUser) return '';
    
    const userRole = messageUser.role;
    
    if (userRole === 'master_admin') {
      return 'bg-gradient-to-r from-red-500 via-red-600 to-red-700 text-white rounded-br-md border-none shadow-lg';
    }
    
    if (userRole === 'admin') {
      return 'bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 text-white rounded-br-md border-none shadow-lg';
    }
    
    if (isOwnMessage) {
      return 'bg-gradient-to-r from-blue-500/90 to-blue-600/90 text-white rounded-br-md border-none';
    }
    
    return 'bg-gradient-to-r from-gray-700/50 to-gray-800/50 text-white border border-white/10 rounded-bl-md backdrop-blur-sm';
  }, []);

  const isSpecialUser = useCallback((messageUser: any) => {
    if (!messageUser) return false;
    return messageUser.email === 'bb@bbbbb.cc';
  }, []);

  const getDisplayName = useCallback((messageUser: any, isAnonymous: boolean) => {
    if (isAnonymous) return null;
    
    if (isAdminUser(messageUser)) {
      return null;
    }
    
    if (isSpecialUser(messageUser)) {
      return null;
    }
    
    return messageUser?.full_name || messageUser?.name || messageUser?.email || null;
  }, [isAdminUser, isSpecialUser]);

  const filteredMessages = useMemo(() => {
    if (!Array.isArray(typedMessages)) return [];
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return typedMessages;
    
    const query = searchQuery.toLowerCase().trim();
    return typedMessages.filter(message => {
      const contentMatch = message.content.toLowerCase().includes(query);
      
      let nameMatch = false;
      if (!message.is_anonymous && message.user) {
        const displayName = getDisplayName(message.user, false);
        if (displayName) {
          nameMatch = displayName.toLowerCase().includes(query);
        }
        if (message.user.email) {
          nameMatch = nameMatch || message.user.email.toLowerCase().includes(query);
        }
      }
      
      return contentMatch || nameMatch;
    });
  }, [typedMessages, searchQuery, getDisplayName]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const highlightText = useCallback((text: string, query: string) => {
    if (!query.trim() || query.trim().length < 2) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <span key={index} className="bg-yellow-400/30 text-yellow-200 rounded px-1">
          {part}
        </span>
      ) : part
    );
  }, []);

  const scrollToMessage = useCallback((messageId: string) => {
    const messageElement = messageRefs.current.get(messageId);
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      messageElement.classList.add('highlight-message');
      setTimeout(() => {
        messageElement.classList.remove('highlight-message');
      }, 2000);
    }
  }, []);

  const handleSetReply = useCallback((message: any) => {
    setReplyTo(message.id);
    setReplyToMessage(message);
    setSwipingMessageId(null);
    setSwipeOffset(0);
  }, []);

  const ReplyQuote = ({ replyToId }: { replyToId: string }) => {
    if (!Array.isArray(typedMessages)) return null;
    const replyMessage = typedMessages.find(m => m.id === replyToId);
    if (!replyMessage) return null;

    return (
      <div className="mb-2 p-2 border-l-2 border-white/20 text-sm text-white/60">
        <div className="flex items-center gap-2 mb-1">
          {(isAdminUser(replyMessage.user) || isSpecialUser(replyMessage.user)) ? (
            <UserRoleBadgeWrapper userId={replyMessage.user_id} />
          ) : (
            getDisplayName(replyMessage.user, replyMessage.is_anonymous) && (
              <span className="font-medium">
                {getDisplayName(replyMessage.user, replyMessage.is_anonymous)}
              </span>
            )
          )}
        </div>
        <p className="line-clamp-2">{replyMessage.content}</p>
      </div>
    );
  };

  const ReplyIcon = ({ message }: { message: any }) => {
    return (
      <div 
        className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => {
          e.stopPropagation();
          handleSetReply(message);
        }}
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-white/70 hover:text-white hover:bg-white/10"
        >
          <MessageCircle className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const handleTouchStart = useCallback((e: React.TouchEvent, messageId: string) => {
    const touch = e.touches[0];
    touchStart.current = touch.clientX;
    setSwipingMessageId(messageId);
    setSwipeOffset(0);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent, message: any) => {
    if (!touchStart.current) return;
    
    const touch = e.touches[0];
    const diff = touch.clientX - touchStart.current;
    
    const canSwipeRight = !message.is_anonymous;
    const canSwipeLeft = message.user_id === user?.id;
    
    if ((diff > 0 && canSwipeRight) || (diff < 0 && canSwipeLeft)) {
      const resistance = 0.7 - (Math.abs(diff) / 500);
      const maxSwipe = 70;
      const resistedDiff = Math.min(Math.abs(diff) * resistance, maxSwipe) * (diff > 0 ? 1 : -1);
      
      const messageElement = messageRefs.current.get(message.id);
      if (messageElement) {
        messageElement.style.transform = `translateX(${resistedDiff}px)`;
        messageElement.style.transition = 'none';
      }
      setSwipeOffset(resistedDiff);
    }
  }, [user?.id]);

  const handleTouchEnd = useCallback((message: any) => {
    const threshold = 35;
    const messageElement = messageRefs.current.get(message.id);
    
    if (!messageElement) return;

    if (Math.abs(swipeOffset) > threshold) {
      messageElement.style.transition = 'transform 0.2s cubic-bezier(0.4, 0.0, 0.2, 1)';
      messageElement.style.transform = 'translateX(0)';
      
      if (swipeOffset > 0) {
        setReplyTo(message.id);
        setReplyToMessage(message);
      } else {
        setDeleteConfirmMessageId(message.id);
      }
    } else {
      messageElement.style.transition = 'transform 0.2s cubic-bezier(0.4, 0.0, 0.2, 1)';
      messageElement.style.transform = 'translateX(0)';
    }

    touchStart.current = null;
    setSwipingMessageId(null);
    setSwipeOffset(0);
  }, [swipeOffset]);

  const DeleteConfirm = ({ messageId }: { messageId: string }) => {
    return (
      <div 
        className="absolute top-0 right-0 bottom-0 left-0 flex items-center justify-center bg-black/40 rounded-2xl backdrop-blur-sm z-10 delete-confirm-enter delete-confirm-enter-active"
        style={{
          willChange: 'transform, opacity'
        }}
      >
        <div className="flex items-center gap-3 px-4 py-2 bg-card/90 backdrop-blur-xl rounded-xl border border-border/40 shadow-lg">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              const element = e.currentTarget.parentElement?.parentElement;
              if (element) {
                element.classList.remove('delete-confirm-enter-active');
                element.classList.add('delete-confirm-exit-active');
                setTimeout(() => {
                  setDeleteConfirmMessageId(null);
                }, 150);
              }
            }}
            className="text-white/90 hover:text-white hover:bg-white/10"
          >
            {t('cancel')}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={async (e) => {
              e.stopPropagation();
              const element = e.currentTarget.parentElement?.parentElement;
              if (element) {
                element.classList.remove('delete-confirm-enter-active');
                element.classList.add('delete-confirm-exit-active');
                setTimeout(async () => {
                  try {
                    await handleDeleteMessage(messageId);
                    setDeleteConfirmMessageId(null);
                  } catch (error) {
                    console.error('Error deleting message:', error);
                  }
                }, 150);
              }
            }}
            className="bg-danger hover:bg-danger/90 text-white/90 hover:text-white"
          >
            {t('delete')}
          </Button>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="h-full flex flex-col bg-dark">
        <div className="flex items-center gap-3 p-4 bg-card/90 backdrop-blur-sm border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8 text-white hover:bg-dark-light"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <MessageCircle className="h-5 w-5 text-danger" />
          <h1 className="text-lg font-semibold truncate text-white">{threadTitle}</h1>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-400">{t('loading')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-dark relative">
      <div className="fixed top-4 left-0 right-0 px-2 sm:px-4 z-50">
        <div className="bg-card/85 backdrop-blur-xl border border-border/40 rounded-[24px] shadow-[0_15px_40px_rgba(0,0,0,0.5)] transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          <div className="flex items-center gap-3 p-4 pb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
              className="h-8 w-8 text-white hover:bg-white/10 rounded-full transition-all duration-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <MessageCircle className="h-5 w-5 text-danger" />
            <h1 className="text-lg font-semibold truncate text-white flex-1">{threadTitle}</h1>
          </div>
          
          <div className="px-4 pb-4">
            <div className="relative flex items-center">
              {/* Кнопка-иконка поиска */}
              <button
                type="button"
                onClick={() => setIsSearchOpen((v) => !v)}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-0.5 text-white/70 hover:text-white focus:outline-none"
                tabIndex={-1}
                aria-label="Поиск"
              >
                <Search className="h-5 w-5" />
              </button>
              <MUIInput
                textType="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchInChat')}
                className={`bg-white/10 backdrop-blur-sm border-white/20 rounded-[16px] text-white placeholder-white focus:border-danger/50 focus:ring-danger/20 transition-all duration-300 px-4 py-2 pl-14 pr-10
                  ${isSearchOpen ? 'w-full max-w-[400px]' : 'w-32 max-w-[8rem] cursor-pointer'}
                `}
                onFocus={() => setIsSearchOpen(true)}
                onBlur={() => searchQuery === '' && setIsSearchOpen(false)}
                style={{ minWidth: 0 }}
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearSearch}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 text-white/50 hover:text-white hover:bg-white/10 rounded-full"
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4">
        <div className="fixed bottom-28 left-0 right-0 px-2 sm:px-4 top-40 z-40">
          <div className="h-full bg-card/85 backdrop-blur-xl border border-border/40 rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all duration-300 hover:shadow-[0_25px_60px_rgba(0,0,0,0.7)] flex flex-col overflow-hidden">
            
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent hover:scrollbar-thumb-white/30">
              {!Array.isArray(messages) || messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-gray-400">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">{t('noMessages')}</p>
            </div>
          </div>
              ) : filteredMessages.length === 0 && searchQuery.trim().length >= 2 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">{t('noSearchResults')}</p>
                    <p className="text-xs mt-1">{t('tryDifferentKeywords')}</p>
            </div>
          </div>
        ) : (
                <div className="space-y-4 pb-4">
                    {filteredMessages.map((message) => {
            const isOwnMessage = message.user_id === user?.id;
                      const isBeingSwiped = message.id === swipingMessageId;
                      const displayName = getDisplayName(message.user, message.is_anonymous);
            
            return (
                        <div 
                          key={message.id}
                          ref={el => el && messageRefs.current.set(message.id, el)}
                          className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} relative`}
                        >
                          <div 
                            className={`flex items-start gap-3 max-w-[80%] ${isOwnMessage ? 'flex-row-reverse' : ''} message-container relative`}
                            style={{
                              transform: isBeingSwiped ? `translateX(${swipeOffset}px)` : 'none'
                            }}
                            onTouchStart={(e) => handleTouchStart(e, message.id)}
                            onTouchMove={(e) => handleTouchMove(e, message)}
                            onTouchEnd={() => handleTouchEnd(message)}
                          >
                  <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                              {userAvatars.has(message.user_id) ? (
                      <img
                        src={userAvatars.get(message.user_id)}
                                  alt="avatar"
                        className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className={`w-full h-full flex items-center justify-center text-white ${getAvatarColor(message.user_id)}`}>
                                  {message.user?.email && getInitials(message.user?.full_name || '', message.user.email)}
                    </div>
                              )}
                  </div>

                  <div className="flex flex-col">
                              <div className="flex items-center gap-2 mb-1">
                            {(isAdminUser(message.user) || isSpecialUser(message.user)) && (
                                  <UserRoleBadgeWrapper userId={message.user_id} />
                                )}
                                {displayName && (
                                  <span className="text-sm font-medium text-white/70">
                                    {displayName}
                              </span>
                            )}
                                <span className="text-xs text-white/40">
                        {formatTimeAMPM(new Date(message.created_at))}
                      </span>
                    </div>

                    <div className="relative group">
                      <div className={`relative p-3 rounded-2xl shadow-sm ${getMessageStyle(message.user, isOwnMessage)}`}>
                                  {message.reply_to && <ReplyQuote replyTo={message.reply_to} />}

                        <p className="text-sm leading-relaxed whitespace-pre-wrap pr-6">
                                    {highlightText(message.content, searchQuery)}
                                  </p>

                                  <ReplyIcon message={message} />
                                </div>
                              </div>
                            </div>
                      </div>
                      
                          {deleteConfirmMessageId === message.id && (
                            <DeleteConfirm messageId={message.id} />
                          )}
                        </div>
                      );
                    })}
                </div>
        )}
        <div ref={messagesEndRef} />
      </div>

            <form onSubmit={handleSendMessage} className="flex-shrink-0 border-t border-white/10 bg-black/20 backdrop-blur-sm">
              {replyToMessage && (
                <div className="px-5 pt-3 pb-2">
                  <div className="flex items-center justify-between bg-white/5 rounded-lg p-2">
                    <div className="flex-1">
                      <div className="text-xs text-gray-400">
                        {t('replyingTo')} {replyToMessage.is_anonymous 
                          ? t('anonymously')
                          : getDisplayName(replyToMessage.user, replyToMessage.is_anonymous)}
                      </div>
                      <div className="text-sm text-white/70 truncate">
                        {replyToMessage.content}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.preventDefault();
                        setReplyTo(null);
                        setReplyToMessage(null);
                      }}
                      className="h-6 w-6 text-gray-400 hover:text-white hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 px-5 pt-3 pb-2">
            <Checkbox
              id="anonymous"
              checked={isAnonymous}
                  onCheckedChange={(checkedState) => setIsAnonymous(Boolean(checkedState))}
                  className="border-border data-[state=checked]:bg-danger data-[state=checked]:border-danger"
            />
                <label htmlFor="anonymous" className="text-xs text-gray-400 cursor-pointer select-none">
              {t('sendAnonymously')}
            </label>
          </div>
          
              <div className="flex items-center gap-3 px-5 pb-4">
                <div className="flex-1 relative">
            <MUIInput
              textType="message"
              value={inputNewMessage}
              onChange={(e) => setInputNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={t('writeMessage')}
                    className="w-full bg-white/10 backdrop-blur-sm border-white/20 rounded-[18px] text-white placeholder-white/50 focus:border-danger/50 focus:ring-danger/20 transition-all duration-200 px-4 py-3 pr-12"
            />
                </div>
            <Button
                  type="submit"
              disabled={!newMessage.trim()}
                  className="bg-danger/90 hover:bg-danger backdrop-blur-sm text-white h-9 w-9 rounded-full flex-shrink-0 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            >
              <Send className="h-4 w-4" />
            </Button>
              </div>
            </form>
            
          </div>
        </div>
      </div>

      <style jsx global>{`
        .message-container {
          transform: translateZ(0);
          -webkit-backface-visibility: hidden;
          backface-visibility: hidden;
          touch-action: pan-y pinch-zoom;
          will-change: transform;
        }
        
        .message-gradient-master {
          background-image: linear-gradient(135deg, rgba(239, 68, 68, 0.9), rgba(220, 38, 38, 0.9), rgba(185, 28, 28, 0.9));
        }
        
        .message-gradient-admin {
          background-image: linear-gradient(135deg, rgba(168, 85, 247, 0.9), rgba(147, 51, 234, 0.9), rgba(126, 34, 206, 0.9));
        }
        
        .message-gradient-own {
          background-image: linear-gradient(135deg, rgba(59, 130, 246, 0.9), rgba(37, 99, 235, 0.9));
        }
        
        .message-gradient-other {
          background-image: linear-gradient(135deg, rgba(55, 65, 81, 0.5), rgba(31, 41, 55, 0.5));
          backdrop-filter: blur(8px);
        }
      `}</style>
    </div>
  );
};

