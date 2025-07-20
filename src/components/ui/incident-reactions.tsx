import React, { useState, useEffect } from 'react';
import { Button } from './button';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { useIncidentReactionsMutations } from '@/hooks/useIncidentReactions';

interface IncidentReactionsProps {
  incidentId: string;
  confirmCount: number;
  rejectCount: number;
  userReaction?: 'confirm' | 'reject' | null;
  className?: string;
  isPendingDeletion?: boolean;
}

export const IncidentReactions: React.FC<IncidentReactionsProps> = ({
  incidentId,
  confirmCount,
  rejectCount,
  userReaction,
  className,
  isPendingDeletion
}) => {
  const { t } = useLanguage();
  const { confirmIncident, rejectIncident, isConfirmingIncident, isRejectingIncident } = useIncidentReactionsMutations();
  
  // Локальное состояние для мгновенного отклика UI
  const [localConfirmCount, setLocalConfirmCount] = useState(confirmCount);
  const [localRejectCount, setLocalRejectCount] = useState(rejectCount);
  const [localUserReaction, setLocalUserReaction] = useState(userReaction);
  
  // Синхронизируем локальное состояние с пропсами
  useEffect(() => {
    console.log('🔄 Syncing local state with props:', { confirmCount, rejectCount, userReaction });
    setLocalConfirmCount(confirmCount);
    setLocalRejectCount(rejectCount);
    setLocalUserReaction(userReaction);
  }, [confirmCount, rejectCount, userReaction]);
  
  const totalReactions = localConfirmCount + localRejectCount;
  const rejectPercentage = totalReactions > 0 ? (localRejectCount / totalReactions) * 100 : 0;

  const handleConfirm = () => {
    console.log('🎯 Confirm button clicked for incident:', incidentId, 'current reaction:', localUserReaction);
    
    // Сохраняем текущее состояние для передачи в мутацию
    const currentReactionForMutation = localUserReaction;
    
    // МГНОВЕННОЕ ОБНОВЛЕНИЕ UI
    if (localUserReaction === 'confirm') {
      // Убираем подтверждение (toggle off)
      console.log('🔴 Removing confirmation');
      setLocalUserReaction(null);
      setLocalConfirmCount(prev => Math.max(prev - 1, 0));
    } else {
      // Добавляем подтверждение
      console.log('🟢 Adding confirmation');
      setLocalUserReaction('confirm');
      setLocalConfirmCount(prev => prev + 1);
      
      // Если была реакция отклонения, убираем ее
      if (localUserReaction === 'reject') {
        setLocalRejectCount(prev => Math.max(prev - 1, 0));
      }
    }
    
    // Отправляем в базу данных с ИСХОДНЫМ состоянием
    confirmIncident.mutate({ incidentId, currentReaction: currentReactionForMutation });
  };

  const handleReject = () => {
    console.log('🎯 Reject button clicked for incident:', incidentId, 'current reaction:', localUserReaction);
    
    // Сохраняем текущее состояние для передачи в мутацию
    const currentReactionForMutation = localUserReaction;
    
    // МГНОВЕННОЕ ОБНОВЛЕНИЕ UI
    if (localUserReaction === 'reject') {
      // Убираем отклонение (toggle off)
      console.log('🔴 Removing rejection');
      setLocalUserReaction(null);
      setLocalRejectCount(prev => Math.max(prev - 1, 0));
    } else {
      // Добавляем отклонение
      console.log('🔴 Adding rejection');
      setLocalUserReaction('reject');
      setLocalRejectCount(prev => prev + 1);
      
      // Если было подтверждение, убираем его
      if (localUserReaction === 'confirm') {
        setLocalConfirmCount(prev => Math.max(prev - 1, 0));
      }
    }
    
    // Отправляем в базу данных с ИСХОДНЫМ состоянием
    rejectIncident.mutate({ incidentId, currentReaction: currentReactionForMutation });
  };
  
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* Предупреждение о скором удалении */}
      {isPendingDeletion && rejectPercentage >= 90 && (
        <div className="bg-red-900/20 text-red-400 px-3 py-2 rounded-xl text-xs">
          {t('incidentPendingDeletion')}
        </div>
      )}
      
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "flex-1 rounded-lg h-10 text-sm font-medium transition-all duration-200",
            localUserReaction === 'confirm' 
              ? 'bg-green-600 border-green-500 text-white hover:bg-green-700 hover:border-green-600' 
              : 'border-gray-600 text-gray-400 hover:border-green-500 hover:text-green-400 hover:bg-green-500/10'
          )}
          onClick={handleConfirm}
          disabled={isConfirmingIncident || isRejectingIncident}
        >
          <ThumbsUp className="w-4 h-4 mr-2" />
          {localUserReaction === 'confirm' ? t('confirmed') : t('confirm')}
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "flex-1 rounded-lg h-10 text-sm font-medium transition-all duration-200",
            localUserReaction === 'reject' 
              ? 'bg-red-600 border-red-500 text-white hover:bg-red-700 hover:border-red-600' 
              : 'border-gray-600 text-gray-400 hover:border-red-500 hover:text-red-400 hover:bg-red-500/10'
          )}
          onClick={handleReject}
          disabled={isConfirmingIncident || isRejectingIncident}
        >
          <ThumbsDown className="w-4 h-4 mr-2" />
          {localUserReaction === 'reject' ? t('rejected') : t('reject')}
        </Button>
      </div>
      
      {/* Счетчики под кнопками */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <span className="flex-1 text-center">
          {localConfirmCount} {t('confirmations')}
        </span>
        <span className="flex-1 text-center">
          {localRejectCount} {t('rejections')}
        </span>
      </div>
    </div>
  );
}; 