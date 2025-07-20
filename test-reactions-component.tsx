import React from 'react';
import { Button } from '@/components/ui/button';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useIncidentReactionsMutations } from '@/hooks/useIncidentReactions';

interface TestIncidentReactionsProps {
  incidentId: string;
  confirmCount: number;
  rejectCount: number;
  userReaction?: 'confirm' | 'reject' | null;
  updateReactionFn?: (incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => void;
}

export const TestIncidentReactions: React.FC<TestIncidentReactionsProps> = ({
  incidentId,
  confirmCount,
  rejectCount,
  userReaction,
  updateReactionFn
}) => {
  const { t } = useLanguage();
  const { confirmIncident, rejectIncident, isConfirmingIncident, isRejectingIncident } = useIncidentReactionsMutations(updateReactionFn);
  
  const handleConfirm = () => {
    console.log('🎯 TEST: Confirm button clicked for incident:', incidentId, 'current reaction:', userReaction);
    confirmIncident.mutate({ incidentId, currentReaction: userReaction });
  };

  const handleReject = () => {
    console.log('🎯 TEST: Reject button clicked for incident:', incidentId, 'current reaction:', userReaction);
    rejectIncident.mutate({ incidentId, currentReaction: userReaction });
  };
  
  return (
    <div className="flex flex-col gap-2 p-2 border border-yellow-500 rounded">
      <div className="text-xs text-yellow-400">TEST REACTIONS</div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className={
            userReaction === 'confirm' 
              ? 'bg-green-600 border-green-500 text-white' 
              : 'border-gray-600 text-gray-400'
          }
          onClick={handleConfirm}
          disabled={isConfirmingIncident || isRejectingIncident}
        >
          <ThumbsUp className="w-4 h-4 mr-2" />
          {userReaction === 'confirm' ? 'Confirmed' : 'Confirm'} ({confirmCount})
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          className={
            userReaction === 'reject' 
              ? 'bg-red-600 border-red-500 text-white' 
              : 'border-gray-600 text-gray-400'
          }
          onClick={handleReject}
          disabled={isConfirmingIncident || isRejectingIncident}
        >
          <ThumbsDown className="w-4 h-4 mr-2" />
          {userReaction === 'reject' ? 'Rejected' : 'Reject'} ({rejectCount})
        </Button>
      </div>
    </div>
  );
}; 