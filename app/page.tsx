'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'

import Sidebar from './sections/Sidebar'
import Header from './sections/Header'
import DashboardSection from './sections/DashboardSection'
import StockDetailSection from './sections/StockDetailSection'
import PortfolioSection from './sections/PortfolioSection'
import ScreenerSection from './sections/ScreenerSection'
import AlertsSection from './sections/AlertsSection'

const MANAGER_AGENT_ID = '69a52356f92cf455a85ecc4e'
const ALERT_AGENT_ID = '69a5235663b9aae72fb96a39'

type ViewType = 'dashboard' | 'portfolio' | 'screener' | 'alerts' | 'stock-detail'

interface StockData {
  symbol: string; name: string; current_price: number; previous_close: number
  open: number; high: number; low: number; volume: number; market_cap: number
  pe_ratio: number; daily_change_percent: number; weekly_change_percent: number
  fifty_two_week_high: number; fifty_two_week_low: number
  historical_data: Array<{ date: string; open: number; high: number; low: number; close: number; volume: number }>
}

interface NewsArticle {
  title: string; summary: string; source: string; url: string
  published_at: string; related_symbols: string[]; sentiment: string
}

interface AnalysisData {
  symbol: string; name: string
  fundamental_metrics: { pe_ratio: number; market_cap_billions: number; revenue_growth_percent: number; profit_margin_percent: number; debt_to_equity: number; dividend_yield_percent: number }
  screener_data: { price_range_position: number; volume_vs_average: number; relative_strength: number; volatility_index: number }
  educational_insight: string; recommendation: string
}

interface TriggeredAlert {
  symbol: string; condition: string; target_price: number; current_price: number; triggered_at: string; message: string
}

const parseAgentResponse = (result: any) => {
  try {
    let data = result?.response?.result
    if (typeof data === 'string') data = JSON.parse(data)
    if (data?.result && typeof data.result === 'object') data = data.result
    return data
  } catch { return null }
}

const SAMPLE_STOCKS: StockData[] = [
  { symbol: 'NVDA', name: 'NVIDIA Corp', current_price: 875.28, previous_close: 860.12, open: 862.50, high: 882.40, low: 858.20, volume: 42500000, market_cap: 2150000000000, pe_ratio: 65.2, daily_change_percent: 1.76, weekly_change_percent: 4.32, fifty_two_week_high: 974.00, fifty_two_week_low: 390.00, historical_data: [{ date: '02-12', open: 720, high: 735, low: 715, close: 726, volume: 38e6 }, { date: '02-13', open: 726, high: 750, low: 722, close: 745, volume: 41e6 }, { date: '02-14', open: 745, high: 768, low: 740, close: 760, volume: 39e6 }, { date: '02-15', open: 760, high: 790, low: 755, close: 785, volume: 44e6 }, { date: '02-16', open: 785, high: 810, low: 780, close: 800, volume: 46e6 }, { date: '02-19', open: 800, high: 825, low: 795, close: 818, volume: 40e6 }, { date: '02-20', open: 818, high: 845, low: 812, close: 840, volume: 43e6 }, { date: '02-21', open: 840, high: 858, low: 835, close: 852, volume: 41e6 }, { date: '02-22', open: 852, high: 870, low: 848, close: 862, volume: 42e6 }, { date: '02-23', open: 862, high: 885, low: 858, close: 875, volume: 45e6 }] },
  { symbol: 'AAPL', name: 'Apple Inc', current_price: 182.52, previous_close: 181.16, open: 181.30, high: 183.90, low: 180.80, volume: 54200000, market_cap: 2830000000000, pe_ratio: 28.9, daily_change_percent: 0.75, weekly_change_percent: 1.2, fifty_two_week_high: 199.62, fifty_two_week_low: 164.08, historical_data: [{ date: '02-12', open: 177, high: 179, low: 176, close: 178, volume: 50e6 }, { date: '02-14', open: 178, high: 180, low: 177, close: 179, volume: 48e6 }, { date: '02-16', open: 179, high: 181, low: 178, close: 180, volume: 52e6 }, { date: '02-19', open: 180, high: 182, low: 179, close: 181, volume: 55e6 }, { date: '02-21', open: 181, high: 183, low: 180, close: 182, volume: 53e6 }, { date: '02-23', open: 182, high: 184, low: 181, close: 183, volume: 54e6 }] },
  { symbol: 'TSLA', name: 'Tesla Inc', current_price: 193.57, previous_close: 197.41, open: 196.10, high: 198.30, low: 192.40, volume: 98700000, market_cap: 615000000000, pe_ratio: 42.7, daily_change_percent: -1.94, weekly_change_percent: -3.1, fifty_two_week_high: 299.29, fifty_two_week_low: 152.37, historical_data: [{ date: '02-12', open: 198, high: 205, low: 195, close: 202, volume: 90e6 }, { date: '02-14', open: 202, high: 208, low: 200, close: 205, volume: 95e6 }, { date: '02-16', open: 205, high: 207, low: 198, close: 200, volume: 88e6 }, { date: '02-19', open: 200, high: 203, low: 196, close: 198, volume: 92e6 }, { date: '02-21', open: 198, high: 200, low: 193, close: 195, volume: 96e6 }, { date: '02-23', open: 195, high: 198, low: 192, close: 194, volume: 98e6 }] },
  { symbol: 'GOOGL', name: 'Alphabet Inc', current_price: 147.68, previous_close: 146.50, open: 146.80, high: 148.90, low: 146.20, volume: 25600000, market_cap: 1850000000000, pe_ratio: 24.3, daily_change_percent: 0.81, weekly_change_percent: 2.4, fifty_two_week_high: 153.78, fifty_two_week_low: 115.83, historical_data: [{ date: '02-12', open: 140, high: 142, low: 139, close: 141, volume: 22e6 }, { date: '02-14', open: 141, high: 143, low: 140, close: 142, volume: 24e6 }, { date: '02-16', open: 142, high: 144, low: 141, close: 143, volume: 23e6 }, { date: '02-19', open: 143, high: 146, low: 142, close: 145, volume: 26e6 }, { date: '02-21', open: 145, high: 147, low: 144, close: 146, volume: 25e6 }, { date: '02-23', open: 146, high: 149, low: 146, close: 148, volume: 26e6 }] },
  { symbol: 'MSFT', name: 'Microsoft Corp', current_price: 411.22, previous_close: 408.67, open: 409.10, high: 413.50, low: 407.80, volume: 21300000, market_cap: 3060000000000, pe_ratio: 35.8, daily_change_percent: 0.62, weekly_change_percent: 1.8, fifty_two_week_high: 420.82, fifty_two_week_low: 309.45, historical_data: [{ date: '02-12', open: 395, high: 398, low: 393, close: 396, volume: 19e6 }, { date: '02-14', open: 396, high: 400, low: 395, close: 399, volume: 20e6 }, { date: '02-16', open: 399, high: 403, low: 398, close: 402, volume: 21e6 }, { date: '02-19', open: 402, high: 407, low: 401, close: 406, volume: 22e6 }, { date: '02-21', open: 406, high: 410, low: 405, close: 408, volume: 21e6 }, { date: '02-23', open: 408, high: 414, low: 407, close: 411, volume: 21e6 }] },
]

const SAMPLE_ARTICLES: NewsArticle[] = [
  { title: 'NVIDIA Earnings Crush Expectations, AI Revenue Surges 265%', summary: 'NVIDIA reported record quarterly revenue driven by data center demand.', source: 'Reuters', url: '#', published_at: '2h ago', related_symbols: ['NVDA'], sentiment: 'Bullish' },
  { title: 'Apple Vision Pro Sales Show Mixed Results in First Quarter', summary: 'Sales data suggests slower adoption than initially projected.', source: 'Bloomberg', url: '#', published_at: '4h ago', related_symbols: ['AAPL'], sentiment: 'Neutral' },
  { title: 'Tesla Faces Increased Competition in China EV Market', summary: 'Market share pressure mounts as Chinese competitors cut prices.', source: 'CNBC', url: '#', published_at: '6h ago', related_symbols: ['TSLA'], sentiment: 'Bearish' },
  { title: 'Google Cloud Revenue Crosses $10B Quarterly Milestone', summary: 'Cloud growth accelerates with AI workloads driving demand.', source: 'TechCrunch', url: '#', published_at: '8h ago', related_symbols: ['GOOGL'], sentiment: 'Bullish' },
  { title: 'Microsoft Copilot Enterprise Adoption Exceeds Forecasts', summary: 'AI assistant seeing rapid uptake across Fortune 500 companies.', source: 'WSJ', url: '#', published_at: '10h ago', related_symbols: ['MSFT'], sentiment: 'Bullish' },
]

const SAMPLE_ANALYSES: AnalysisData[] = [
  { symbol: 'NVDA', name: 'NVIDIA Corp', fundamental_metrics: { pe_ratio: 65.2, market_cap_billions: 2150, revenue_growth_percent: 122.4, profit_margin_percent: 55.6, debt_to_equity: 0.41, dividend_yield_percent: 0.02 }, screener_data: { price_range_position: 0.83, volume_vs_average: 1.12, relative_strength: 92, volatility_index: 38 }, educational_insight: 'NVIDIA demonstrates exceptionally high revenue growth driven by AI chip demand. The elevated P/E ratio reflects market expectations for continued growth. Key learning: high-growth stocks often trade at premium valuations.', recommendation: 'Strong Buy' },
  { symbol: 'AAPL', name: 'Apple Inc', fundamental_metrics: { pe_ratio: 28.9, market_cap_billions: 2830, revenue_growth_percent: 2.1, profit_margin_percent: 25.3, debt_to_equity: 1.73, dividend_yield_percent: 0.55 }, screener_data: { price_range_position: 0.52, volume_vs_average: 0.95, relative_strength: 61, volatility_index: 18 }, educational_insight: 'Apple shows stable but moderate growth. Its large market cap and dividend make it a blue-chip holding. Key learning: mature tech companies often provide stability and dividends rather than explosive growth.', recommendation: 'Hold' },
  { symbol: 'TSLA', name: 'Tesla Inc', fundamental_metrics: { pe_ratio: 42.7, market_cap_billions: 615, revenue_growth_percent: 3.5, profit_margin_percent: 7.9, debt_to_equity: 0.08, dividend_yield_percent: 0 }, screener_data: { price_range_position: 0.28, volume_vs_average: 1.35, relative_strength: 35, volatility_index: 52 }, educational_insight: 'Tesla shows high volatility and slowing growth amid increased competition. The low debt-to-equity is positive, but margins are compressing. Key learning: high-growth narratives can shift rapidly when competitive dynamics change.', recommendation: 'Hold' },
  { symbol: 'GOOGL', name: 'Alphabet Inc', fundamental_metrics: { pe_ratio: 24.3, market_cap_billions: 1850, revenue_growth_percent: 13.5, profit_margin_percent: 25.7, debt_to_equity: 0.05, dividend_yield_percent: 0 }, screener_data: { price_range_position: 0.84, volume_vs_average: 0.88, relative_strength: 73, volatility_index: 22 }, educational_insight: 'Alphabet maintains strong margins and low debt with solid cloud growth. Its P/E is reasonable for a tech giant. Key learning: companies with diversified revenue streams and low debt often weather market downturns better.', recommendation: 'Buy' },
  { symbol: 'MSFT', name: 'Microsoft Corp', fundamental_metrics: { pe_ratio: 35.8, market_cap_billions: 3060, revenue_growth_percent: 17.6, profit_margin_percent: 35.1, debt_to_equity: 0.35, dividend_yield_percent: 0.73 }, screener_data: { price_range_position: 0.91, volume_vs_average: 0.92, relative_strength: 81, volatility_index: 19 }, educational_insight: 'Microsoft leads in cloud and AI integration, with robust margins and consistent growth. Key learning: companies that can monetize emerging trends while maintaining profitability tend to outperform long-term.', recommendation: 'Buy' },
]

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const AGENTS = [
  { id: '69a52356f92cf455a85ecc4e', name: 'Market Intelligence Coordinator', role: 'Manager' },
  { id: '69a5233496e0e3e22def78ee', name: 'Market Data Agent', role: 'Prices & OHLCV' },
  { id: '69a5233463b9aae72fb96a37', name: 'News Aggregator', role: 'News & Sentiment' },
  { id: '69a5233422f1121a097a442c', name: 'Stock Analysis', role: 'Fundamentals' },
  { id: '69a5235663b9aae72fb96a39', name: 'Price Alert Agent', role: 'Scheduled Alerts' },
]

export default function Page() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [selectedStock, setSelectedStock] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const [stocks, setStocks] = useState<StockData[]>([])
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [analyses, setAnalyses] = useState<AnalysisData[]>([])
  const [marketStatus, setMarketStatus] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')
  const [dashboardSummary, setDashboardSummary] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [lastRefreshed, setLastRefreshed] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)

  const [triggeredAlerts, setTriggeredAlerts] = useState<TriggeredAlert[]>([])
  const [alertCheckLoading, setAlertCheckLoading] = useState(false)
  const [notifications, setNotifications] = useState<Array<{ id: string; message: string; time: string }>>([])

  const displayStocks = sampleMode && stocks.length === 0 ? SAMPLE_STOCKS : stocks
  const displayArticles = sampleMode && articles.length === 0 ? SAMPLE_ARTICLES : articles
  const displayAnalyses = sampleMode && analyses.length === 0 ? SAMPLE_ANALYSES : analyses

  const handleRefresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const result = await callAIAgent(
        'Fetch comprehensive market data, latest news, and analysis for NVDA, AAPL, TSLA, GOOGL, MSFT. Include 2-week historical OHLCV data, current prices, fundamental metrics, screener data, and educational insights.',
        MANAGER_AGENT_ID
      )
      if (result?.success) {
        const data = parseAgentResponse(result)
        if (data) {
          setStocks(Array.isArray(data?.market_data?.stocks) ? data.market_data.stocks : [])
          setMarketStatus(data?.market_data?.market_status ?? '')
          setLastUpdated(data?.market_data?.last_updated ?? '')
          setArticles(Array.isArray(data?.news?.articles) ? data.news.articles : [])
          setAnalyses(Array.isArray(data?.analysis?.analyses) ? data.analysis.analyses : [])
          setDashboardSummary(data?.dashboard_summary ?? '')
          setLastRefreshed(new Date().toLocaleTimeString())
        } else {
          setError('Failed to parse agent response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Agent call failed. Please try again.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setActiveAgentId(null)
    setLoading(false)
  }, [])

  const handleCheckAlerts = useCallback(async (activeAlertsList: any[]) => {
    if (!Array.isArray(activeAlertsList) || activeAlertsList.length === 0) return
    setAlertCheckLoading(true)
    setActiveAgentId(ALERT_AGENT_ID)
    const alertsDesc = activeAlertsList.map((a: any) => `${a?.symbol} ${a?.condition} $${a?.targetPrice}`).join(', ')
    try {
      const result = await callAIAgent(`Check these price alerts: ${alertsDesc}. Report any triggered alerts with current prices.`, ALERT_AGENT_ID)
      if (result?.success) {
        const data = parseAgentResponse(result)
        const triggered = Array.isArray(data?.alerts_triggered) ? data.alerts_triggered : []
        setTriggeredAlerts(triggered)
        if (triggered.length > 0) {
          const newNotifs = triggered.map((t: TriggeredAlert, i: number) => ({
            id: Date.now().toString() + i,
            message: `${t?.symbol ?? ''} ${t?.condition ?? ''} $${t?.target_price ?? ''} triggered`,
            time: new Date().toLocaleTimeString(),
          }))
          setNotifications(prev => [...newNotifs, ...prev])
        }
      }
    } catch {}
    setActiveAgentId(null)
    setAlertCheckLoading(false)
  }, [])

  const handleSelectStock = (symbol: string) => { setSelectedStock(symbol); setCurrentView('stock-detail') }

  const selectedStockData = displayStocks.find(s => s?.symbol === selectedStock) ?? null
  const selectedAnalysis = displayAnalyses.find(a => a?.symbol === selectedStock) ?? null
  const relatedNews = displayArticles.filter(a => Array.isArray(a?.related_symbols) && a.related_symbols.includes(selectedStock))

  const viewTitles: Record<ViewType, string> = {
    dashboard: 'Dashboard', portfolio: 'Portfolio Tracker', screener: 'Stock Screener', alerts: 'Alerts & Monitoring', 'stock-detail': selectedStock || 'Stock Detail',
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <Sidebar currentView={currentView} onNavigate={setCurrentView} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)} notificationCount={notifications.length} />
        <Header onRefresh={handleRefresh} loading={loading} lastRefreshed={lastRefreshed} notificationCount={notifications.length} sidebarCollapsed={sidebarCollapsed} />

        <main className={`pt-14 transition-all duration-200 ${sidebarCollapsed ? 'pl-16' : 'pl-56'}`}>
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">{viewTitles[currentView]}</h2>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Sample Data</span>
                <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>

            {error && (
              <Card className="border border-destructive/40 bg-destructive/10">
                <CardContent className="p-3 flex items-center justify-between">
                  <span className="text-xs text-destructive">{error}</span>
                  <button onClick={() => setError(null)} className="text-[10px] text-destructive underline">Dismiss</button>
                </CardContent>
              </Card>
            )}

            {currentView === 'dashboard' && (
              <DashboardSection stocks={displayStocks} articles={displayArticles} marketStatus={marketStatus || (sampleMode ? 'Open' : '')} lastUpdated={lastUpdated || (sampleMode ? '2024-02-23 16:00 ET' : '')} dashboardSummary={dashboardSummary || (sampleMode ? 'Markets showing mixed signals with tech leading gains. NVDA surges on AI demand while TSLA faces headwinds.' : '')} loading={loading} onSelectStock={handleSelectStock} />
            )}
            {currentView === 'stock-detail' && (
              <StockDetailSection stock={selectedStockData} analysis={selectedAnalysis} relatedNews={relatedNews} onBack={() => setCurrentView('dashboard')} />
            )}
            {currentView === 'portfolio' && (
              <PortfolioSection stocks={displayStocks} onSelectStock={handleSelectStock} />
            )}
            {currentView === 'screener' && (
              <ScreenerSection stocks={displayStocks} analyses={displayAnalyses} onSelectStock={handleSelectStock} />
            )}
            {currentView === 'alerts' && (
              <AlertsSection onCheckAlerts={handleCheckAlerts} triggeredAlerts={triggeredAlerts} alertCheckLoading={alertCheckLoading} notifications={notifications} />
            )}

            <Separator className="bg-border mt-6" />
            <Card className="border border-border bg-card">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground font-medium mb-2">AI Agents Powering StockPulse</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {AGENTS.map(agent => (
                    <div key={agent.id} className="flex items-start gap-2 p-1.5 rounded bg-secondary/50">
                      <div className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40'}`} />
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium text-foreground truncate">{agent.name}</p>
                        <p className="text-[9px] text-muted-foreground truncate">{agent.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
