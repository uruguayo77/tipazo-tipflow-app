import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, Edit, Trash2, Eye } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import PhotoGallery from '@/components/ui/photo-gallery';
import { useUserRole } from '@/hooks/useUserRole';
import { 
  getRemainingTime, 
  formatRemainingTime, 
  getTimeIndicatorColor, 
  INCIDENT_DURATION_LIMITS,
  formatDateTimeAMPM
} from '@/utils/locationUtils';
import { IncidentReactions } from '@/components/ui/incident-reactions';
import { IncidentComments } from '@/components/ui/incident-comments';
import type { Incident as IncidentType, IncidentComment } from '@/integrations/supabase/types';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface IncidentDetailDialogProps {
  incident: IncidentType & { user_reaction?: 'confirm' | 'reject' | null } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (incident: IncidentType) => void;
  onDelete?: (id: string) => void;
  updateIncidentReaction?: (incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => void;
}

const IncidentDetailDialog = ({ incident, open, onOpenChange, onEdit, onDelete, updateIncidentReaction }: IncidentDetailDialogProps) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { canDeleteIncident } = useUserRole();
  const [commentList, setCommentList] = useState<any[]>([]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const queryClient = useQueryClient();
  
  useEffect(() => {
    if (incident) {
      const fetchComments = async () => {
        const { data, error } = await supabase
          .from('incident_comments')
          .select('*, user:profiles(full_name, avatar_url)')
          .eq('incident_id', incident.id)
          .order('created_at', { ascending: true });

        if (error) {
          console.error('Error fetching comments:', error);
        } else {
          setCommentList(data || []);
        }
      };
      fetchComments();
    }
  }, [incident]);

  if (!incident) return null;

  const isOwner = user && incident.user_id === user.id;
  const canDelete = canDeleteIncident(incident.user_id);
  const canEdit = isOwner;

  const getIncidentTypeColor = (type: string) => {
    switch (type) {
      case 'theft': return 'bg-warning';
      case 'assault': return 'bg-danger';
      case 'vandalism': return 'bg-orange-500';
      case 'suspicious': return 'bg-yellow-500';
      case 'traffic_accident': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'border-danger text-danger';
      case 'medium': return 'border-warning text-warning';
      case 'low': return 'border-green-500 text-green-500';
      default: return 'border-gray-500 text-gray-500';
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(incident);
    }
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (window.confirm(t('confirmDeleteIncident'))) {
      try {
        // Архивируем инцидент вместо прямого удаления
        const { error } = await supabase.rpc('archive_and_delete_incident', {
          incident_id: incident.id,
        });

        if (error) {
          toast({ title: t('error'), description: t('errorDeletingIncident'), variant: 'destructive' });
          return;
        }

      toast({ title: t('incidentDeleted'), description: t('incidentDeletedMessage') });
        
        onOpenChange(false);
        
        if (onDelete) {
          onDelete(incident.id);
        }
        queryClient.invalidateQueries({ queryKey: ['incidents'] });
      } catch (error) {
        toast({ title: t('error'), description: t('errorDeletingIncident'), variant: 'destructive' });
      }
    }
  };

  const handleAddComment = async (content: string, isAnonymous: boolean) => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('incident_comments')
        .insert({
          incident_id: incident.id,
          user_id: user.id,
          content,
          is_anonymous: isAnonymous
        })
        .select(`*, user:profiles(full_name, avatar_url)`)
        .single();

      if (error) throw error;
      
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      return data;
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({ title: t('error'), description: t('errorAddingComment'), variant: 'destructive' });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from('incident_comments')
        .delete()
        .eq('id', commentId);
      if (error) throw error;
      setCommentList(prev => prev.filter(c => c.id !== commentId));
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({ title: t('error'), description: t('errorDeletingComment'), variant: 'destructive' });
    }
  };

  const openPhotoGallery = (index: number) => {
    setSelectedPhotoIndex(index);
    setGalleryOpen(true);
  };
  
  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full bg-background/90 backdrop-blur-sm border-border/50 text-white rounded-2xl shadow-2xl p-0">
        <div className="max-h-[85vh] overflow-y-auto">
           <div className="relative">
             {incident.photos && incident.photos.length > 0 && (
               <div className="relative">
                 <img src={incident.photos[0]} alt={t(incident.type)} className="w-full h-48 object-cover rounded-t-2xl" />
                 <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent"></div>
               </div>
             )}
             <DialogHeader className="p-4 pt-2 absolute bottom-0 left-0">
               <DialogTitle className="text-xl font-bold text-white shadow-black [text-shadow:0_2px_4px_var(--tw-shadow-color)]">
                 {t(incident.type)}
               </DialogTitle>
             </DialogHeader>
           </div>
           
           <div className="p-4 pt-2 space-y-3">
             <div className="flex items-center justify-between text-xs text-gray-400">
               <div className="flex items-center gap-1.5">
                 <MapPin className="w-3 h-3" />
                 <span>{incident.address || t('addressUnavailable')}</span>
               </div>
               {/* <div className="flex items-center gap-1.5">
                 <Clock className="w-3 h-3" />
                 <span title={new Date(incident.created_at).toLocaleString()}>{formatDateTimeAMPM(new Date(incident.created_at), t)}</span>
               </div> */}
             </div>
             
             <div className="flex items-center gap-2">
               <Badge variant="outline" className={cn("text-xs", getSeverityColor(incident.severity))}>
                 {t(incident.severity)}
               </Badge>
             </div>

             {incident.description && (
               <p className="text-sm text-gray-300 leading-relaxed">{incident.description}</p>
             )}

             {incident.photos && incident.photos.length > 0 && (
                 <div className="space-y-1">
                   <h4 className="text-xs font-medium text-gray-300">{t('photos')}</h4>
                   <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
                   {incident.photos.map((photo, index) => (
                       <div 
                         key={index} 
                         className="relative flex-shrink-0 cursor-pointer group"
                         onClick={() => openPhotoGallery(index)}
                       >
                     <img 
                       src={photo} 
                       alt={`${t('photo')} ${index + 1}`}
                           className="w-20 h-20 object-cover rounded-xl border border-border transition-all duration-200 group-hover:brightness-75"
                     />
                         <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/40 rounded-xl">
                           <Eye className="w-4 h-4 text-white" />
                         </div>
                         {incident.photos && incident.photos.length > 1 && (
                           <div className="absolute top-1 right-1 bg-black/70 text-white text-[10px] px-1 py-0.5 rounded-full">
                             {index + 1}/{incident.photos.length}
                           </div>
                         )}
                       </div>
                   ))}
                 </div>
               </div>
             )}

               <IncidentReactions
                 incidentId={incident.id}
                 confirmCount={incident.confirm_count || 0}
                 rejectCount={incident.reject_count || 0}
                 userReaction={incident.user_reaction}
                 isPendingDeletion={incident.is_pending_deletion}
                 className="pt-1"
                 updateIncidentReaction={updateIncidentReaction}
               />

               <IncidentComments
                 incidentId={incident.id}
                 comments={commentList}
                 onAddComment={handleAddComment}
                 onDeleteComment={handleDeleteComment}
                 className="pt-1"
               />

               {(canDelete) && (
                 <div className="flex gap-2 pt-2 border-t border-border/30">
                   <Button
                     onClick={handleDelete}
                     variant="outline"
                     size="sm"
                     className="flex-1 border-red-500 text-red-400 hover:bg-red-500/20 rounded-xl h-8 text-xs"
                   >
                     <Trash2 className="w-3 h-3 mr-1.5" />
                     {t('delete')}
                   </Button>
                 </div>
               )}
           </div>
         </div>
      </DialogContent>
    </Dialog>

    {incident.photos && (
      <PhotoGallery
        photos={incident.photos}
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        initialIndex={selectedPhotoIndex}
      />
    )}
    </>
  );
};

export default IncidentDetailDialog;
