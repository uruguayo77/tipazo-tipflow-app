import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { OptimizedTextarea as Textarea } from '@/components/ui/optimized-textarea';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Heart, MessageCircle, User, Clock, ChevronDown, Image as ImageIcon } from 'lucide-react';
import UserProfileCard from '../UserProfileCard';

// Иконка для просмотров
const ViewsIcon = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="30" 
    height="40" 
    viewBox="0 0 24 24" 
    className={className}
  >
    <g clipPath="url(#clip0_4418_8842)">
      <path 
        d="M22 22.75H5C2.93 22.75 1.25 21.07 1.25 19V2C1.25 1.59 1.59 1.25 2 1.25C2.41 1.25 2.75 1.59 2.75 2V19C2.75 20.24 3.76 21.25 5 21.25H22C22.41 21.25 22.75 21.59 22.75 22C22.75 22.41 22.41 22.75 22 22.75Z" 
        fill="currentColor"
      />
      <path 
        d="M5.00007 17.7498C4.83007 17.7498 4.65007 17.6898 4.51007 17.5698C4.20007 17.2998 4.16007 16.8298 4.43007 16.5098L9.02007 11.1498C9.52007 10.5698 10.2401 10.2198 11.0001 10.1898C11.7601 10.1698 12.5101 10.4498 13.0501 10.9898L14.0001 11.9398C14.2501 12.1898 14.5701 12.3098 14.9301 12.3098C15.2801 12.2998 15.6001 12.1398 15.8301 11.8698L20.4201 6.50982C20.6901 6.19982 21.1601 6.15982 21.4801 6.42982C21.7901 6.69982 21.8301 7.16982 21.5601 7.48982L16.9701 12.8498C16.4701 13.4298 15.7501 13.7798 14.9901 13.8098C14.2201 13.8298 13.4801 13.5498 12.9401 13.0098L12.0001 12.0598C11.7501 11.8098 11.4201 11.6798 11.0701 11.6898C10.7201 11.6998 10.4001 11.8598 10.1701 12.1298L5.58007 17.4898C5.42007 17.6598 5.21007 17.7498 5.00007 17.7498Z" 
        fill="currentColor"
      />
    </g>
    <defs>
      <clipPath id="clip0_4418_8842">
        <rect width="24" height="24" fill="white"/>
      </clipPath>
    </defs>
  </svg>
);

// Иконка для удаления
const DeleteIcon = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="16" 
    height="16" 
    viewBox="0 0 24 24" 
    fill="none"
    className={className}
  >
    <g clipPath="url(#clip0_4418_3673)">
      <path 
        d="M2 13.05V15C2 20 4 22 9 22H15C20 22 22 20 22 15V9C22 4 20 2 15 2H9C4 2 2 4 2 9" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <path 
        d="M17.9001 9.04875C15.7201 8.82875 13.5201 8.71875 11.3301 8.71875C10.0301 8.71875 8.73009 8.78875 7.44009 8.91875L6.1001 9.04875" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <path 
        d="M9.70996 8.38945L9.84996 7.52945C9.94996 6.90945 10.03 6.43945 11.14 6.43945H12.86C13.97 6.43945 14.0499 6.92945 14.1499 7.52945L14.2899 8.37946" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <path 
        d="M16.49 9.12891L16.06 15.7289C15.99 16.7589 15.93 17.5589 14.1 17.5589H9.89C8.06 17.5589 7.99999 16.7589 7.92999 15.7289L7.5 9.12891" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
    </g>
    <defs>
      <clipPath id="clip0_4418_3673">
        <rect width="24" height="24" fill="white"/>
      </clipPath>
    </defs>
  </svg>
);
import { UserRoleBadgeWrapper } from '../UserRoleBadgeWrapper';
import ImageUploader from './ImageUploader';
import ImageGallery from './ImageGallery';
import { useUserRole } from '@/hooks/useUserRole';

interface PostImage {
  id: string;
  image_url: string;
  alt_text?: string;
  image_order: number;
}

interface SocialPost {
  id: string;
  title: string | null;
  content: string;
  category: string;
  is_anonymous: boolean;
  like_count: number;
  comment_count: number;
  view_count: number;
  image_count: number;
  created_at: string;
  user_id: string;
  profiles?: {
    full_name: string | null;
    username: string | null;
    avatar_url: string | null;
  };
  images?: PostImage[];
}

interface SocialFeedProps {
  className?: string;
}

export const SocialFeed: React.FC<SocialFeedProps> = ({ className }) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // State for post detail view
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  const [showAllComments, setShowAllComments] = useState(false);
  
  // States for likes
  const [userPostLikes, setUserPostLikes] = useState<Set<string>>(new Set());
  const [userCommentLikes, setUserCommentLikes] = useState<Set<string>>(new Set());
  
  // States for user profile card
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isProfileCardOpen, setIsProfileCardOpen] = useState(false);
  const [likingInProgress, setLikingInProgress] = useState<Set<string>>(new Set());
  
  // State for deletion
  const [deletingInProgress, setDeletingInProgress] = useState<Set<string>>(new Set());
  
  // States for replies
  const [replyingToComment, setReplyingToComment] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isPostingReply, setIsPostingReply] = useState(false);
  const [showRepliesFor, setShowRepliesFor] = useState<Set<string>>(new Set());
  
  // Form state
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState('discussion');
  const [isAnonymous] = useState(false); // Убрали возможность анонимной публикации
  const [postImages, setPostImages] = useState<any[]>([]);

  // Временное решение для переводов
  const getText = (enText: string, esText: string) => {
    return language === 'es' ? esText : enText;
  };

  // Загрузка постов из базы данных
  const loadPosts = async () => {
    try {
      setIsLoading(true);
      const { data: postsData, error } = await supabase
        .from('social_feed_posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Получаем данные профилей отдельно
      const userIds = [...new Set(postsData?.map(post => post.user_id) || [])];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .in('id', userIds);

      // Получаем изображения для всех постов
      const postIds = postsData?.map(post => post.id) || [];
      const { data: imagesData } = await supabase
        .from('social_feed_post_images')
        .select('*')
        .in('post_id', postIds)
        .order('image_order', { ascending: true });

      // Объединяем данные постов с профилями и изображениями
      const postsWithProfilesAndImages = postsData?.map(post => ({
        ...post,
        profiles: profilesData?.find(profile => profile.id === post.user_id) || null,
        images: imagesData?.filter(image => image.post_id === post.id) || []
      })) || [];

      console.log('Posts loaded with profiles and images:', postsWithProfilesAndImages);
      setPosts(postsWithProfilesAndImages);
    } catch (error) {
      console.error('Error loading posts:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to load posts', 'Error al cargar las publicaciones'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Загружаем посты при mount
  useEffect(() => {
    loadPosts();
    loadCurrentUserProfile();
    if (user) {
      loadUserLikes();
    }
  }, [user]);

  // Загрузка профиля текущего пользователя
  const loadCurrentUserProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      setCurrentUserProfile(data);
    } catch (error) {
      console.error('Error loading current user profile:', error);
    }
  };

  // Загрузка лайков пользователя
  const loadUserLikes = async () => {
    if (!user) return;
    
    try {
      // Загружаем лайки постов
      const { data: postLikes, error: postLikesError } = await supabase
        .from('social_feed_likes')
        .select('post_id')
        .eq('user_id', user.id);

      if (postLikesError) throw postLikesError;

      // Загружаем лайки комментариев
      const { data: commentLikes, error: commentLikesError } = await supabase
        .from('social_feed_comment_likes')
        .select('comment_id')
        .eq('user_id', user.id);

      if (commentLikesError) throw commentLikesError;

      setUserPostLikes(new Set(postLikes?.map(like => like.post_id) || []));
      setUserCommentLikes(new Set(commentLikes?.map(like => like.comment_id) || []));
    } catch (error) {
      console.error('Error loading user likes:', error);
    }
  };

  // Лайк/анлайк поста
  const togglePostLike = async (postId: string) => {
    if (!user || likingInProgress.has(postId)) return;

    const isCurrentlyLiked = userPostLikes.has(postId);
    
    // Оптимистичное обновление UI
    setLikingInProgress(prev => new Set([...prev, postId]));
    
    if (isCurrentlyLiked) {
      setUserPostLikes(prev => {
        const newSet = new Set(prev);
        newSet.delete(postId);
        return newSet;
      });
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, like_count: Math.max(0, post.like_count - 1) }
          : post
      ));
    } else {
      setUserPostLikes(prev => new Set([...prev, postId]));
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, like_count: post.like_count + 1 }
          : post
      ));
    }

    try {
      if (isCurrentlyLiked) {
        // Убираем лайк
        const { error } = await supabase
          .from('social_feed_likes')
          .delete()
          .eq('user_id', user.id)
          .eq('post_id', postId);

        if (error) throw error;
      } else {
        // Добавляем лайк
        const { error } = await supabase
          .from('social_feed_likes')
          .insert({
            user_id: user.id,
            post_id: postId
          });

        if (error) throw error;
      }
    } catch (error) {
      console.error('Error toggling post like:', error);
      
      // Откатываем изменения в случае ошибки
      if (isCurrentlyLiked) {
        setUserPostLikes(prev => new Set([...prev, postId]));
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { ...post, like_count: post.like_count + 1 }
            : post
        ));
      } else {
        setUserPostLikes(prev => {
          const newSet = new Set(prev);
          newSet.delete(postId);
          return newSet;
        });
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { ...post, like_count: Math.max(0, post.like_count - 1) }
            : post
        ));
      }
      
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to update like', 'Error al actualizar el me gusta'),
        variant: 'destructive',
      });
    } finally {
      setLikingInProgress(prev => {
        const newSet = new Set(prev);
        newSet.delete(postId);
        return newSet;
      });
    }
  };

  // Лайк/анлайк комментария
  const toggleCommentLike = async (commentId: string) => {
    if (!user || likingInProgress.has(commentId)) return;

    const isCurrentlyLiked = userCommentLikes.has(commentId);
    
    // Оптимистичное обновление UI
    setLikingInProgress(prev => new Set([...prev, commentId]));
    
    if (isCurrentlyLiked) {
      setUserCommentLikes(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
      setComments(prev => prev.map(comment => 
        comment.id === commentId 
          ? { ...comment, like_count: Math.max(0, comment.like_count - 1) }
          : comment
      ));
    } else {
      setUserCommentLikes(prev => new Set([...prev, commentId]));
      setComments(prev => prev.map(comment => 
        comment.id === commentId 
          ? { ...comment, like_count: comment.like_count + 1 }
          : comment
      ));
    }

    try {
      if (isCurrentlyLiked) {
        // Убираем лайк
        const { error } = await supabase
          .from('social_feed_comment_likes')
          .delete()
          .eq('user_id', user.id)
          .eq('comment_id', commentId);

        if (error) throw error;
      } else {
        // Добавляем лайк
        const { error } = await supabase
          .from('social_feed_comment_likes')
          .insert({
            user_id: user.id,
            comment_id: commentId
          });

        if (error) throw error;
      }
    } catch (error) {
      console.error('Error toggling comment like:', error);
      
      // Откатываем изменения в случае ошибки
      if (isCurrentlyLiked) {
        setUserCommentLikes(prev => new Set([...prev, commentId]));
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, like_count: comment.like_count + 1 }
            : comment
        ));
      } else {
        setUserCommentLikes(prev => {
          const newSet = new Set(prev);
          newSet.delete(commentId);
          return newSet;
        });
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, like_count: Math.max(0, comment.like_count - 1) }
            : comment
        ));
      }
      
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to update like', 'Error al actualizar el me gusta'),
        variant: 'destructive',
      });
    } finally {
      setLikingInProgress(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  // Удаление поста (только для админов)
  const deletePost = async (postId: string) => {
    if (!user || !isAdmin() || deletingInProgress.has(postId)) return;

    const confirmDelete = window.confirm(
      getText(
        'Are you sure you want to delete this post? This action cannot be undone.',
        '¿Estás seguro de que quieres eliminar esta publicación? Esta acción no se puede deshacer.'
      )
    );

    if (!confirmDelete) return;

    setDeletingInProgress(prev => new Set([...prev, postId]));

    try {
      // Сначала удаляем связанные данные
      await Promise.all([
        // Удаляем лайки
        supabase.from('social_feed_likes').delete().eq('post_id', postId),
        // Удаляем лайки комментариев
        supabase.from('social_feed_comment_likes').delete().in('comment_id', 
          comments.filter(c => c.post_id === postId).map(c => c.id)
        ),
        // Удаляем комментарии
        supabase.from('social_feed_comments').delete().eq('post_id', postId),
        // Удаляем изображения
        supabase.from('social_feed_post_images').delete().eq('post_id', postId),
        // Удаляем просмотры
        supabase.from('social_feed_views').delete().eq('post_id', postId)
      ]);

      // Удаляем сам пост
      const { error } = await supabase
        .from('social_feed_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      // Обновляем локальное состояние
      setPosts(prev => prev.filter(post => post.id !== postId));
      
      // Закрываем модальное окно если удаляемый пост был открыт
      if (selectedPost?.id === postId) {
        setShowPostDetail(false);
        setSelectedPost(null);
      }

      toast({
        title: getText('Success', 'Éxito'),
        description: getText('Post deleted successfully', 'Publicación eliminada exitosamente'),
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to delete post', 'Error al eliminar la publicación'),
        variant: 'destructive',
      });
    } finally {
      setDeletingInProgress(prev => {
        const newSet = new Set(prev);
        newSet.delete(postId);
        return newSet;
      });
    }
  };

  // Обработка ответа на комментарий
  const handleReplyToComment = async (parentCommentId: string) => {
    if (!user || !selectedPost || !replyContent.trim()) {
      toast({
        title: getText('Error', 'Error'),
        description: getText('Please enter your reply', 'Por favor ingresa tu respuesta'),
        variant: 'destructive',
      });
      return;
    }

    setIsPostingReply(true);
    try {
      const { data, error } = await supabase
        .from('social_feed_comments')
        .insert({
          post_id: selectedPost.id,
          user_id: user.id,
          content: replyContent.trim(),
          parent_comment_id: parentCommentId, // Ответ на комментарий
          is_anonymous: false
        })
        .select('*')
        .single();

      if (error) throw error;

      toast({
        title: getText('Success', 'Éxito'),
        description: getText('Reply posted successfully!', '¡Respuesta publicada exitosamente!'),
      });

      // Очищаем форму ответа
      setReplyContent('');
      setReplyingToComment(null);
      
      // Перезагружаем комментарии
      await loadComments(selectedPost.id);
      
    } catch (error) {
      console.error('Error posting reply:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to post reply', 'Error al publicar la respuesta'),
        variant: 'destructive',
      });
    } finally {
      setIsPostingReply(false);
    }
  };

  // Начать ответ на комментарий
  const startReplyToComment = (commentId: string) => {
    setReplyingToComment(commentId);
    setReplyContent('');
  };

  // Отменить ответ
  const cancelReply = () => {
    setReplyingToComment(null);
    setReplyContent('');
  };

  // Переключение показа ответов для комментария
  const toggleRepliesVisibility = (commentId: string) => {
    setShowRepliesFor(prev => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  // Получение ответов для конкретного комментария
  const getRepliesForComment = (commentId: string) => {
    return comments.filter(comment => comment.parent_comment_id === commentId);
  };

  // Получение количества ответов для комментария
  const getReplyCount = (commentId: string) => {
    return comments.filter(comment => comment.parent_comment_id === commentId).length;
  };

  // Получение основных комментариев (без ответов)
  const getMainComments = () => {
    return comments.filter(comment => !comment.parent_comment_id);
  };

  // Функция для загрузки изображений в Supabase Storage
  const uploadPostImages = async (postId: string, images: any[]) => {
    const uploadedImages = [];
    
    for (let i = 0; i < images.length; i++) {
      const image = images[i];
      if (!image.file && !image.preview.startsWith('data:')) continue;

      try {
        let imageData;
        let fileName;

        if (image.file) {
          // Обычный файл
          imageData = image.file;
          fileName = `${postId}_${i + 1}_${Date.now()}.${image.file.type.split('/')[1]}`;
        } else {
          // Data URL (из камеры)
          const response = await fetch(image.preview);
          const blob = await response.blob();
          imageData = blob;
          fileName = `${postId}_${i + 1}_${Date.now()}.jpg`;
        }

        // Загружаем изображение в Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('social-feed-images')
          .upload(fileName, imageData, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          continue;
        }

        // Получаем публичный URL
        const { data: urlData } = supabase.storage
          .from('social-feed-images')
          .getPublicUrl(fileName);

        // Сохраняем информацию об изображении в базе
        const { data: imageRecord, error: dbError } = await supabase
          .from('social_feed_post_images')
          .insert({
            post_id: postId,
            image_url: urlData.publicUrl,
            image_order: i + 1,
            alt_text: `Image ${i + 1}`
          })
          .select()
          .single();

        if (dbError) {
          console.error('DB error:', dbError);
          continue;
        }

        uploadedImages.push(imageRecord);
      } catch (error) {
        console.error('Error uploading image:', error);
      }
    }

    return uploadedImages;
  };

  const handleCreatePost = async () => {
    if (!user) {
      toast({
        title: getText('Error', 'Error'),
        description: getText('You must be logged in to create a post', 'Debes estar conectado para crear una publicación'),
        variant: 'destructive',
      });
      return;
    }

    if (!postContent.trim()) {
      toast({
        title: getText('Error', 'Error'),
        description: getText('Please enter content for your post', 'Por favor ingresa contenido para tu publicación'),
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      // Создаем пост
      const { data, error } = await supabase
        .from('social_feed_posts')
        .insert({
          user_id: user.id,
          title: postTitle.trim() || null,
          content: postContent.trim(),
          category: postCategory,
          is_anonymous: isAnonymous,
          location: null
        })
        .select('*')
        .single();

      if (error) throw error;

      // Загружаем изображения если есть
      let uploadedImages = [];
      if (postImages.length > 0) {
        uploadedImages = await uploadPostImages(data.id, postImages);
      }

      toast({
        title: getText('Success', 'Éxito'),
        description: getText('Your post has been created!', '¡Tu publicación ha sido creada!'),
      });

      // Получаем данные профиля для нового поста
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .eq('id', user.id)
        .single();

      // Оптимистичное обновление UI - добавляем новый пост в начало списка
      if (data) {
        const newPostWithProfile = {
          ...data,
          image_count: uploadedImages.length,
          images: uploadedImages,
          profiles: profileData || null
        };
        setPosts(prevPosts => [newPostWithProfile, ...prevPosts]);
        
        // Обновляем лайки после добавления нового поста
        if (user) {
          await loadUserLikes();
        }
      }

      // Reset form
      setPostTitle('');
      setPostContent('');
      setPostCategory('discussion');
      setPostImages([]);
      setShowCreatePost(false);
      
    } catch (error) {
      console.error('Error creating post:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to create post', 'Error al crear la publicación'),
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const categories = [
    { id: 'all', label: getText('All', 'Todos'), color: 'bg-gray-500' },
    { id: 'safety_alert', label: getText('Safety', 'Seguridad'), color: 'bg-red-500' },
    { id: 'observation', label: getText('Observation', 'Observación'), color: 'bg-blue-500' },
    { id: 'question', label: getText('Question', 'Pregunta'), color: 'bg-yellow-500' },
    { id: 'discussion', label: getText('Discussion', 'Discusión'), color: 'bg-green-500' }
  ];

  const getCategoryColor = (category: string) => {
    const categoryInfo = categories.find(c => c.id === category);
    return categoryInfo?.color || 'bg-gray-500';
  };

  const getCategoryLabel = (category: string) => {
    const categoryInfo = categories.find(c => c.id === category);
    return categoryInfo?.label || category;
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return getText('Just now', 'Ahora mismo');
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return language === 'es' ? `hace ${minutes}m` : `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return language === 'es' ? `hace ${hours}h` : `${hours}h ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return language === 'es' ? `hace ${days}d` : `${days}d ago`;
    }
  };

  const getDisplayName = (post: SocialPost) => {
    if (post.is_anonymous) {
      return getText('Anonymous', 'Anónimo');
    }
    const username = post.profiles?.username;
    return username ? `@${username}` : getText('Unknown User', 'Usuario Desconocido');
  };

  const getUserAvatar = (post: SocialPost) => {
    if (post.is_anonymous) {
      return null; // Анонимные посты без аватарки
    }
    return post.profiles?.avatar_url;
  };

  const getUserInitials = (post: SocialPost) => {
    if (post.is_anonymous) {
      return '?';
    }
    const username = post.profiles?.username;
    if (username) {
      return username.charAt(0).toUpperCase();
    }
    return 'U';
  };

  // Открытие профиля пользователя
  const handleViewProfile = (userId: string) => {
    setSelectedUserId(userId);
    setIsProfileCardOpen(true);
  };

  // Открытие детального просмотра поста
  const openPostDetail = async (post: SocialPost) => {
    setSelectedPost(post);
    setShowPostDetail(true);
    setShowAllComments(false); // Reset comments view state
    
    // Добавляем просмотр для авторизованного пользователя
    if (user) {
      await incrementPostView(post.id);
    }
    
    await loadComments(post.id);
    // Загружаем лайки для комментариев после загрузки комментариев
    if (user) {
      await loadUserLikes();
    }
  };

  // Функция увеличения просмотра поста (уникальная на пользователя)
  const incrementPostView = async (postId: string) => {
    if (!user) {
      console.log('No user for view increment');
      return;
    }
    
    console.log('Attempting to increment view for post:', postId, 'user:', user.id);
    
    try {
      // Сначала проверим, есть ли уже просмотр этого пользователя
      const { data: existingView, error: checkError } = await supabase
        .from('social_feed_views')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking existing view:', checkError);
        return;
      }

      if (existingView) {
        console.log('View already exists for this user and post');
        return;
      }

      console.log('No existing view found, inserting new view...');
      
      // Попытка добавить просмотр
      const { data, error } = await supabase
        .from('social_feed_views')
        .insert({
          post_id: postId,
          user_id: user.id,
          viewed_at: new Date().toISOString()
        })
        .select();

      if (error) {
        console.error('Error inserting view:', error);
        return;
      }

      console.log('View inserted successfully:', data);
      
      // Триггеры автоматически обновят view_count в базе данных
      // При следующей загрузке постов счетчик будет актуальным
      console.log('View recorded, trigger will update count automatically');
      
    } catch (error) {
      console.error('Unexpected error in incrementPostView:', error);
    }
  };

  // Загрузка комментариев для поста
  const loadComments = async (postId: string) => {
    try {
      setIsLoadingComments(true);
      console.log('Loading comments for post:', postId);
      
      // Прямой запрос к таблице комментариев с JOIN к profiles
      const { data, error } = await supabase
        .from('social_feed_comments')
        .select(`
          *,
          profiles:user_id(id, username, avatar_url, full_name)
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading comments:', error);
        // Попробуем без JOIN если есть проблемы с relationships
        const { data: commentsData, error: commentsError } = await supabase
          .from('social_feed_comments')
          .select('*')
          .eq('post_id', postId)
          .order('created_at', { ascending: true });

        if (commentsError) {
          console.error('Error loading comments (simple):', commentsError);
          setComments([]);
        } else {
          // Получаем профили отдельно
          const userIds = [...new Set(commentsData?.map(comment => comment.user_id) || [])];
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, username, avatar_url, full_name')
            .in('id', userIds);

          // Объединяем данные
          const commentsWithProfiles = commentsData?.map(comment => ({
            ...comment,
            user_username: profilesData?.find(p => p.id === comment.user_id)?.username || null,
            user_avatar_url: profilesData?.find(p => p.id === comment.user_id)?.avatar_url || null,
            user_full_name: profilesData?.find(p => p.id === comment.user_id)?.full_name || null
          })) || [];

          console.log('Comments loaded (fallback):', commentsWithProfiles);
          setComments(commentsWithProfiles);
        }
      } else {
        // Преобразуем данные в нужный формат
        const formattedComments = data?.map(comment => ({
          ...comment,
          user_username: comment.profiles?.username || null,
          user_avatar_url: comment.profiles?.avatar_url || null,
          user_full_name: comment.profiles?.full_name || null
        })) || [];
        
        console.log('Comments loaded (JOIN):', formattedComments);
        setComments(formattedComments);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
      setComments([]);
    } finally {
      setIsLoadingComments(false);
    }
  };

  // Добавление комментария
  const handleAddComment = async () => {
    if (!user || !selectedPost || !newComment.trim()) return;

    try {
      setIsPostingComment(true);
      
      // Добавляем комментарий в базу данных
      const { data, error } = await supabase
        .from('social_feed_comments')
        .insert({
          post_id: selectedPost.id,
          user_id: user.id,
          content: newComment.trim(),
          is_anonymous: false // Пока комментарии не анонимные
        })
        .select('*')
        .single();

      if (error) throw error;
      
      toast({
        title: getText('Success', 'Éxito'),
        description: getText('Comment added!', '¡Comentario añадido!'),
      });

      setNewComment('');
      
      // Принудительно перезагружаем комментарии
      setTimeout(() => {
        loadComments(selectedPost.id);
      }, 500);
      
      // Обновляем счетчик комментариев в постах
      setPosts(prevPosts => 
        prevPosts.map(p => 
          p.id === selectedPost.id 
            ? { ...p, comment_count: p.comment_count + 1 }
            : p
        )
      );
      
      // Обновляем выбранный пост
      if (selectedPost) {
        setSelectedPost(prev => prev ? { ...prev, comment_count: prev.comment_count + 1 } : null);
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to add comment', 'Error al añadir comentario'),
        variant: 'destructive',
      });
    } finally {
      setIsPostingComment(false);
    }
  };

  // Фильтрация постов по категории
  const filteredPosts = selectedCategory === 'all' 
    ? posts 
    : posts.filter(post => post.category === selectedCategory);

  return (
    <div className={`max-w-2xl mx-auto ${className}`}>
      {/* Category Filter */}
      <Card 
        className="profile-card-neumorph mb-4 mt-4" 
        style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
          border: '1px solid #23272b'
        }}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-medium">{getText('Filter by category', 'Filtrar por categoría')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map(category => (
              <Badge
                key={category.id}
                variant={selectedCategory === category.id ? "default" : "outline"}
                className={`cursor-pointer ${
                  selectedCategory === category.id ? category.color : ''
                }`}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.label}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create Post Button */}
      <div className="mb-4">
        <Dialog open={showCreatePost} onOpenChange={setShowCreatePost}>
          <DialogTrigger asChild>
            <Button className="w-full bg-[#83c2e5] hover:bg-[#83c2e5]/90 text-white">
              {getText('Create new post', 'Crear nueva publicación')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>{getText('Create New Post', 'Crear Nueva Publicación')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto">
              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">{getText('Category', 'Categoría')}</Label>
                <Select value={postCategory} onValueChange={setPostCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="safety_alert">{getText('Safety', 'Seguridad')}</SelectItem>
                    <SelectItem value="observation">{getText('Observation', 'Observación')}</SelectItem>
                    <SelectItem value="question">{getText('Question', 'Pregunta')}</SelectItem>
                    <SelectItem value="discussion">{getText('Discussion', 'Discusión')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">{getText('Title (optional)', 'Título (opcional)')}</Label>
                <Input
                  id="title"
                  textType="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={getText('Enter a title...', 'Ingresa un título...')}
                  maxLength={200}
                />
              </div>

              {/* Content */}
              <div className="space-y-2">
                <Label htmlFor="content">{getText('Content', 'Contenido')}</Label>
                <Textarea
                  id="content"
                  textType="text"
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder={getText('What do you want to share?', '¿Qué quieres compartir?')}
                  rows={4}
                  maxLength={500}
                />
                <div className="text-xs text-gray-500">
                  {postContent.length}/500 {getText('characters', 'caracteres')}
                </div>
              </div>

              {/* Images */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  {getText('Images (optional)', 'Imágenes (opcional)')}
                </Label>
                <ImageUploader
                  images={postImages}
                  onImagesChange={setPostImages}
                  maxImages={3}
                  disabled={isCreating}
                  getText={getText}
                />
              </div>



                          </div>
            
            {/* Actions */}
            <div className="flex justify-end space-x-2 pt-4 border-t mt-6">
              <Button
                variant="outline"
                onClick={() => setShowCreatePost(false)}
                disabled={isCreating}
              >
                {getText('Cancel', 'Cancelar')}
              </Button>
              <Button
                onClick={handleCreatePost}
                disabled={isCreating || !postContent.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isCreating 
                  ? getText('Creating...', 'Creando...') 
                  : getText('Create Post', 'Crear Publicación')
                }
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-gray-500">
                {getText('Loading posts...', 'Cargando publicaciones...')}
              </div>
            </CardContent>
          </Card>
        ) : filteredPosts.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <h3 className="text-lg font-medium mb-2">
                {getText('No posts yet', 'Aún no hay publicaciones')}
              </h3>
              <p className="text-gray-500 mb-4">
                {getText('Be the first to share something with the community!', '¡Sé el primero en compartir algo con la comunidad!')}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredPosts.map((post) => (
            <Card 
              key={post.id} 
              className="profile-card-neumorph hover:shadow-md transition-shadow" 
              style={{
                borderRadius: '14px',
                background: '#1e2327',
                boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
                border: '1px solid #23272b'
              }}
            >
              <CardContent 
                className="p-4 cursor-pointer" 
                onClick={() => openPostDetail(post)}
              >
                                 {/* Post Header */}
                 <div className="flex items-start space-x-3 mb-3">
                   <div 
                     className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
                     onClick={(e) => {
                       e.stopPropagation();
                       if (!post.is_anonymous && post.user_id) {
                         handleViewProfile(post.user_id);
                       }
                     }}
                   >
                     {getUserAvatar(post) ? (
                       <img 
                         src={getUserAvatar(post)!} 
                         alt={getDisplayName(post)}
                         className="w-full h-full object-cover rounded-full"
                       />
                     ) : (
                       <div className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center">
                         <span className="text-sm font-medium text-gray-600">
                           {getUserInitials(post)}
                         </span>
                       </div>
                     )}
                   </div>
                                     <div className="flex-1 min-w-0">
                     <div className="flex items-center space-x-2 mb-1">
                       <div className="flex flex-col">
                         <span 
                           className="font-medium text-sm cursor-pointer hover:text-blue-400 transition-colors"
                           onClick={(e) => {
                             e.stopPropagation();
                             if (!post.is_anonymous && post.user_id) {
                               handleViewProfile(post.user_id);
                             }
                           }}
                         >
                           {getDisplayName(post)}
                         </span>
                         {!post.is_anonymous && post.user_id && (
                           <div className="mt-0.5">
                             <UserRoleBadgeWrapper 
                               userId={post.user_id} 
                               size="xs" 
                               showIcon={true}
                               className="inline-block"
                             />
                           </div>
                         )}
                       </div>
                       <Badge 
                         className={`text-xs ${getCategoryColor(post.category)} text-white`}
                       >
                         {getCategoryLabel(post.category)}
                       </Badge>
                       <div className="flex items-center text-xs text-gray-500">
                         <Clock className="w-3 h-3 mr-1" />
                         {formatTimeAgo(post.created_at)}
                       </div>
                     </div>
                   </div>
                </div>

                {/* Post Content */}
                {post.title && (
                  <h3 className="font-semibold text-lg mb-2 text-white">{post.title}</h3>
                )}
                <p className="text-white mb-3 whitespace-pre-wrap">{post.content}</p>

                {/* Post Images */}
                {post.images && post.images.length > 0 && (
                  <ImageGallery images={post.images} className="mb-3" />
                )}

                                 {/* Post Actions */}
                 <div className="flex items-center justify-between pt-2 border-t">
                   <div className="flex items-center space-x-4">
                     <Button 
                       variant="ghost" 
                       size="sm" 
                       className={`transition-colors ${
                         userPostLikes.has(post.id)
                           ? 'text-red-500 hover:text-red-600' 
                           : 'text-gray-500 hover:text-red-500'
                       } ${likingInProgress.has(post.id) ? 'opacity-50' : ''}`}
                       onClick={(e) => {
                         e.stopPropagation();
                         togglePostLike(post.id);
                       }}
                       disabled={!user || likingInProgress.has(post.id)}
                     >
                       <Heart 
                         className={`w-4 h-4 mr-1 transition-all ${
                           userPostLikes.has(post.id) ? 'fill-current' : ''
                         }`} 
                       />
                       {post.like_count}
                     </Button>
                     <Button 
                       variant="ghost" 
                       size="sm" 
                       className="text-gray-500 hover:text-blue-500"
                       onClick={(e) => {
                         e.stopPropagation();
                         openPostDetail(post);
                       }}
                     >
                       <MessageCircle className="w-4 h-4 mr-1" />
                       {post.comment_count}
                     </Button>
                   </div>
                   <div className="flex items-center space-x-2">
                     <div className="text-xs text-gray-500 flex items-center">
                       <ViewsIcon className="w-3 h-3 mr-1" />
                       {post.view_count} {getText('views', 'views')}
                     </div>
                     {/* Delete Button for Admins */}
                     {isAdmin() && (
                       <Button 
                         variant="ghost" 
                         size="sm" 
                         className={`text-red-500 hover:text-red-600 ${
                           deletingInProgress.has(post.id) ? 'opacity-50' : ''
                         }`}
                         onClick={(e) => {
                           e.stopPropagation();
                           deletePost(post.id);
                         }}
                         disabled={deletingInProgress.has(post.id)}
                       >
                         <DeleteIcon className="w-4 h-4" />
                       </Button>
                     )}
                   </div>
                 </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

       {/* Post Detail Modal */}
       <Dialog open={showPostDetail} onOpenChange={setShowPostDetail}>
         <DialogContent className="w-full max-w-[96vw] xs:max-w-[92vw] sm:max-w-[480px] md:max-w-[520px] lg:max-w-[560px] max-h-[90vh] overflow-y-auto p-3 xs:p-4 sm:p-6 social-modal-content">
           {selectedPost && (
             <>
               <DialogHeader>
                 <DialogTitle className="social-modal-title text-base sm:text-lg md:text-xl font-semibold">
                   {selectedPost.title || getText('Community Post', 'Publicación de la Comunidad')}
                 </DialogTitle>
               </DialogHeader>
               
                                {/* Original Post */}
                 <div className="border-b pb-4 mb-4">
                   <div className="flex items-start space-x-3 mb-3">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                     {getUserAvatar(selectedPost) ? (
                       <img 
                         src={getUserAvatar(selectedPost)!} 
                         alt={getDisplayName(selectedPost)}
                         className="w-full h-full object-cover rounded-full"
                       />
                     ) : (
                       <div className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center">
                         <span className="text-sm font-medium text-gray-600">
                           {getUserInitials(selectedPost)}
                         </span>
                       </div>
                     )}
                   </div>
                                        <div className="flex-1 min-w-0">
                       <div className="flex items-center space-x-2 mb-1">
                         <div className="flex flex-col">
                           <span className="font-medium text-sm">
                             {getDisplayName(selectedPost)}
                           </span>
                           {!selectedPost.is_anonymous && selectedPost.user_id && (
                             <div className="mt-0.5">
                               <UserRoleBadgeWrapper 
                                 userId={selectedPost.user_id} 
                                 size="xs" 
                                 showIcon={true}
                                 className="inline-block"
                               />
                             </div>
                           )}
                         </div>
                         <Badge 
                           className={`text-xs ${getCategoryColor(selectedPost.category)} text-white`}
                         >
                           {getCategoryLabel(selectedPost.category)}
                         </Badge>
                         <div className="flex items-center text-xs text-gray-500">
                           <Clock className="w-3 h-3 mr-1" />
                           {formatTimeAgo(selectedPost.created_at)}
                         </div>
                       </div>
                     </div>
                 </div>

                 <p className="social-modal-content-text text-white mb-3 whitespace-pre-wrap text-sm sm:text-base leading-relaxed">{selectedPost.content}</p>

                 {/* Post Images in Modal */}
                 {selectedPost.images && selectedPost.images.length > 0 && (
                   <ImageGallery images={selectedPost.images} className="mb-4" />
                 )}

                 <div className="flex items-center justify-between text-sm">
                   <div className="flex items-center space-x-4">
                     <Button
                       variant="ghost"
                       size="sm"
                       className={`transition-colors ${
                         userPostLikes.has(selectedPost.id)
                           ? 'text-red-500 hover:text-red-600' 
                           : 'text-gray-500 hover:text-red-500'
                       } ${likingInProgress.has(selectedPost.id) ? 'opacity-50' : ''}`}
                       onClick={() => togglePostLike(selectedPost.id)}
                       disabled={!user || likingInProgress.has(selectedPost.id)}
                     >
                       <Heart 
                         className={`w-4 h-4 mr-1 transition-all ${
                           userPostLikes.has(selectedPost.id) ? 'fill-current' : ''
                         }`} 
                       />
                       {selectedPost.like_count} {getText('likes', 'likes')}
                     </Button>
                     <span>
                       <MessageCircle className="w-4 h-4 inline mr-1" />
                       {selectedPost.comment_count} {getText('comments', 'comentarios')}
                     </span>
                   </div>
                   <div className="flex items-center space-x-2">
                     <span className="flex items-center text-xs text-gray-500">
                       <ViewsIcon className="w-4 h-4 mr-1" />
                       {selectedPost.view_count} {getText('views', 'views')}
                     </span>
                     {/* Delete Button for Admins in Modal */}
                     {isAdmin() && (
                       <Button
                         variant="ghost"
                         size="sm"
                         className={`text-red-500 hover:text-red-600 ${
                           deletingInProgress.has(selectedPost.id) ? 'opacity-50' : ''
                         }`}
                         onClick={() => deletePost(selectedPost.id)}
                         disabled={deletingInProgress.has(selectedPost.id)}
                       >
                         <DeleteIcon className="w-4 h-4" />
                       </Button>
                     )}
                   </div>
                 </div>
               </div>

               {/* Add Comment Form */}
               <div className="mb-4">
                 <div className="flex space-x-3">
                   <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden">
                     {currentUserProfile?.avatar_url ? (
                       <img 
                         src={currentUserProfile.avatar_url} 
                         alt={currentUserProfile.username || 'User'}
                         className="w-full h-full object-cover rounded-full"
                       />
                     ) : (
                       <div className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center">
                         <span className="text-xs font-medium text-gray-600">
                           {currentUserProfile?.username?.charAt(0).toUpperCase() || 'U'}
                         </span>
                       </div>
                     )}
                   </div>
                   <div className="flex-1">
                     <Textarea
                       textType="comment"
                       value={newComment}
                       onChange={(e) => setNewComment(e.target.value)}
                       placeholder={getText('Write a comment...', 'Escribe un comentario...')}
                       rows={3}
                       maxLength={500}
                       className="social-modal-textarea text-sm sm:text-base resize-none"
                     />
                     <div className="flex justify-between items-center mt-2">
                       <div className="text-xs text-gray-500">
                         {newComment.length}/500 {getText('characters', 'caracteres')}
                       </div>
                       <Button
                         onClick={handleAddComment}
                         disabled={isPostingComment || !newComment.trim()}
                         size="sm"
                         className="social-modal-button bg-[#4fcbe9] hover:bg-[#4fcbe9]/90 text-white text-xs sm:text-sm px-3 sm:px-4"
                       >
                         {isPostingComment 
                           ? getText('Posting...', 'Enviando...') 
                           : getText('Comment', 'Comentar')
                         }
                       </Button>
                     </div>
                   </div>
                 </div>
               </div>

               {/* Comments Section */}
               <div className="space-y-4">
                 <h4 className="font-medium">
                   {getText('Comments', 'Comentarios')} ({selectedPost.comment_count})
                 </h4>
                 
                 {isLoadingComments ? (
                   <div className="text-center py-4 text-gray-500">
                     {getText('Loading comments...', 'Cargando comentarios...')}
                   </div>
                 ) : comments.length === 0 ? (
                   <div className="text-center py-4 text-gray-500">
                     {getText('No comments yet. Be the first to comment!', 
                       'Aún no hay comentarios. ¡Sé el primero en comentar!')}
                   </div>
                 ) : (
                   <>
                     {(showAllComments ? getMainComments() : getMainComments().slice(0, 5)).map((comment) => (
                       <div key={comment.id}>
                         {/* Main Comment */}
                         <div className="flex space-x-3 p-3">
                         <div 
                           className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
                           onClick={(e) => {
                             e.stopPropagation();
                             if (!comment.is_anonymous && comment.user_id) {
                               handleViewProfile(comment.user_id);
                             }
                           }}
                         >
                           {comment.user_avatar_url && !comment.is_anonymous ? (
                             <img 
                               src={comment.user_avatar_url} 
                               alt={comment.user_username || 'User'}
                               className="w-full h-full object-cover rounded-full"
                             />
                           ) : (
                             <div className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center">
                               <span className="text-xs font-medium text-gray-600">
                                 {comment.is_anonymous 
                                   ? '?' 
                                   : (comment.user_username?.charAt(0).toUpperCase() || 'U')
                                 }
                               </span>
                             </div>
                           )}
                         </div>
                         <div className="flex-1">
                           <div className="flex items-center space-x-2 mb-1">
                             <div className="flex flex-col">
                               <span 
                                 className="font-medium text-sm cursor-pointer hover:text-blue-400 transition-colors"
                                 onClick={(e) => {
                                   e.stopPropagation();
                                   if (!comment.is_anonymous && comment.user_id) {
                                     handleViewProfile(comment.user_id);
                                   }
                                 }}
                               >
                                 {comment.is_anonymous 
                                   ? getText('Anonymous', 'Anónimo')
                                   : (comment.user_username ? `@${comment.user_username}` : getText('Unknown User', 'Usuario Desconocido'))
                                 }
                                 {comment.parent_comment_id && (
                                   <span className="text-blue-400 text-xs ml-1">
                                     · {getText('reply', 'respuesta')}
                                   </span>
                                 )}
                               </span>
                               {!comment.is_anonymous && comment.user_id && (
                                 <div className="mt-0.5">
                                   <UserRoleBadgeWrapper 
                                     userId={comment.user_id} 
                                     size="xs" 
                                     showIcon={true}
                                     className="inline-block"
                                   />
                                 </div>
                               )}
                             </div>
                             <span className="text-xs text-gray-500">
                               {formatTimeAgo(comment.created_at)}
                             </span>
                           </div>
                           <p className="social-modal-comment text-xs sm:text-sm whitespace-pre-wrap text-white leading-relaxed">{comment.content}</p>
                           
                           {/* Comment Actions */}
                           <div className="flex items-center space-x-2 mt-2">
                             <Button 
                               variant="ghost" 
                               size="sm" 
                               className={`text-xs p-1 h-auto transition-colors ${
                                 userCommentLikes.has(comment.id)
                                   ? 'text-red-500 hover:text-red-600' 
                                   : 'text-gray-500 hover:text-red-500'
                               } ${likingInProgress.has(comment.id) ? 'opacity-50' : ''}`}
                               onClick={() => toggleCommentLike(comment.id)}
                               disabled={!user || likingInProgress.has(comment.id)}
                             >
                               <Heart 
                                 className={`w-3 h-3 mr-1 transition-all ${
                                   userCommentLikes.has(comment.id) ? 'fill-current' : ''
                                 }`} 
                               />
                               {comment.like_count}
                             </Button>
                             <Button 
                               variant="ghost" 
                               size="sm" 
                               className="text-xs text-gray-500 hover:text-blue-500 p-1 h-auto"
                               onClick={() => startReplyToComment(comment.id)}
                               disabled={!user}
                             >
                               {getText('Reply', 'Responder')}
                             </Button>
                           </div>
                         </div>
                         
                         </div>
                         
                         {/* Show Replies Button */}
                         {getReplyCount(comment.id) > 0 && (
                           <div className="ml-11 mb-2">
                             <button
                               onClick={() => toggleRepliesVisibility(comment.id)}
                               className="text-gray-500 hover:text-gray-400 text-xs italic transition-colors"
                             >
                               {showRepliesFor.has(comment.id) 
                                 ? getText('Hide replies', 'Ocultar respuestas')
                                 : getText(`Show reply (${getReplyCount(comment.id)})`, `Mostrar respuesta (${getReplyCount(comment.id)})`)
                               }
                             </button>
                           </div>
                         )}
                         
                         {/* Replies */}
                         {showRepliesFor.has(comment.id) && (
                           <div className="ml-11 space-y-2 mb-3">
                             {getRepliesForComment(comment.id).map((reply) => (
                               <div key={reply.id} className="bg-gray-100 bg-opacity-10 rounded-2xl p-3 max-w-md">
                                 <div className="flex space-x-2">
                                   <div className="w-6 h-6 rounded-full flex items-center justify-center overflow-hidden">
                                     {reply.user_avatar_url && !reply.is_anonymous ? (
                                       <img 
                                         src={reply.user_avatar_url} 
                                         alt={reply.user_username || 'User'}
                                         className="w-full h-full object-cover rounded-full"
                                       />
                                     ) : (
                                       <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center">
                                         <span className="text-xs font-medium text-gray-600">
                                           {reply.is_anonymous 
                                             ? '?' 
                                             : (reply.user_username?.charAt(0).toUpperCase() || 'U')
                                           }
                                         </span>
                                       </div>
                                     )}
                                   </div>
                                   <div className="flex-1">
                                     <div className="flex items-center space-x-2 mb-1">
                                       <span className="font-medium text-xs">
                                         {reply.is_anonymous 
                                           ? getText('Anonymous', 'Anónimo')
                                           : (reply.user_username ? `@${reply.user_username}` : getText('Unknown User', 'Usuario Desconocido'))
                                         }
                                       </span>
                                       <span className="text-xs text-gray-500">
                                         {formatTimeAgo(reply.created_at)}
                                       </span>
                                     </div>
                                     {!reply.is_anonymous && reply.user_id && (
                                       <div className="mb-1">
                                         <UserRoleBadgeWrapper 
                                           userId={reply.user_id} 
                                           size="xs" 
                                           showIcon={true}
                                           className="inline-block"
                                         />
                                       </div>
                                     )}
                                     <p className="text-xs whitespace-pre-wrap text-white">{reply.content}</p>
                                     
                                     {/* Reply Actions */}
                                     <div className="flex items-center space-x-1 mt-2">
                                       <Button 
                                         variant="ghost" 
                                         size="sm" 
                                         className={`text-xs p-1 h-auto transition-colors ${
                                           userCommentLikes.has(reply.id)
                                             ? 'text-red-500 hover:text-red-600' 
                                             : 'text-gray-500 hover:text-red-500'
                                         } ${likingInProgress.has(reply.id) ? 'opacity-50' : ''}`}
                                         onClick={() => toggleCommentLike(reply.id)}
                                         disabled={!user || likingInProgress.has(reply.id)}
                                       >
                                         <Heart 
                                           className={`w-2 h-2 mr-1 transition-all ${
                                             userCommentLikes.has(reply.id) ? 'fill-current' : ''
                                           }`} 
                                         />
                                         {reply.like_count}
                                       </Button>
                                     </div>
                                   </div>
                                 </div>
                               </div>
                             ))}
                           </div>
                         )}
                         
                         {/* Reply Form */}
                         {replyingToComment === comment.id && (
                           <div className="ml-11 mb-3 space-y-2">
                             <div className="flex space-x-2">
                               <div className="w-6 h-6 rounded-full flex items-center justify-center overflow-hidden">
                                 {currentUserProfile?.avatar_url ? (
                                   <img 
                                     src={currentUserProfile.avatar_url} 
                                     alt={currentUserProfile.username || 'User'}
                                     className="w-full h-full object-cover rounded-full"
                                   />
                                 ) : (
                                   <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center">
                                     <span className="text-xs font-medium text-gray-600">
                                       {currentUserProfile?.username?.charAt(0).toUpperCase() || 'U'}
                                     </span>
                                   </div>
                                 )}
                               </div>
                               <div className="flex-1">
                                 <Textarea
                                   textType="comment"
                                   value={replyContent}
                                   onChange={(e) => setReplyContent(e.target.value)}
                                   placeholder={getText('Write a reply...', 'Escribe una respuesta...')}
                                   rows={2}
                                   maxLength={500}
                                   className="text-sm"
                                 />
                                 <div className="flex justify-between items-center mt-2">
                                   <div className="text-xs text-gray-500">
                                     {replyContent.length}/500 {getText('characters', 'caracteres')}
                                   </div>
                                   <div className="flex space-x-2">
                                     <Button
                                       variant="outline"
                                       size="sm"
                                       onClick={cancelReply}
                                       disabled={isPostingReply}
                                       className="text-xs"
                                     >
                                       {getText('Cancel', 'Cancelar')}
                                     </Button>
                                     <Button
                                       onClick={() => handleReplyToComment(comment.id)}
                                       disabled={isPostingReply || !replyContent.trim()}
                                       size="sm"
                                       className="bg-blue-600 hover:bg-blue-700 text-xs"
                                     >
                                       {isPostingReply 
                                         ? getText('Posting...', 'Enviando...') 
                                         : getText('Reply', 'Responder')
                                       }
        </Button>
      </div>
                                 </div>
                               </div>
                             </div>
                           </div>
                         )}
                       </div>
                     ))}
                     
                     {/* Show More Comments Button */}
                     {getMainComments().length > 5 && !showAllComments && (
                       <div className="text-center pt-2">
                         <Button
                           variant="ghost"
                           size="sm"
                           onClick={() => setShowAllComments(true)}
                           className="text-blue-600 hover:text-blue-700"
                         >
                           <ChevronDown className="w-4 h-4 mr-1" />
                           {getText(`Show ${getMainComments().length - 5} more comments`, `Mostrar ${getMainComments().length - 5} comentarios más`)}
                         </Button>
                       </div>
                     )}
                     
                     {/* Show Less Comments Button */}
                     {showAllComments && getMainComments().length > 5 && (
                       <div className="text-center pt-2">
                         <Button
                           variant="ghost"
                           size="sm"
                           onClick={() => setShowAllComments(false)}
                           className="text-blue-600 hover:text-blue-700"
                         >
                           {getText('Show less', 'Mostrar menos')}
                         </Button>
                       </div>
                     )}
                   </>
                 )}
               </div>
             </>
           )}
         </DialogContent>
       </Dialog>
       
       {/* User Profile Card */}
       {selectedUserId && (
         <UserProfileCard
           userId={selectedUserId}
           isOpen={isProfileCardOpen}
           onClose={() => {
             setIsProfileCardOpen(false);
             setSelectedUserId(null);
           }}
         />
       )}
    </div>
  );
};