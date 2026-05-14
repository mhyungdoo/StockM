import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  LayoutDashboard, 
  Search, 
  PlusCircle, 
  Bell, 
  TrendingUp, 
  LogOut, 
  ChevronRight, 
  AlertCircle, 
  CheckCircle2, 
  History,
  Settings,
  User as UserIcon,
  ArrowUpRight,
  ArrowDownRight,
  BrainCircuit,
  ExternalLink,
  Target,
  StickyNote,
  Copy,
  Share2,
  Check,
  RefreshCw,
  Newspaper,
  Mail,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';
import { StockScenario, TradingReview, ScenarioStatus, StockData } from './types';
import { analyzeTradingStrength, getStockInfo, getStockNews, getStockHistory } from './services/analysisService';
import { translateNewsTitles } from './services/geminiService';

// --- Local Storage Helpers ---
const STORAGE_KEYS = {
  SCENARIOS: 'tgt_us_scenarios',
  REVIEWS: 'tgt_us_reviews',
  SECURITIES_APP: 'tgt_us_securities_app',
  USER_EMAIL: 'tgt_us_email'
};

const getLocalScenarios = (): StockScenario[] => {
  const data = localStorage.getItem(STORAGE_KEYS.SCENARIOS);
  return data ? JSON.parse(data) : [];
};

const saveLocalScenarios = (scenarios: StockScenario[]) => {
  localStorage.setItem(STORAGE_KEYS.SCENARIOS, JSON.stringify(scenarios));
};

const getLocalReviews = (): TradingReview[] => {
  const data = localStorage.getItem(STORAGE_KEYS.REVIEWS);
  return data ? JSON.parse(data) : [];
};

const saveLocalReviews = (reviews: TradingReview[]) => {
  localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
};

const getLocalSecuritiesApp = (): { name: string; scheme: string } | null => {
  const data = localStorage.getItem(STORAGE_KEYS.SECURITIES_APP);
  return data ? JSON.parse(data) : null;
};

const saveLocalSecuritiesApp = (app: { name: string; scheme: string }) => {
  localStorage.setItem(STORAGE_KEYS.SECURITIES_APP, JSON.stringify(app));
};

const getLocalEmail = (): string => {
  return localStorage.getItem(STORAGE_KEYS.USER_EMAIL) || '';
};

const saveLocalEmail = (email: string) => {
  localStorage.setItem(STORAGE_KEYS.USER_EMAIL, email);
};

// --- Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success', size?: 'sm' | 'md' | 'lg' }>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants = {
      primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
      secondary: 'bg-slate-800 text-white hover:bg-slate-900 shadow-sm',
      outline: 'border border-slate-200 bg-transparent hover:bg-slate-50 text-slate-700',
      ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
      danger: 'bg-red-500 text-white hover:bg-red-600 shadow-sm',
      success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
    };
    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-6 py-3 text-base',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('rounded-xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default', className }: { children: React.ReactNode; variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'; className?: string }) => {
  const variants = {
    default: 'bg-slate-100 text-slate-800',
    success: 'bg-emerald-100 text-emerald-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-rose-100 text-rose-800',
    info: 'bg-indigo-100 text-indigo-800',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  );
};

// --- Main App ---

export default function App() {
  const [loading, setLoading] = useState(false);
  const [scenarios, setScenarios] = useState<StockScenario[]>(getLocalScenarios());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'search' | 'history' | 'settings'>('dashboard');
  const [isAddingScenario, setIsAddingScenario] = useState(false);
  const [editingScenario, setEditingScenario] = useState<StockScenario | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<StockScenario | null>(null);
  const [isRegisteringApp, setIsRegisteringApp] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [registeredApp, setRegisteredApp] = useState<{ name: string; scheme: string } | null>(getLocalSecuritiesApp());
  const [userEmail, setUserEmail] = useState<string>(getLocalEmail());
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState(userEmail);
  const [initialTicker, setInitialTicker] = useState<string>('');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [nasdaqData, setNasdaqData] = useState<StockData | null>(null);
  const [isNasdaqLoading, setIsNasdaqLoading] = useState(false);

  const handleComplete = async (executed: boolean, reflection: string, rating: number) => {
    if (!selectedScenario) return;
    
    const newReview: TradingReview = {
      id: crypto.randomUUID(),
      uid: 'local-user',
      scenarioId: selectedScenario.id,
      ticker: selectedScenario.ticker,
      executed,
      reflection,
      rating,
      createdAt: new Date().toISOString()
    };

    const reviews = getLocalReviews();
    saveLocalReviews([newReview, ...reviews]);

    const updatedScenarios = scenarios.map(s => 
      s.id === selectedScenario.id 
        ? { ...s, status: 'completed' as ScenarioStatus, updatedAt: new Date().toISOString() } 
        : s
    );
    setScenarios(updatedScenarios);
    saveLocalScenarios(updatedScenarios);

    setSelectedScenario(null);
    setIsCompleting(false);
  };
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleDeleteScenario = (id: string) => {
    const updatedScenarios = scenarios.filter(s => s.id !== id);
    setScenarios(updatedScenarios);
    saveLocalScenarios(updatedScenarios);
    setSelectedScenario(null);
  };

  const handleAnalyze = useCallback(async (ticker: string) => {
    setIsAnalyzing(true);
    try {
      const currentStock = stockDataRef.current[ticker];
      const result = await analyzeTradingStrength(
        ticker, 
        currentStock?.price || 150, 
        currentStock?.volume || 1000000, 
        45
      );
      setAiAnalysis(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [stockData, setStockData] = useState<Record<string, StockData>>({});
  const [isSearching, setIsSearching] = useState(false);
  const [copied, setCopied] = useState(false);
  const stockDataRef = useRef<Record<string, StockData>>({});

  // Handle back button to close scenario detail
  useEffect(() => {
    if (!selectedScenario) return;

    // Push a state so back button can be intercepted
    window.history.pushState({ modal: 'scenario-detail' }, '');
    
    const handlePopState = () => {
      setSelectedScenario(null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      // If we are closing manually (not via back button), we should pop the state
      if (window.history.state?.modal === 'scenario-detail') {
        window.history.back();
      }
    };
  }, [selectedScenario]);

  useEffect(() => {
    stockDataRef.current = stockData;
  }, [stockData]);

  const sharedUrl = "https://ais-pre-yi34y7aqfqvotetxf4vefq-104190823031.asia-northeast1.run.app";

  const handleCopy = () => {
    navigator.clipboard.writeText(sharedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveEmail = () => {
    saveLocalEmail(emailInput);
    setUserEmail(emailInput);
    setIsEditingEmail(false);
  };

  const handleSendEmail = async () => {
    if (!userEmail) {
      setIsEditingEmail(true);
      return;
    }

    setIsSendingEmail(true);
    try {
      const activeScenarios = scenarios.filter(s => s.status === 'active');
      
      const scenarioDetails = await Promise.all(
        activeScenarios.map(async (s) => {
          const currentData = stockData[s.ticker];
          const currentPrice = currentData?.price;
          
          // Fetch news and analysis for each
          let newsTitles: string[] = [];
          let analysisText = '분석 데이터 없음';
          
          try {
            // Use current price if available, otherwise default
            const newsData = await getStockNews(s.ticker);
            const [analysisResult] = await Promise.all([
              analyzeTradingStrength(s.ticker, currentPrice || 150, currentData?.volume || 1000000)
            ]);
            
            const rawTitles = newsData.slice(0, 5).map((n: any) => n.title);
            newsTitles = await translateNewsTitles(rawTitles);
            analysisText = `${analysisResult.strength} (${analysisResult.analysis})`;
          } catch (e) {
            console.error(`Failed to fetch extra data for ${s.ticker}:`, e);
          }

          let profitInfo = '';
          if (s.buyPrice && currentPrice) {
            const profitPercent = ((currentPrice - s.buyPrice) / s.buyPrice) * 100;
            profitInfo = `\n- 현재가: $${currentPrice.toLocaleString()}\n- 수익률: ${profitPercent.toFixed(2)}%`;
          } else if (currentPrice) {
            profitInfo = `\n- 현재가: $${currentPrice.toLocaleString()}`;
          }

          const newsSection = newsTitles.length > 0 
            ? `\n- 최근 뉴스:\n  ${newsTitles.join('\n  ')}` 
            : '';

          return `[${s.ticker}]
- 매수가: ${s.buyPrice ? `$${s.buyPrice.toLocaleString()}` : '미입력'}
- 매도 목표가: ${s.targetSell ? `$${s.targetSell.toLocaleString()}` : '미설정'}
- 손절가: ${s.stopLoss ? `$${s.stopLoss.toLocaleString()}` : '미설정'}${profitInfo}
- AI 매매강도: ${analysisText}${newsSection}
- 메모: ${s.memo || '없음'}
-------------------`;
        })
      );

      const scenarioText = scenarioDetails.join('\n\n');
      const rawSubject = `[투자 시나리오] ${new Date().toLocaleDateString()} 리포트`;
      const rawBody = `나의 투자 시나리오 목록입니다.\n\n${scenarioText}\n\n전송 일시: ${new Date().toLocaleString()}`;
      
      const subject = encodeURIComponent(rawSubject);
      const body = encodeURIComponent(rawBody);
      
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isMobile) {
        const mailtoUrl = `mailto:${userEmail}?subject=${subject}&body=${body}`;
        window.location.href = mailtoUrl;
      } else {
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${userEmail}&su=${subject}&body=${body}`;
        window.open(gmailUrl, '_blank');
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Close modals when tab changes
  useEffect(() => {
    setSelectedScenario(null);
    setIsAddingScenario(false);
    setEditingScenario(null);
    setIsRegisteringApp(false);
  }, [activeTab]);

  // Fetch stock data for active scenarios
  const refreshPrices = useCallback(async (force = false) => {
    const activeScenarios = scenarios.filter(s => s.status === 'active');
    
    if (force) setIsRefreshing(true);
    setApiError(null);
    
    try {
      // Fetch Nasdaq data
      setIsNasdaqLoading(true);
      getStockInfo('^IXIC').then(data => {
        setNasdaqData(data);
        setIsNasdaqLoading(false);
      }).catch(err => {
        console.error('Failed to fetch Nasdaq:', err);
        setIsNasdaqLoading(false);
      });

      if (activeScenarios.length === 0) return;

      const results = await Promise.all(
        activeScenarios.map(async (scenario) => {
          // If force is true, always fetch. Otherwise only if missing.
          if (force || !stockDataRef.current[scenario.ticker]) {
            try {
              const info = await getStockInfo(scenario.ticker);
              return { ticker: scenario.ticker, info };
            } catch (e: any) {
              console.error(`Failed to fetch ${scenario.ticker}:`, e);
              // Only set global error if it's a general network error, not a specific ticker error
              if (e.message.includes('Failed to fetch') || e.message.includes('500')) {
                setApiError(`서버 연결 오류: ${e.message}`);
              }
              return null;
            }
          }
          return null;
        })
      );

      setStockData(prev => {
        const newData = { ...prev };
        let updated = false;
        results.forEach(res => {
          if (res) {
            newData[res.ticker] = res.info;
            updated = true;
          }
        });
        return updated ? newData : prev;
      });
    } finally {
      if (force) setIsRefreshing(false);
    }
  }, [scenarios]);

  useEffect(() => {
    refreshPrices();
    const interval = setInterval(() => refreshPrices(true), 60000); // Auto-refresh every minute
    return () => clearInterval(interval);
  }, [refreshPrices]);

  const handleLogout = () => {
    // No-op
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 md:pl-64 overflow-x-hidden">
      {/* Sidebar (Desktop) */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white md:block">
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center border-b border-slate-100 px-6">
            <Target className="mr-2 text-indigo-600" size={24} />
            <span className="text-xl font-bold tracking-tight text-slate-900">Tgt: US</span>
          </div>
          
          <nav className="flex-1 space-y-1 p-4">
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="대시보드" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
            />
            <NavItem 
              icon={<Search size={20} />} 
              label="종목 검색" 
              active={activeTab === 'search'} 
              onClick={() => setActiveTab('search')} 
            />
            <NavItem 
              icon={<History size={20} />} 
              label="투자 복기" 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')} 
            />
            <NavItem 
              icon={<Settings size={20} />} 
              label="설정" 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')} 
            />
          </nav>

          <div className="border-t border-slate-100 p-4">
            <div className="flex items-center rounded-lg p-2 hover:bg-slate-50">
              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                <UserIcon size={18} />
              </div>
              <div className="ml-3 flex-1 overflow-hidden">
                <p className="truncate text-sm font-medium text-slate-900">로컬 사용자</p>
                <p className="truncate text-xs text-slate-500">내 기기에 저장됨</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Bottom Nav (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 border-t border-slate-200 bg-white/80 backdrop-blur-md md:hidden">
        <MobileNavItem 
          icon={<LayoutDashboard size={24} />} 
          active={activeTab === 'dashboard'} 
          onClick={() => setActiveTab('dashboard')} 
        />
        <MobileNavItem 
          icon={<Search size={24} />} 
          active={activeTab === 'search'} 
          onClick={() => setActiveTab('search')} 
        />
        <MobileNavItem 
          icon={<History size={24} />} 
          active={activeTab === 'history'} 
          onClick={() => setActiveTab('history')} 
        />
        <MobileNavItem 
          icon={<Settings size={24} />} 
          active={activeTab === 'settings'} 
          onClick={() => setActiveTab('settings')} 
        />
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full p-4 md:p-8 pb-24 md:pb-8">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {activeTab === 'dashboard' && '내 시나리오'}
              {activeTab === 'search' && '종목 검색'}
              {activeTab === 'history' && '투자 복기'}
              {activeTab === 'settings' && '설정'}
            </h2>
            <p className="text-sm text-slate-500">
              {activeTab === 'dashboard' && `${scenarios.filter(s => s.status === 'active').length}개의 활성 시나리오가 있습니다.`}
              {activeTab === 'search' && '새로운 투자 기회를 찾아보세요.'}
              {activeTab === 'history' && '과거의 나로부터 배우는 시간입니다.'}
            </p>
          </div>
          {activeTab === 'dashboard' && (
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refreshPrices(true)} 
                disabled={isRefreshing}
                className="flex items-center"
              >
                <RefreshCw className={cn("mr-2 h-4 w-4", isRefreshing && "animate-spin")} />
                <span className="hidden sm:inline">새로고침</span>
              </Button>
              <Button onClick={() => setIsAddingScenario(true)} className="hidden md:flex">
                <PlusCircle className="mr-2" size={18} />
                시나리오 추가
              </Button>
            </div>
          )}
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="w-full space-y-6"
            >
              <NasdaqDisplay data={nasdaqData} isLoading={isNasdaqLoading} />

              {apiError && (
                <div className="flex items-center justify-between rounded-xl bg-red-50 p-4 text-red-800 border border-red-100">
                  <div className="flex items-center">
                    <AlertCircle className="mr-3 shrink-0" size={20} />
                    <p className="text-sm font-medium">{apiError}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => refreshPrices(true)}
                      className="text-red-600 hover:bg-red-100 hover:text-red-700"
                    >
                      다시 시도
                    </Button>
                  </div>
                </div>
              )}

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {scenarios.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-20 text-center">
                  <div className="mb-4 rounded-full bg-slate-100 p-4 text-slate-400">
                    <Target size={40} />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900">등록된 시나리오가 없습니다</h3>
                  <p className="mb-6 text-slate-500">첫 번째 목표가를 설정하고 투자를 시작해보세요.</p>
                  <Button onClick={() => setIsAddingScenario(true)}>
                    시나리오 만들기
                  </Button>
                </div>
              ) : (
                scenarios.map((scenario) => (
                  <ScenarioCard 
                    key={scenario.id} 
                    scenario={scenario} 
                    stock={stockData[scenario.ticker]}
                    onClick={() => {
                      setSelectedScenario(scenario);
                      setAiAnalysis(null);
                    }}
                  />
                ))
              )}
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="w-full space-y-6"
            >
              <div className="rounded-2xl bg-indigo-600 p-8 text-white shadow-lg shadow-indigo-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">투자 원칙 성적표</h3>
                    <p className="text-indigo-100">나의 매매 원칙 준수율을 확인하세요.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-black">85%</p>
                    <p className="text-xs text-indigo-200">준수율 (최근 10건)</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                {scenarios.filter(s => s.status === 'completed').length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
                    <History size={32} className="mb-2 text-slate-300" />
                    <p className="text-slate-500">아직 완료된 시나리오가 없습니다.</p>
                  </div>
                ) : (
                  scenarios.filter(s => s.status === 'completed').map(s => (
                    <Card key={s.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="mr-4 rounded-lg bg-emerald-50 p-2 text-emerald-600">
                          <CheckCircle2 size={24} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{s.ticker}</h4>
                          <p className="text-xs text-slate-500">{new Date(s.updatedAt).toLocaleDateString()} 완료</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-slate-900">수익 실현</p>
                        <p className="text-xs text-emerald-600">+12.5%</p>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'search' && (
            <motion.div
              key="search"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="w-full"
            >
              <StockSearch onSelect={(ticker) => {
                setInitialTicker(ticker);
                setIsAddingScenario(true);
              }} />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="w-full space-y-6"
            >
              <Card>
                <h3 className="mb-4 text-lg font-bold text-slate-900">사용자 설정</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-slate-900">푸시 알림</p>
                      <p className="text-xs text-slate-500">목표가 도달 시 알림을 받습니다.</p>
                    </div>
                    <div className="h-6 w-11 rounded-full bg-indigo-600"></div>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-slate-900">다크 모드</p>
                      <p className="text-xs text-slate-500">시스템 설정에 따릅니다.</p>
                    </div>
                    <div className="h-6 w-11 rounded-full bg-slate-200"></div>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-900">Gmail로 시나리오 내보내기</h3>
                  <Mail size={20} className="text-indigo-600" />
                </div>
                <p className="mb-4 text-sm text-slate-500">
                  등록된 활성 시나리오들을 텍스트로 정리하여 내 Gmail로 전송합니다.
                </p>
                
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">수신 이메일 주소</label>
                    {isEditingEmail ? (
                      <div className="flex gap-2">
                        <input 
                          type="email"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          placeholder="example@gmail.com"
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <Button size="sm" onClick={handleSaveEmail}>저장</Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3">
                        <p className="text-sm text-slate-700">{userEmail || '등록된 이메일이 없습니다.'}</p>
                        <button 
                          onClick={() => setIsEditingEmail(true)}
                          className="text-xs font-medium text-indigo-600 hover:underline"
                        >
                          {userEmail ? '변경' : '등록'}
                        </button>
                      </div>
                    )}
                  </div>

                  <Button 
                    variant="primary" 
                    className="w-full py-3"
                    onClick={handleSendEmail}
                    disabled={isSendingEmail || scenarios.filter(s => s.status === 'active').length === 0}
                  >
                    {isSendingEmail ? (
                      <RefreshCw size={18} className="mr-2 animate-spin" />
                    ) : (
                      <Send size={18} className="mr-2" />
                    )}
                    {isSendingEmail ? '리포트 생성 중...' : 'Gmail로 시나리오 전송하기'}
                  </Button>
                  {scenarios.filter(s => s.status === 'active').length === 0 && (
                    <p className="text-center text-[10px] text-rose-500">
                      * 전송할 활성 시나리오가 없습니다.
                    </p>
                  )}
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-900">앱 공유하기</h3>
                  <Share2 size={20} className="text-indigo-600" />
                </div>
                <p className="mb-4 text-sm text-slate-500">
                  동료 투자자들에게 이 앱을 공유하고 함께 원칙 투자를 실천해보세요.
                </p>
                <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="flex-1 truncate text-xs text-slate-600">
                    {sharedUrl}
                  </p>
                  <Button 
                    variant={copied ? 'success' : 'primary'} 
                    size="sm" 
                    onClick={handleCopy}
                    className="shrink-0"
                  >
                    {copied ? <Check size={16} className="mr-1" /> : <Copy size={16} className="mr-1" />}
                    {copied ? '복사됨' : '링크 복사'}
                  </Button>
                </div>
              </Card>

              <div className="mt-12 text-center">
                <p className="text-xs text-slate-400">
                  현재가 정보 출처: Google Search (Gemini API)
                </p>
                <p className="mt-1 text-[10px] text-slate-300">
                  실시간 시세와 차이가 있을 수 있으며, 투자 판단의 참고용으로만 사용하십시오.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Action Button (Mobile) */}
        {activeTab === 'dashboard' && (
          <button 
            onClick={() => setIsAddingScenario(true)}
            className="fixed bottom-20 right-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-200 md:hidden"
          >
            <PlusCircle size={28} />
          </button>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {isAddingScenario && (
          <ScenarioModal 
            onClose={() => {
              setIsAddingScenario(false);
              setInitialTicker('');
              setScenarios(getLocalScenarios()); // Refresh scenarios after add
            }} 
            initialTicker={initialTicker}
          />
        )}
        {isRegisteringApp && (
          <SecuritiesAppModal 
            onClose={() => setIsRegisteringApp(false)}
            onSelect={(app) => {
              saveLocalSecuritiesApp(app);
              setRegisteredApp(app);
              setIsRegisteringApp(false);
            }}
          />
        )}
        {editingScenario && (
          <ScenarioModal 
            onClose={() => {
              setEditingScenario(null);
              setScenarios(getLocalScenarios()); // Refresh scenarios after edit
            }} 
            scenario={editingScenario}
          />
        )}
        {selectedScenario && !isCompleting && (
          <ScenarioDetailModal 
            scenario={selectedScenario} 
            stock={stockData[selectedScenario.ticker]}
            onClose={() => setSelectedScenario(null)}
            isAnalyzing={isAnalyzing}
            aiAnalysis={aiAnalysis}
            onComplete={() => setIsCompleting(true)}
            onDelete={() => handleDeleteScenario(selectedScenario.id)}
            onEdit={() => {
              setEditingScenario(selectedScenario);
              setSelectedScenario(null);
            }}
            onAnalyze={handleAnalyze}
            registeredApp={registeredApp}
            onRegisterApp={() => setIsRegisteringApp(true)}
          />
        )}
        {isCompleting && selectedScenario && (
          <ReviewModal 
            ticker={selectedScenario.ticker}
            onClose={() => setIsCompleting(false)}
            onSubmit={handleComplete}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-components ---

function NasdaqDisplay({ data, isLoading }: { data: StockData | null; isLoading: boolean }) {
  if (isLoading && !data) {
    return (
      <div className="mb-6 flex h-16 w-full animate-pulse items-center justify-between rounded-2xl bg-white px-6 shadow-sm border border-slate-100">
        <div className="h-4 w-24 rounded bg-slate-100" />
        <div className="h-4 w-32 rounded bg-slate-100" />
      </div>
    );
  }

  if (!data) return null;

  const isPositive = data.change >= 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 flex items-center justify-between rounded-2xl bg-white p-4 px-6 shadow-sm border border-slate-100"
    >
      <div className="flex items-center gap-3">
        <div className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl",
          isPositive ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          <TrendingUp size={20} className={cn(!isPositive && "rotate-180")} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">NASDAQ Composite</p>
          <h3 className="text-lg font-black text-slate-900">
            {data.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>
      
      <div className="text-right">
        <div className={cn(
          "flex items-center justify-end gap-1 text-sm font-bold",
          isPositive ? "text-emerald-600" : "text-rose-600"
        )}>
          {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
          <span>{isPositive ? '+' : ''}{data.change.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          <span>({isPositive ? '+' : ''}{data.changePercent.toFixed(2)}%)</span>
        </div>
        <p className="text-[10px] text-slate-400">실시간 지수 (지연 15분)</p>
      </div>
    </motion.div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-all',
        active 
          ? 'bg-indigo-50 text-indigo-700' 
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      )}
    >
      <span className={cn('mr-3', active ? 'text-indigo-600' : 'text-slate-400')}>
        {icon}
      </span>
      {label}
    </button>
  );
}

function MobileNavItem({ icon, active, onClick }: { icon: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex flex-1 flex-col items-center justify-center transition-all',
        active ? 'text-indigo-600' : 'text-slate-400'
      )}
    >
      {icon}
      {active && <motion.div layoutId="activeNav" className="mt-1 h-1 w-1 rounded-full bg-indigo-600" />}
    </button>
  );
}

function ScenarioCard({ scenario, stock, onClick }: { scenario: StockScenario; stock?: StockData; onClick: () => void }) {
  const currentPrice = stock?.price || 0;
  const targetSell = scenario.targetSell || 0;
  const progress = currentPrice > 0 ? Math.min(100, (currentPrice / targetSell) * 100) : 0;
  
  const profitLoss = scenario.buyPrice && currentPrice > 0 
    ? ((currentPrice / scenario.buyPrice - 1) * 100) 
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md"
    >
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{scenario.ticker}</h3>
            <div className="flex items-center gap-2">
              <p className="text-xs text-slate-500">NASDAQ • USD</p>
              {scenario.quantity && (
                <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                  {scenario.quantity}주
                </span>
              )}
            </div>
          </div>
          <Badge variant={scenario.status === 'active' ? 'info' : 'success'}>
            {scenario.status === 'active' ? '모니터링 중' : '완료'}
          </Badge>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">현재가</p>
            <p className="text-2xl font-black text-slate-900 truncate">
              ${currentPrice?.toLocaleString(undefined, { maximumFractionDigits: 4 }) || '---'}
            </p>
          </div>
          <div className="text-right min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">수익률</p>
            {profitLoss !== null ? (
              <p className={cn(
                "text-lg font-bold",
                profitLoss >= 0 ? "text-emerald-600" : "text-red-600"
              )}>
                {profitLoss >= 0 ? '+' : ''}{profitLoss.toFixed(2)}%
              </p>
            ) : (
              <p className="text-lg font-bold text-slate-300">---</p>
            )}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1 border-t border-slate-50 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-slate-400 truncate">매수가</p>
            <p className="text-[11px] font-bold text-slate-700 truncate" title={scenario.buyPrice?.toString()}>
              ${scenario.buyPrice?.toLocaleString(undefined, { maximumFractionDigits: 4 }) || '---'}
            </p>
          </div>
          <div className="min-w-0 text-center">
            <p className="text-[10px] font-medium text-slate-400 truncate">목표가</p>
            <p className="text-[11px] font-bold text-indigo-600 truncate" title={scenario.targetSell?.toString()}>
              ${scenario.targetSell?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[10px] font-medium text-slate-400 truncate">손절가</p>
            <p className="text-[11px] font-bold text-red-500 truncate" title={scenario.stopLoss?.toString()}>
              ${scenario.stopLoss?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <div className="mb-1 flex justify-between text-[10px] font-medium text-slate-400">
            <span>목표가 진행률</span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-indigo-600" 
            />
          </div>
        </div>

        <div className="flex items-center text-sm text-slate-600">
          <StickyNote size={14} className="mr-2 text-slate-400" />
          <p className="truncate italic">"{scenario.memo}"</p>
        </div>
      </div>
      
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3">
        <div className="flex items-center text-xs text-slate-500">
          <BrainCircuit size={14} className="mr-1 text-indigo-500" />
          AI 분석 가능
        </div>
        <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-500" />
      </div>
    </motion.div>
  );
}

function ScenarioModal({ onClose, initialTicker = '', scenario }: { onClose: () => void; initialTicker?: string; scenario?: StockScenario }) {
  const [ticker, setTicker] = useState(scenario?.ticker || initialTicker);
  const [buyPrice, setBuyPrice] = useState(scenario?.buyPrice?.toString() || '');
  const [quantity, setQuantity] = useState(scenario?.quantity?.toString() || '');
  const [targetSell, setTargetSell] = useState(scenario?.targetSell?.toString() || '');
  const [stopLoss, setStopLoss] = useState(scenario?.stopLoss?.toString() || '');
  const [memo, setMemo] = useState(scenario?.memo || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const scenarios = getLocalScenarios();
      
      if (scenario) {
        // Edit existing
        const updatedScenarios = scenarios.map(s => 
          s.id === scenario.id 
            ? { 
                ...s, 
                ticker: ticker.toUpperCase(),
                buyPrice: buyPrice ? parseFloat(buyPrice) : undefined,
                quantity: quantity ? parseFloat(quantity) : undefined,
                targetSell: parseFloat(targetSell),
                stopLoss: parseFloat(stopLoss),
                memo,
                updatedAt: new Date().toISOString()
              } 
            : s
        );
        saveLocalScenarios(updatedScenarios);
      } else {
        // Add new
        const newScenario: StockScenario = {
          id: crypto.randomUUID(),
          uid: 'local-user',
          ticker: ticker.toUpperCase(),
          buyPrice: buyPrice ? parseFloat(buyPrice) : undefined,
          quantity: quantity ? parseFloat(quantity) : undefined,
          targetSell: parseFloat(targetSell),
          stopLoss: parseFloat(stopLoss),
          memo,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        saveLocalScenarios([newScenario, ...scenarios]);
      }
      
      // Trigger a reload in the parent component
      window.dispatchEvent(new Event('storage'));
      
      onClose();
    } catch (error) {
      console.error('Failed to save scenario:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">
            {scenario ? '매매 시나리오 수정' : '새 매매 시나리오 설정'}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">종목 티커 (Ticker)</label>
                <input 
                  required
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  placeholder="예: AAPL, TSLA"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">보유 수량 (Quantity)</label>
                <input 
                  type="number"
                  step="0.0001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">평균 매수가 ($)</label>
                <input 
                  type="number"
                  step="0.01"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">목표 매도가 ($)</label>
                <input 
                  required
                  type="number"
                  step="0.01"
                  value={targetSell}
                  onChange={(e) => setTargetSell(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">손절가 ($)</label>
                <input 
                  required
                  type="number"
                  step="0.01"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">매매 사유 (초심 메모)</label>
              <textarea 
                required
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={3}
                placeholder="이 가격에 팔기로 한 이유를 적어주세요. 감정에 흔들릴 때 큰 도움이 됩니다."
                className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="mt-8 flex gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">취소</Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? '저장 중...' : '시나리오 저장'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ScenarioDetailModal({ scenario, stock, onClose, onAnalyze, aiAnalysis, isAnalyzing, onComplete, onDelete, onEdit, registeredApp, onRegisterApp }: { 
  scenario: StockScenario; 
  stock?: StockData; 
  onClose: () => void; 
  onAnalyze: (ticker: string) => void;
  aiAnalysis: any;
  isAnalyzing: boolean;
  onComplete: () => void;
  onDelete: () => void;
  onEdit: () => void;
  registeredApp: { name: string; scheme: string; packageName?: string; appStoreId?: string } | null;
  onRegisterApp: () => void;
}) {
  const [news, setNews] = useState<any[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const handleLaunchApp = () => {
    if (!registeredApp) {
      onRegisterApp();
      return;
    }

    const { scheme, packageName, appStoreId } = registeredApp;
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isAndroid && packageName) {
      // Android Intent scheme
      const intentUrl = `intent://#Intent;scheme=${scheme.replace('://', '')};package=${packageName};end`;
      window.location.href = intentUrl;
    } else if (isIOS && appStoreId) {
      // iOS scheme with fallback timer
      window.location.href = scheme;
      setTimeout(() => {
        if (confirm('앱이 설치되어 있지 않은 것 같습니다. 앱스토어로 이동할까요?')) {
          window.location.href = `https://apps.apple.com/app/${appStoreId}`;
        }
      }, 2500);
    } else {
      // Generic fallback
      window.location.href = scheme;
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingNews(true);
      setIsLoadingHistory(true);
      try {
        const [newsData, historyData] = await Promise.all([
          getStockNews(scenario.ticker),
          getStockHistory(scenario.ticker)
        ]);
        
        // Translate news titles
        const titles = newsData.slice(0, 5).map((n: any) => n.title);
        const translatedTitles = await translateNewsTitles(titles);
        const translatedNews = newsData.slice(0, 5).map((n: any, i: number) => ({
          ...n,
          title: i < translatedTitles.length ? translatedTitles[i] : n.title
        }));

        setNews(translatedNews);
        setHistory(historyData);
        
        // Automatically trigger AI analysis
        onAnalyze(scenario.ticker);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setIsLoadingNews(false);
        setIsLoadingHistory(false);
      }
    };
    fetchData();
  }, [scenario.ticker, onAnalyze]);

  const chartData = history.map(item => ({
    name: new Date(item.date).toLocaleDateString(),
    price: item.close
  }));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center">
            <h3 className="text-xl font-bold text-slate-900">{scenario.ticker} 상세 시나리오</h3>
            <Badge variant="info" className="ml-3">모니터링 중</Badge>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <PlusCircle className="rotate-45" size={24} />
          </button>
        </div>
        
        <div className="max-h-[85vh] overflow-y-auto p-6">
          <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 md:p-4 min-w-0">
              <p className="mb-1 text-[10px] md:text-xs font-medium text-slate-500 truncate">현재가</p>
              <p className="text-lg md:text-xl font-bold text-slate-900 truncate">
                ${stock?.price?.toLocaleString(undefined, { maximumFractionDigits: 4 }) || '---'}
              </p>
              <p className={cn('text-[10px] md:text-xs', (stock?.change || 0) > 0 ? 'text-emerald-600' : 'text-rose-500')}>
                {stock?.changePercent ? `${stock.changePercent > 0 ? '+' : ''}${stock.changePercent}%` : '--'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 md:p-4 min-w-0">
              <p className="mb-1 text-[10px] md:text-xs font-medium text-slate-500 truncate">평균 매수가</p>
              <p className="text-lg md:text-xl font-bold text-slate-900 truncate" title={scenario.buyPrice?.toString()}>
                ${scenario.buyPrice?.toLocaleString(undefined, { maximumFractionDigits: 4 }) || '---'}
              </p>
              {scenario.buyPrice && stock?.price && (
                <p className={cn('text-[10px] md:text-xs font-bold', (stock.price / scenario.buyPrice - 1) >= 0 ? 'text-emerald-600' : 'text-rose-500')}>
                  {(stock.price / scenario.buyPrice - 1) >= 0 ? '+' : ''}{((stock.price / scenario.buyPrice - 1) * 100).toFixed(2)}%
                </p>
              )}
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 md:p-4 min-w-0">
              <p className="mb-1 text-[10px] md:text-xs font-medium text-emerald-600 truncate">목표가</p>
              <p className="text-lg md:text-xl font-bold text-emerald-700 truncate" title={scenario.targetSell?.toString()}>
                ${scenario.targetSell?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </p>
              <p className="text-[10px] md:text-xs text-emerald-600">
                {stock?.price ? `${((scenario.targetSell! / stock.price - 1) * 100).toFixed(1)}% 남음` : '--'}
              </p>
            </div>
            <div className="rounded-xl border border-rose-100 bg-rose-50 p-3 md:p-4 min-w-0">
              <p className="mb-1 text-[10px] md:text-xs font-medium text-rose-600 truncate">손절가</p>
              <p className="text-lg md:text-xl font-bold text-rose-700 truncate" title={scenario.stopLoss?.toString()}>
                ${scenario.stopLoss?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </p>
              <p className="text-[10px] md:text-xs text-rose-600">
                {stock?.price ? `${((scenario.stopLoss! / stock.price - 1) * 100).toFixed(1)}% 남음` : '--'}
              </p>
            </div>
          </div>

          {scenario.quantity && (
            <div className="mb-6 flex items-center justify-between rounded-xl bg-slate-50 px-6 py-3">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">보유 수량</p>
                  <p className="text-sm font-bold text-slate-900">{scenario.quantity}주</p>
                </div>
                {scenario.buyPrice && (
                  <div>
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">총 투자금</p>
                    <p className="text-sm font-bold text-slate-900">${(scenario.quantity * scenario.buyPrice).toLocaleString()}</p>
                  </div>
                )}
              </div>
              {scenario.buyPrice && stock?.price && (
                <div className="text-right">
                  <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">평가 손익</p>
                  <p className={cn(
                    "text-sm font-bold",
                    (stock.price - scenario.buyPrice) >= 0 ? "text-emerald-600" : "text-rose-500"
                  )}>
                    {(stock.price - scenario.buyPrice) >= 0 ? '+' : ''}${( (stock.price - scenario.buyPrice) * scenario.quantity ).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Chart */}
          <div className="mb-8 h-48 w-full relative">
            {isLoadingHistory ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                  className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent"
                />
              </div>
            ) : null}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="price" stroke="#4f46e5" fillOpacity={1} fill="url(#colorPrice)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mb-8">
            <h4 className="mb-3 flex items-center text-sm font-bold text-slate-900">
              <StickyNote size={16} className="mr-2 text-indigo-600" />
              나의 초심 메모
            </h4>
            <div className="rounded-xl bg-indigo-50/50 p-4 text-slate-700">
              {scenario.memo}
            </div>
          </div>

          <div className="mb-8">
            <h4 className="mb-3 flex items-center text-sm font-bold text-slate-900">
              <Newspaper size={16} className="mr-2 text-indigo-600" />
              최근 뉴스
            </h4>
            <div className="space-y-2">
              {isLoadingNews ? (
                <div className="flex items-center justify-center py-4">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="h-5 w-5 rounded-full border-2 border-indigo-600 border-t-transparent"
                  />
                </div>
              ) : news.length > 0 ? (
                news.map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-100 bg-white p-3 shadow-sm hover:border-indigo-100 transition-colors">
                    <p className="text-sm font-medium text-slate-800 line-clamp-2">{item.title}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">{item.publisher}</span>
                      {item.link && (
                        <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-600 hover:underline">
                          자세히 보기
                        </a>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-4 text-center text-sm text-slate-400">관련 뉴스가 없습니다.</p>
              )}
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="flex items-center text-sm font-bold text-slate-900">
                <BrainCircuit size={16} className="mr-2 text-indigo-600" />
                AI 매매 강도 분석
              </h4>
              <Button variant="outline" size="sm" onClick={() => onAnalyze(scenario.ticker)} disabled={isAnalyzing}>
                {isAnalyzing ? '분석 중...' : '분석 업데이트'}
              </Button>
            </div>
            
            {aiAnalysis ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <Badge variant={aiAnalysis.strength === '강함' || aiAnalysis.strength === 'Strong' ? 'success' : (aiAnalysis.strength === '보통' || aiAnalysis.strength === 'Moderate' ? 'info' : 'warning')}>
                    매매 강도: {aiAnalysis.strength}
                  </Badge>
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">추세: {aiAnalysis.trend}</span>
                </div>
                <p className="mb-4 text-sm leading-relaxed text-slate-700">
                  {aiAnalysis.analysis}
                </p>
                <div className="flex items-start rounded-lg bg-white p-4 shadow-sm">
                  <AlertCircle className="mr-3 mt-0.5 text-indigo-600" size={18} />
                  <div>
                    <p className="text-xs font-bold text-indigo-600">AI 가이드라인</p>
                    <p className="text-sm font-medium text-slate-900">{aiAnalysis.guideline}</p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl border border-slate-200 p-8 text-center">
                <BrainCircuit className="mx-auto mb-3 text-slate-300" size={32} />
                <p className="text-sm text-slate-500">
                  현재 시장 상황을 분석하여 매수/매도 강도를 알려드립니다.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Button 
              variant="secondary" 
              className="w-full py-6"
              onClick={handleLaunchApp}
            >
              <ExternalLink size={18} className="mr-2" />
              {registeredApp ? `${registeredApp.name} 실행` : '증권앱 등록'}
            </Button>
            {registeredApp && (
              <div className="flex flex-col items-center gap-1">
                <button 
                  onClick={onRegisterApp}
                  className="text-xs text-slate-400 hover:text-indigo-600 hover:underline"
                >
                  다른 증권앱으로 변경
                </button>
                <p className="text-[10px] text-slate-400">
                  * 앱이 실행되지 않으면 팝업 차단을 해제하거나 앱 설치 여부를 확인해주세요.
                </p>
              </div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 py-6" onClick={onEdit}>
                시나리오 수정
              </Button>
              <Button variant="outline" className="flex-1 py-6 border-rose-200 text-rose-600 hover:bg-rose-50" onClick={onDelete}>
                삭제
              </Button>
              <Button variant="primary" className="flex-1 py-6 bg-emerald-600 hover:bg-emerald-700" onClick={onComplete}>
                <CheckCircle2 size={18} className="mr-2" />
                목표 달성 완료
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function StockSearch({ onSelect }: { onSelect: (ticker: string) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (!query) return;
    setIsSearching(true);
    try {
      const info = await getStockInfo(query);
      setResults([info]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="티커를 입력하고 Enter를 누르세요 (예: AAPL, TSLA)"
          className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-lg shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        {isSearching && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="h-5 w-5 rounded-full border-2 border-indigo-600 border-t-transparent"
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        {results.map((stock) => (
          <div 
            key={stock.ticker}
            onClick={() => onSelect(stock.ticker)}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-white p-4 transition-all hover:border-indigo-200 hover:shadow-md"
          >
            <div className="flex items-center">
              <div className="mr-4 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 font-bold text-slate-600">
                {stock.ticker[0]}
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{stock.ticker}</h4>
                <p className="text-xs text-slate-500">{stock.summary || 'Stock Info'}</p>
              </div>
            </div>
            <div className="text-right min-w-0">
              <p className="font-bold text-slate-900 truncate">
                ${stock.price?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </p>
              <p className={cn('text-xs font-medium', stock.change > 0 ? 'text-emerald-600' : 'text-rose-500')}>
                {stock.change > 0 ? '+' : ''}{stock.changePercent}%
              </p>
            </div>
          </div>
        ))}
        {query && results.length === 0 && !isSearching && (
          <p className="text-center text-sm text-slate-400">검색 결과가 없습니다. 티커를 정확히 입력해주세요.</p>
        )}
      </div>
    </div>
  );
}

function ReviewModal({ ticker, onClose, onSubmit }: { ticker: string; onClose: () => void; onSubmit: (executed: boolean, reflection: string, rating: number) => void }) {
  const [executed, setExecuted] = useState(true);
  const [reflection, setReflection] = useState('');
  const [rating, setRating] = useState(5);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">{ticker} 매매 복기</h3>
        </div>
        <div className="p-6">
          <div className="space-y-6">
            <div>
              <label className="mb-3 block text-sm font-medium text-slate-700">원칙대로 매매하셨나요?</label>
              <div className="flex gap-3">
                <button 
                  type="button"
                  onClick={() => setExecuted(true)}
                  className={cn("flex-1 rounded-xl border-2 py-3 text-sm font-bold transition-all", executed ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-400")}
                >
                  예, 원칙 준수
                </button>
                <button 
                  type="button"
                  onClick={() => setExecuted(false)}
                  className={cn("flex-1 rounded-xl border-2 py-3 text-sm font-bold transition-all", !executed ? "border-rose-500 bg-rose-50 text-rose-700" : "border-slate-100 text-slate-400")}
                >
                  아니오, 뇌동매매
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">이번 매매에 대한 만족도</label>
              <div className="flex justify-between gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button 
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={cn("flex-1 rounded-lg py-2 text-xl transition-all", rating >= star ? "bg-amber-100 text-amber-500" : "bg-slate-50 text-slate-300")}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">투자 복기 (Lessons Learned)</label>
              <textarea 
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                rows={4}
                placeholder="이번 매매에서 잘한 점과 아쉬운 점을 기록하세요."
                className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="mt-8 flex gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">취소</Button>
            <Button type="button" onClick={() => onSubmit(executed, reflection, rating)} className="flex-1">복기 저장 및 종료</Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function SecuritiesAppModal({ onClose, onSelect }: { onClose: () => void; onSelect: (app: { name: string; scheme: string }) => void }) {
  const apps = [
    { 
      name: '미래에셋증권 (m.Stock)', 
      scheme: 'miraeassetmstock://',
      packageName: 'com.miraeasset.trade',
      appStoreId: 'id1143400347'
    },
    { 
      name: '키움증권 (영웅문S#)', 
      scheme: 'kiwoom.m.heros://',
      packageName: 'com.kiwoom.heros',
      appStoreId: 'id1593922370'
    },
    { 
      name: '삼성증권 (mPOP)', 
      scheme: 'samsungpop://',
      packageName: 'com.samsungpop.mpop',
      appStoreId: 'id386082405'
    },
    { 
      name: '한국투자증권', 
      scheme: 'koreainvestment://',
      packageName: 'com.truefriend.mts',
      appStoreId: 'id441221102'
    },
    { 
      name: 'NH투자증권 (나무)', 
      scheme: 'nhqvnamuh://',
      packageName: 'com.nhqv.namuh',
      appStoreId: 'id1101633475'
    },
    { 
      name: 'KB증권 (M-able)', 
      scheme: 'kbsec-mable://',
      packageName: 'com.kbsec.mable',
      appStoreId: 'id1182301641'
    },
    { 
      name: '신한투자증권 (알파)', 
      scheme: 'shinhaninvest://',
      packageName: 'com.shinhaninvest.alpha',
      appStoreId: 'id418071694'
    },
    { 
      name: '토스증권', 
      scheme: 'toss://',
      packageName: 'viva.republica.toss',
      appStoreId: 'id832031796'
    },
    { 
      name: '카카오페이증권', 
      scheme: 'kakaopay://',
      packageName: 'com.kakaopay.app',
      appStoreId: 'id1372717471'
    },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">증권앱 등록</h3>
          <p className="text-xs text-slate-500">클릭 시 실행할 증권앱을 선택해주세요.</p>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-4">
          <div className="grid gap-2">
            {apps.map((app) => (
              <button
                key={app.name}
                onClick={() => onSelect(app)}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-4 text-left transition-all hover:border-indigo-200 hover:bg-indigo-50/30"
              >
                <span className="font-medium text-slate-800">{app.name}</span>
                <ChevronRight size={16} className="text-slate-300" />
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-100 p-4">
          <Button variant="ghost" className="w-full" onClick={onClose}>
            취소
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
