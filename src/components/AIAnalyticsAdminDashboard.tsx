import React, { useState } from 'react';
import { useLanguage } from '@/i18n/hooks/useLanguage';
import { useAIAnalytics } from '@/hooks/useAIAnalytics';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { SemipolarSpinner } from '@/components/ui/semipolar-spinner';
import { 
  LineChart, 
  BarChart, 
  Activity, 
  Settings, 
  AlertTriangle,
  Database,
  Brain,
  Plus,
  Trash2,
  MessageSquare,
  Shield,
  RefreshCw,
  Zap,
  CheckCircle,
  XCircle,
  ArrowLeft,
  BookOpen,
  Info,
  Cpu,
  HardDrive,
  Eye,
  Ban,
  Clock,
  TrendingUp,
  Users,
  Filter,
  Download,
  Upload,
  Loader2
} from 'lucide-react';

interface AIAnalyticsAdminDashboardProps {
  onClose: () => void;
}

export const AIAnalyticsAdminDashboard: React.FC<AIAnalyticsAdminDashboardProps> = ({ onClose }) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedModel, setSelectedModel] = useState('');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [newModelData, setNewModelData] = useState({
    model_name: '',
    model_type: 'sentiment',
    huggingface_model: '',
    confidence_threshold: 0.7,
    max_text_length: 512,
    performance_mode: 'balanced'
  });

  const {
    stats,
    models,
    weights,
    logs,
    moderationConfig,
    isLoading,
    error,
    updateModel,
    updateWeight,
    updateModerationConfig,
    addModel,
    deleteModel,
    exportData,
    clearCache,
    resetSettings,
    refreshData
  } = useAIAnalytics();

  return (
    <div className="min-h-screen bg-background">
      {/* Header with back button - sticky for mobile */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex items-center gap-4 p-4 max-w-7xl mx-auto">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onClose}
            className="flex items-center gap-2 hover:bg-accent"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Назад</span>
          </Button>
          <div className="flex-1">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2">
              <Brain className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="hidden sm:inline">Панель управления AI-аналитикой</span>
              <span className="sm:hidden">AI Панель</span>
            </h1>
            <p className="text-sm text-muted-foreground hidden md:block">Управление моделями машинного обучения и настройками анализа</p>
          </div>
        </div>
      </div>

      <div className="p-2 sm:p-4 lg:p-6 max-w-7xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Scrollable tabs with custom styling */}
          <div className="overflow-x-auto pb-2">
            <TabsList className="gap-1 bg-transparent w-max min-w-full flex">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <Activity className="w-4 h-4" />
                <span className="hidden sm:inline">Обзор</span>
              </TabsTrigger>
              <TabsTrigger 
                value="models" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <Brain className="w-4 h-4" />
                <span className="hidden sm:inline">Модели</span>
              </TabsTrigger>
              <TabsTrigger 
                value="moderation" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Модерация</span>
              </TabsTrigger>
              <TabsTrigger 
                value="weights" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Веса</span>
              </TabsTrigger>
              <TabsTrigger 
                value="logs" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">Логи</span>
              </TabsTrigger>
              <TabsTrigger 
                value="data" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <Database className="w-4 h-4" />
                <span className="hidden sm:inline">Данные</span>
              </TabsTrigger>
              <TabsTrigger 
                value="guide" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full data-[state=active]:shadow-none flex items-center gap-2 whitespace-nowrap px-3 py-2"
              >
                <BookOpen className="w-4 h-4" />
                <span className="hidden sm:inline">Руководство</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Обзор */}
          <TabsContent value="overview" className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <SemipolarSpinner size="lg" />
                <span className="ml-3 text-lg">Загрузка данных...</span>
              </div>
            ) : error ? (
              <Card className="border-red-500">
                <CardContent className="p-6 text-center">
                  <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-red-500 mb-2">Ошибка загрузки данных</h3>
                  <p className="text-muted-foreground mb-4">{error}</p>
                  <Button onClick={refreshData} variant="outline">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Попробовать снова
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold">Обзор системы</h2>
                  <Button onClick={refreshData} variant="outline" size="sm" disabled={isActionLoading}>
                    {isActionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    <span className="ml-2 hidden sm:inline">Обновить</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <Card className="border-l-4 border-l-blue-500">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <Activity className="w-5 h-5 text-blue-500" />
                        Статистика запросов
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Всего запросов сегодня</span>
                          <span className="text-xl sm:text-2xl font-bold">
                            {stats?.totalQueries?.toLocaleString() || '0'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Среднее время ответа</span>
                          <span className="text-xl sm:text-2xl font-bold">
                            {stats?.avgResponseTime ? `${(stats.avgResponseTime / 1000).toFixed(1)}s` : '0s'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Успешность обработки</span>
                          <span className="text-xl sm:text-2xl font-bold text-green-500">
                            {stats?.totalQueries ? Math.round((stats.successfulQueries / stats.totalQueries) * 100) : 0}%
                          </span>
                        </div>
                        <Progress 
                          value={stats?.totalQueries ? (stats.successfulQueries / stats.totalQueries) * 100 : 0} 
                          className="mt-2" 
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-yellow-500">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-500" />
                        Нагрузка на систему
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <Cpu className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">CPU</span>
                            </div>
                            <span className="text-xl sm:text-2xl font-bold">{stats?.cpuUsage || 0}%</span>
                          </div>
                          <Progress value={stats?.cpuUsage || 0} className="h-2" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <HardDrive className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">RAM</span>
                            </div>
                            <span className="text-xl sm:text-2xl font-bold">{stats?.ramUsage || 0}GB</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <Zap className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">GPU</span>
                            </div>
                            <span className="text-xl sm:text-2xl font-bold">{stats?.gpuUsage || 0}%</span>
                          </div>
                          <Progress value={stats?.gpuUsage || 0} className="h-2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-purple-500">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <Brain className="w-5 h-5 text-purple-500" />
                        Статус моделей
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {models.length > 0 ? (
                          models.slice(0, 3).map((model) => (
                            <div key={model.id} className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                {model.is_active ? (
                                  <CheckCircle className="w-4 h-4 text-green-500" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-red-500" />
                                )}
                                <span className="text-sm">{model.model_name}</span>
                              </div>
                              <Badge 
                                variant="outline" 
                                className={model.is_active ? "text-green-500 border-green-500" : "text-red-500 border-red-500"}
                              >
                                {model.is_active ? 'Активна' : 'Неактивна'}
                              </Badge>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">Модели не найдены</p>
                        )}
                        <Button 
                          className="w-full mt-2" 
                          variant="outline" 
                          size="sm"
                          onClick={() => setActiveTab('models')}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Управление моделями
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Дополнительная статистика модерации */}
                {stats && (stats.moderationActions > 0 || stats.spamDetected > 0 || stats.toxicityDetected > 0) && (
                  <Card className="border-l-4 border-l-orange-500">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <Shield className="w-5 h-5 text-orange-500" />
                        Активность модерации
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-500">{stats.moderationActions}</div>
                          <div className="text-sm text-muted-foreground">Действий модерации</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-yellow-500">{stats.spamDetected}</div>
                          <div className="text-sm text-muted-foreground">Спам обнаружен</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-500">{stats.toxicityDetected}</div>
                          <div className="text-sm text-muted-foreground">Токсичность обнаружена</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>

          {/* Модели - исправлено позиционирование */}
          <TabsContent value="models" className="space-y-4 pb-20">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5" />
                    Управление моделями
                  </CardTitle>
                  <CardDescription>
                    Настройте параметры моделей и их использование в системе
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <Label>Выберите модель</Label>
                      <Select value={selectedModel} onValueChange={setSelectedModel}>
                        <SelectTrigger>
                          <SelectValue placeholder="Выберите модель" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="distilbert">DistilBERT - Анализ тональности</SelectItem>
                          <SelectItem value="minilm">MiniLM - Семантический поиск</SelectItem>
                          <SelectItem value="new">+ Добавить новую модель</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedModel !== 'new' && (
                      <>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <Label>Активна</Label>
                            <Switch defaultChecked />
                          </div>
                          <div className="flex justify-between items-center">
                            <Label>Автоматическое обновление</Label>
                            <Switch defaultChecked />
                          </div>
                          <div className="flex justify-between items-center">
                            <Label>Кэширование результатов</Label>
                            <Switch defaultChecked />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label>Порог уверенности</Label>
                            <span className="text-sm">0.7</span>
                          </div>
                          <Slider 
                            defaultValue={[0.7]}
                            max={1}
                            min={0.1}
                            step={0.1}
                            className="w-full"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Максимальная длина текста</Label>
                          <Select defaultValue="512">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="256">256 токенов</SelectItem>
                              <SelectItem value="512">512 токенов</SelectItem>
                              <SelectItem value="1024">1024 токена</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Режим работы</Label>
                          <Select defaultValue="balanced">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="fast">Быстрый (менее точный)</SelectItem>
                              <SelectItem value="balanced">Сбалансированный</SelectItem>
                              <SelectItem value="accurate">Точный (медленнее)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                    {selectedModel === 'new' && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Название модели</Label>
                          <Input placeholder="Например: GPT-2 Small" />
                        </div>
                        <div className="space-y-2">
                          <Label>Тип модели</Label>
                          <Select defaultValue="sentiment">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="sentiment">Анализ тональности</SelectItem>
                              <SelectItem value="semantic">Семантический поиск</SelectItem>
                              <SelectItem value="classification">Классификация</SelectItem>
                              <SelectItem value="generation">Генерация текста</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Hugging Face модель</Label>
                          <Input placeholder="Например: distilbert-base-uncased" />
                        </div>
                        <Button className="w-full">
                          <Plus className="w-4 h-4 mr-2" />
                          Добавить модель
                        </Button>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button className="flex-1" variant="outline">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Обновить
                      </Button>
                      {selectedModel !== 'new' && (
                        <Button className="flex-1" variant="destructive">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Удалить
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Настройки модерации
                  </CardTitle>
                  <CardDescription>
                    Настройте параметры автоматической модерации контента
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <Label>Автомодерация чата</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Фильтр спама</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Фильтр токсичности</Label>
                        <Switch defaultChecked />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Уровень строгости модерации</Label>
                      <Select defaultValue="medium">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Низкий</SelectItem>
                          <SelectItem value="medium">Средний</SelectItem>
                          <SelectItem value="high">Высокий</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Действие при нарушении</Label>
                      <Select defaultValue="hide">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hide">Скрыть сообщение</SelectItem>
                          <SelectItem value="delete">Удалить сообщение</SelectItem>
                          <SelectItem value="warn">Предупредить пользователя</SelectItem>
                          <SelectItem value="ban">Заблокировать пользователя</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Пороговые значения</Label>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between">
                            <span className="text-sm">Токсичность</span>
                            <span className="text-sm">70%</span>
                          </div>
                          <Slider defaultValue={[70]} max={100} step={1} />
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span className="text-sm">Спам</span>
                            <span className="text-sm">80%</span>
                          </div>
                          <Slider defaultValue={[80]} max={100} step={1} />
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span className="text-sm">Оскорбления</span>
                            <span className="text-sm">60%</span>
                          </div>
                          <Slider defaultValue={[60]} max={100} step={1} />
                        </div>
                      </div>
                    </div>

                    <Button className="w-full">
                      <Shield className="w-4 h-4 mr-2" />
                      Сохранить настройки модерации
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Модерация - отдельный таб */}
          <TabsContent value="moderation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Расширенные настройки модерации
                </CardTitle>
                <CardDescription>
                  Детальная настройка системы автоматической модерации
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Фильтры контента
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label>Анти-спам фильтр</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Детектор токсичности</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Фильтр нецензурной лексики</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Детектор угроз</Label>
                        <Switch />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Автоматические действия
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label>Автоскрытие сообщений</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Автопредупреждения</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Временные блокировки</Label>
                        <Switch />
                      </div>
                      <div className="flex justify-between items-center">
                        <Label>Уведомления админам</Label>
                        <Switch defaultChecked />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Веса рисков */}
          <TabsContent value="weights" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Настройка весов рисков
                </CardTitle>
                <CardDescription>
                  Настройте влияние различных факторов на оценку рисков
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid gap-6">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Вес времени суток</Label>
                        <span className="text-sm font-medium">1.5</span>
                      </div>
                      <Slider defaultValue={[1.5]} max={2} min={0} step={0.1} />
                      <p className="text-sm text-muted-foreground">
                        Влияние времени суток на оценку риска инцидента
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Вес погодных условий</Label>
                        <span className="text-sm font-medium">1.2</span>
                      </div>
                      <Slider defaultValue={[1.2]} max={2} min={0} step={0.1} />
                      <p className="text-sm text-muted-foreground">
                        Влияние погодных условий на вероятность инцидентов
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Вес исторических данных</Label>
                        <span className="text-sm font-medium">1.8</span>
                      </div>
                      <Slider defaultValue={[1.8]} max={2} min={0} step={0.1} />
                      <p className="text-sm text-muted-foreground">
                        Влияние исторической статистики на оценку рисков
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Вес плотности населения</Label>
                        <span className="text-sm font-medium">1.3</span>
                      </div>
                      <Slider defaultValue={[1.3]} max={2} min={0} step={0.1} />
                      <p className="text-sm text-muted-foreground">
                        Влияние плотности населения на оценку рисков
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label>Автоматическая корректировка весов</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex justify-between items-center">
                      <Label>Учитывать сезонность</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex justify-between items-center">
                      <Label>Учитывать праздничные дни</Label>
                      <Switch defaultChecked />
                    </div>
                  </div>

                  <Button className="w-full">
                    <Settings className="w-4 h-4 mr-2" />
                    Применить настройки
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Логи */}
          <TabsContent value="logs" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Системные логи
                  </span>
                  <Button variant="outline" size="sm">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Обновить
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] sm:h-[600px] w-full rounded-md border p-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-green-500 text-sm">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span>[2024-03-28 15:45:23] Система запущена успешно</span>
                    </div>
                    <div className="flex items-center gap-2 text-green-500 text-sm">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span>[2024-03-28 15:45:24] Модели инициализированы</span>
                    </div>
                    <div className="flex items-center gap-2 text-yellow-500 text-sm">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>[2024-03-28 15:47:12] Предупреждение: высокая нагрузка на GPU</span>
                    </div>
                    <div className="flex items-center gap-2 text-green-500 text-sm">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span>[2024-03-28 15:48:01] Автомодерация: обработано 150 сообщений</span>
                    </div>
                    <div className="flex items-center gap-2 text-red-500 text-sm">
                      <XCircle className="w-4 h-4 flex-shrink-0" />
                      <span>[2024-03-28 15:49:15] Ошибка: не удалось загрузить кэш модели</span>
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Данные - исправлено позиционирование */}
          <TabsContent value="data" className="space-y-4 pb-20">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5" />
                  Управление данными
                </CardTitle>
                <CardDescription>
                  Экспорт данных и управление кэшем системы
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label>Автоматическое резервное копирование</Label>
                      <Switch defaultChecked />
                    </div>
                    <Select defaultValue="daily">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Каждый час</SelectItem>
                        <SelectItem value="daily">Ежедневно</SelectItem>
                        <SelectItem value="weekly">Еженедельно</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Экспорт данных</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button variant="outline">
                        Экспорт статистики
                      </Button>
                      <Button variant="outline">
                        Экспорт логов
                      </Button>
                      <Button variant="outline">
                        Экспорт конфигурации
                      </Button>
                      <Button variant="outline">
                        Экспорт весов
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Управление кэшем</Label>
                    <div className="grid gap-2">
                      <Button variant="outline">
                        Очистить кэш моделей
                      </Button>
                      <Button variant="outline">
                        Очистить кэш результатов
                      </Button>
                      <Button variant="destructive">
                        Сбросить все настройки
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Новый таб - Руководство */}
          <TabsContent value="guide" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    Обзор функций
                  </CardTitle>
                  <CardDescription>
                    Полное описание возможностей AI-аналитики
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Brain className="w-4 h-4 text-blue-500" />
                        Модели машинного обучения
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>DistilBERT:</strong> Анализ тональности сообщений и комментариев<br/>
                        • <strong>MiniLM:</strong> Семантический поиск и классификация контента<br/>
                        • <strong>Настройка порогов:</strong> Контроль точности и скорости обработки<br/>
                        • <strong>Кэширование:</strong> Ускорение повторных запросов
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Shield className="w-4 h-4 text-green-500" />
                        Система модерации
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>Автоматическая фильтрация:</strong> Спам, токсичность, угрозы<br/>
                        • <strong>Настраиваемые пороги:</strong> Гибкая настройка чувствительности<br/>
                        • <strong>Автодействия:</strong> Скрытие, предупреждения, блокировки<br/>
                        • <strong>Уведомления:</strong> Мгновенные алерты для администраторов
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Settings className="w-4 h-4 text-purple-500" />
                        Веса рисков
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>Временные факторы:</strong> Учет времени суток и дня недели<br/>
                        • <strong>Погодные условия:</strong> Влияние метеоусловий на безопасность<br/>
                        • <strong>Исторические данные:</strong> Анализ прошлых инцидентов<br/>
                        • <strong>Демографические факторы:</strong> Плотность населения, социальные зоны
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Аналитические возможности
                  </CardTitle>
                  <CardDescription>
                    Инструменты анализа и мониторинга
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-blue-500" />
                        Мониторинг в реальном времени
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>Системные метрики:</strong> CPU, RAM, GPU нагрузка<br/>
                        • <strong>Производительность:</strong> Время ответа, успешность запросов<br/>
                        • <strong>Статистика использования:</strong> Количество обработанных запросов<br/>
                        • <strong>Статус моделей:</strong> Доступность и работоспособность
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <Database className="w-4 h-4 text-green-500" />
                        Управление данными
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>Экспорт отчетов:</strong> Статистика, логи, конфигурации<br/>
                        • <strong>Резервное копирование:</strong> Автоматическое сохранение данных<br/>
                        • <strong>Очистка кэша:</strong> Управление памятью системы<br/>
                        • <strong>Восстановление:</strong> Сброс настроек до заводских
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        Логирование и отладка
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        • <strong>Системные события:</strong> Запуск, остановка, ошибки<br/>
                        • <strong>Цветовая кодировка:</strong> Быстрое визуальное определение типа события<br/>
                        • <strong>Фильтрация:</strong> Поиск по типу события или времени<br/>
                        • <strong>Экспорт логов:</strong> Сохранение для анализа
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="w-5 h-5" />
                    Рекомендации по использованию
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h3 className="font-semibold text-green-600">✅ Лучшие практики</h3>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Регулярно мониторьте системные метрики</li>
                        <li>• Настраивайте пороги модерации постепенно</li>
                        <li>• Используйте кэширование для повышения производительности</li>
                        <li>• Создавайте резервные копии конфигураций</li>
                        <li>• Анализируйте логи для выявления проблем</li>
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-semibold text-red-600">⚠️ Важные предупреждения</h3>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Не устанавливайте слишком низкие пороги модерации</li>
                        <li>• Избегайте частого изменения весов рисков</li>
                        <li>• Мониторьте нагрузку на GPU при активном использовании</li>
                        <li>• Регулярно очищайте кэш для освобождения памяти</li>
                        <li>• Тестируйте изменения на небольшой выборке данных</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}; 