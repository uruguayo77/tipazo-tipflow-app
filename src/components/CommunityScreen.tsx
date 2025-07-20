import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { OptimizedTextarea as Textarea } from '@/components/ui/optimized-textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Camera, 
  AlertTriangle, 
  ThumbsUp, 
  ThumbsDown,
  MessageCircle, 
  MapPin,
  EyeOff,
  User,
  Trash2,
  Clock,
  Users
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageToggle from './LanguageToggle';
import BottomNavigation from './BottomNavigation';
import CommunityThreadList from './CommunityThreadList';
import { CommunityChat } from './CommunityChat';
import UserRoleBadge from './UserRoleBadge';
import UserRoleBadgeWrapper from './UserRoleBadgeWrapper';
import ReportCommentsSheet from './ReportCommentsSheet';
import { SocialFeed } from './social-feed/SocialFeed';
import { useCommunityThreads, useCommunityReports, useCommunityMutations, useUserRole, useUserRoleById } from '@/hooks/useCommunity';
import { useAuth } from '@/contexts/AuthContext';
import { 
  filterActiveIncidents, 
  getRemainingTime, 
  formatRemainingTime, 
  getTimeIndicatorColor, 
  INCIDENT_DURATION_LIMITS,
  formatTimeAMPM
} from '@/utils/locationUtils';
import { supabase } from '@/integrations/supabase/client';
import { Profile } from '@/integrations/supabase/types';

interface BlockStatus {
  isBlocked: boolean;
  message?: string;
}

const CommunityScreen = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { userRole, isMasterAdmin, isAdmin } = useUserRole();
  const { threads } = useCommunityThreads();
  const { reports } = useCommunityReports();
  const { 
    createReport, 
    confirmReport, 
    rejectReport, 
    deleteReport,
    isCreatingReport, 
    isConfirmingReport,
    isRejectingReport,
    isDeletingReport
  } = useCommunityMutations();

  const [activeTab, setActiveTab] = useState<'chat' | 'reports' | 'social'>('social');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [showQuickReportForm, setShowQuickReportForm] = useState(false);
  const [newReport, setNewReport] = useState('');
  const [inputNewReport, setInputNewReport] = useState('');
  const [reportPhoto, setReportPhoto] = useState<string | null>(null);

  // Ref for scroll container
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Debounce-эффект для поля нового репорта
  useEffect(() => {
    const handler = setTimeout(() => {
      setNewReport(inputNewReport);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [inputNewReport]);

  // Get selected thread details
  const selectedThread = selectedThreadId ? threads.find(t => t.id === selectedThreadId) : null;

  // Scroll to top when switching tabs
  const handleTabChange = (tab: 'chat' | 'reports' | 'social') => {
    setActiveTab(tab);
    // Small delay to ensure DOM has updated
    setTimeout(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 50);
  };

  const checkIfUserBlocked = async (): Promise<BlockStatus> => {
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
  };

  const submitQuickReport = async () => {
    const blockStatus = await checkIfUserBlocked();
    if (blockStatus.isBlocked) {
      toast({
        title: t('accessDenied'),
        description: blockStatus.message,
        variant: 'destructive',
      });
      return;
    }

    if (!newReport.trim()) {
      toast({
        title: t('validationError'),
        description: t('fillAllFields'),
        variant: 'destructive',
      });
      return;
    }

    try {
      await createReport.mutateAsync({
        description: newReport,
        photoUrl: reportPhoto || undefined,
        isAnonymous,
        location: { lat: 10.4910, lng: -66.8792, address: t('yourLocation') }
      });

      setNewReport('');
      setInputNewReport('');
      setReportPhoto(null);
      setShowQuickReportForm(false);
      
      toast({
        title: t('reportTitle'),
        description: t('reportDesc'),
      });
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const handleConfirmReport = async (reportId: string) => {
    try {
      const result = await confirmReport.mutateAsync(reportId);
      
      if (result?.action === 'added') {
        if (result.overrode_rejection) {
          toast({
            title: t('confirmOverrideTitle'),
            description: t('confirmOverrideDesc'),
          });
        } else {
      toast({
        title: t('confirmTitle'),
        description: t('confirmDesc'),
      });
        }
      } else if (result?.action === 'removed') {
        toast({
          title: t('confirmRemovedTitle'),
          description: t('confirmRemovedDesc'),
        });
      }
    } catch (error) {
      console.error('Error confirming report:', error);
      toast({
        title: t('errorTitle'),
        description: error instanceof Error ? error.message : t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const handleRejectReport = async (reportId: string) => {
    try {
      const result = await rejectReport.mutateAsync(reportId);
      
      if (result?.action === 'added') {
        if (result.overrode_confirmation) {
          toast({
            title: t('rejectOverrideTitle'),
            description: t('rejectOverrideDesc'),
          });
        } else {
          toast({
            title: t('rejectTitle'),
            description: t('rejectDesc'),
          });
        }
      } else if (result?.action === 'removed') {
        toast({
          title: t('rejectRemovedTitle'),
          description: t('rejectRemovedDesc'),
        });
      }
    } catch (error) {
      console.error('Error rejecting report:', error);
      toast({
        title: t('errorTitle'),
        description: error instanceof Error ? error.message : t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!isMasterAdmin && !isAdmin) return;
    
    if (window.confirm(t('deleteConfirm'))) {
      try {
        await deleteReport.mutateAsync(reportId);
      } catch (error) {
        // Error handling is done in the mutation
      }
    }
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setReportPhoto(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // If a thread is selected and we're on chat tab, show the chat
  if (selectedThreadId && selectedThread && activeTab === 'chat') {
    return (
      <div className="min-h-screen bg-dark flex flex-col">
        <div className="flex-1">
          <CommunityChat
            threadId={selectedThreadId}
            threadTitle={selectedThread.title}
            onBack={() => setSelectedThreadId(null)}
          />
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="h-screen bg-dark flex flex-col">
      {/* Header */}
      <div className="pt-6 pb-2 flex items-center justify-center relative">
        <h1 className="text-xl font-bold text-white text-center w-full">{t('communityTitle')}</h1>
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <LanguageToggle />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex bg-card/50 border-b border-border flex-shrink-0">
        <Button
          variant="ghost"
          className={`flex-1 py-4 rounded-none ${
            activeTab === 'social' 
              ? 'text-[#f3533b] border-b-2 border-[#f3533b]' 
              : 'text-gray-400'
          }`}
          onClick={() => handleTabChange('social')}
        >
          <Users className="w-4 h-4 mr-2" />
          {language === 'es' ? 'Social' : 'Social'}
        </Button>
        {/* Temporarily hidden - Chat del Vecindario */}
        {/* <Button
          variant="ghost"
          className={`flex-1 py-4 rounded-none ${
            activeTab === 'chat' 
              ? 'text-danger border-b-2 border-danger' 
              : 'text-gray-400'
          }`}
          onClick={() => handleTabChange('chat')}
        >
          <MessageCircle className="w-4 h-4 mr-2" />
          {t('neighborhoodChat')}
        </Button> */}
        <Button
          variant="ghost"
          className={`flex-1 py-4 rounded-none ${
            activeTab === 'reports' 
              ? 'text-[#f3533b] border-b-2 border-[#f3533b]' 
              : 'text-gray-400'
          }`}
          onClick={() => handleTabChange('reports')}
        >
          <AlertTriangle className="w-4 h-4 mr-2" />
          {t('observations')}
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto" ref={scrollContainerRef}>
          {activeTab === 'social' ? (
            <div className="px-2 pb-20">
              <SocialFeed />
            </div>
          ) : activeTab === 'chat' ? (
            <div className="px-2 pb-20">
              <CommunityThreadList
                onSelectThread={setSelectedThreadId}
                selectedThreadId={selectedThreadId || undefined}
              />
            </div>
          ) : (
            <div className="px-2 pb-20 space-y-2 pt-2">
              {/* Quick Report Button */}
              {!showQuickReportForm && (
                <Button
                  onClick={async () => {
                    const blockStatus = await checkIfUserBlocked();
                    if (blockStatus.isBlocked) {
                      toast({
                        title: t('accessDenied'),
                        description: blockStatus.message,
                        variant: 'destructive',
                      });
                      return;
                    }
                    setShowQuickReportForm(true);
                  }}
                  className="w-full bg-[#f3533b] hover:bg-[#f3533b]/90 text-white py-3"
                >
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  {t('somethingStrange')}
                </Button>
              )}

              {/* Quick Report Form */}
              {showQuickReportForm && (
                <Card className="bg-card/90 border-border">
                  <CardHeader>
                    <CardTitle className="text-white">{t('quickReport')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Textarea
                      placeholder={t('whatNoticed')}
                      value={inputNewReport}
                      onChange={(e) => setInputNewReport(e.target.value)}
                      className="bg-dark-light border-border text-white"
                    />
                    
                    <div className="flex items-center space-x-4">
                      <Label htmlFor="photo-upload" className="cursor-pointer">
                        <div className="flex items-center space-x-2 text-gray-400 hover:text-white">
                          <Camera className="w-4 h-4" />
                          <span>{t('addPhoto')}</span>
                        </div>
                      </Label>
                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </div>

                    {reportPhoto && (
                      <img 
                        src={reportPhoto} 
                        alt="Uploaded photo" 
                        className="w-full h-32 object-cover rounded border border-border"
                      />
                    )}

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="anonymous"
                        checked={isAnonymous}
                        onCheckedChange={setIsAnonymous}
                      />
                      <Label htmlFor="anonymous" className="text-gray-400">
                        {t('sendAnonymously')}
                      </Label>
                    </div>

                    <div className="flex space-x-2">
                      <Button
                        onClick={submitQuickReport}
                        disabled={isCreatingReport}
                        className="flex-1 bg-[#f3533b] hover:bg-[#f3533b]/90"
                      >
                        {isCreatingReport ? t('creating') : t('warn')}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowQuickReportForm(false)}
                        className="border-border text-gray-400"
                      >
                        {t('cancel')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Reports List */}
              {reports.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{t('observations')}</p>
                  <p className="text-sm">{t('somethingStrange')}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {reports.map((report) => (
                    <Card 
                      key={report.id} 
                      className="profile-card-neumorph" 
                      style={{
                        borderRadius: '14px',
                        background: '#1e2327',
                        boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
                        border: '1px solid #23272b'
                      }}
                    >
                      <CardContent className="p-3">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center space-x-2">
                            {report.is_anonymous ? (
                              <>
                              <User className="w-4 h-4 text-gray-400" />
                              <span className="font-semibold text-white">
                                  {t('anonymously')}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                <EyeOff className="w-3 h-3 mr-1" />
                                {t('anonymously')}
                              </Badge>
                              </>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <UserRoleBadgeWrapper 
                                  userId={report.user_id}
                                  showIcon={true}
                                  className="text-xs"
                                />
                                {report.user?.full_name && (
                                  <span className="font-semibold text-white text-xs">
                                    {report.user.full_name}
                                  </span>
                                )}
                              </div>
                            )}
                            {report.user_id === user?.id && (
                              <Badge variant="outline" className="border-blue-500 text-blue-400 text-xs">
                                {t('createdByYou')}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-400">
                            {formatTimeAMPM(new Date(report.created_at))}
                          </span>
                            {(isMasterAdmin || isAdmin) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteReport(report.id)}
                                disabled={isDeletingReport}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        <p className="text-gray-300 mb-3">{report.description}</p>
                        
                        {report.photo_url && (
                          <img 
                            src={report.photo_url} 
                            alt="Report photo" 
                            className="w-full h-32 object-cover rounded border border-border mb-3"
                          />
                        )}
                        
                        {report.location_address && (
                          <div className="flex items-center text-xs text-gray-500 mb-3">
                            <MapPin className="w-3 h-3 mr-1" />
                            {report.location_address}
                          </div>
                        )}
                        
                        <div className="space-y-3">
                          {/* Action Buttons Row */}
                          <div className="flex items-center space-x-4">
                            <div className="flex flex-col items-center space-y-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleConfirmReport(report.id)}
                                disabled={isConfirmingReport}
                                className={`transition-all duration-200 ${
                                report.user_confirmed 
                                    ? 'border-green-500 text-green-500 bg-green-500/10 hover:bg-green-500/20' 
                                    : 'border-border text-gray-400 hover:text-white hover:border-green-500'
                              }`}
                            >
                                <ThumbsUp className={`w-4 h-4 mr-1 ${report.user_confirmed ? 'fill-current' : ''}`} />
                              {report.user_confirmed ? t('confirmed') : t('confirm')}
                            </Button>
                              <span className="text-xs text-gray-400">
                              {report.confirmations} {t('confirmations')}
                            </span>
                            </div>
                            
                            
                            <div className="flex flex-col items-center space-y-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRejectReport(report.id)}
                                disabled={isRejectingReport}
                                className={`transition-all duration-200 ${
                                  report.user_rejected 
                                    ? 'border-red-500 text-red-500 bg-red-500/10 hover:bg-red-500/20' 
                                    : 'border-border text-gray-400 hover:text-white hover:border-red-500'
                                }`}
                              >
                                <ThumbsDown className={`w-4 h-4 mr-1 ${report.user_rejected ? 'fill-current' : ''}`} />
                                {report.user_rejected ? t('rejected') : t('reject')}
                              </Button>
                              <span className="text-xs text-gray-400">
                                {report.rejections || 0} {t('rejections')}
                              </span>
                            </div>
                          </div>

                          {/* Comments Button Row */}
                          <div className="flex justify-start">
                            <div className="flex flex-col items-center space-y-1">
                              <ReportCommentsSheet 
                                reportId={report.id} 
                                commentsCount={report.comments_count || 0}
                              >
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-border text-gray-400 hover:text-white hover:border-blue-500 hover:bg-blue-500/10 transition-all duration-200 hover:scale-105 active:scale-95"
                                >
                                  <MessageCircle className="w-4 h-4 mr-1 transition-transform duration-200 group-hover:rotate-12" />
                                  {t('comments')}
                                </Button>
                              </ReportCommentsSheet>
                              <span className="text-xs text-gray-400">
                                {report.comments_count || 0} {t('comments')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50">
        <BottomNavigation />
      </div>
    </div>
  );
};

export default CommunityScreen;
