'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { HiArrowTrendingUp, HiArrowTrendingDown, HiMinus } from 'react-icons/hi2'
import { TbExternalLink } from 'react-icons/tb'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface StockData {
  symbol: string
  name: string
  current_price: number
  previous_close: number
  open: number
  high: number
  low: number
  volume: number
  market_cap: number
  pe_ratio: number
  daily_change_percent: number
  weekly_change_percent: number
  fifty_two_week_high: number
  fifty_two_week_low: number
  historical_data: Array<{ date: string; open: number; high: number; low: number; close: number; volume: number }>
}

interface NewsArticle {
  title: string
  summary: string
  source: string
  url: string
  published_at: string
  related_symbols: string[]
  sentiment: string
}

interface DashboardProps {
  stocks: StockData[]
  articles: NewsArticle[]
  marketStatus: string
  lastUpdated: string
  dashboardSummary: string
  loading: boolean
  onSelectStock: (symbol: string) => void
}

function formatPrice(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatVolume(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toString()
}

function sentimentColor(s: string): string {
  const lower = (s ?? '').toLowerCase()
  if (lower.includes('bull') || lower.includes('positive')) return 'bg-accent text-accent-foreground'
  if (lower.includes('bear') || lower.includes('negative')) return 'bg-destructive text-destructive-foreground'
  return 'bg-muted text-muted-foreground'
}

const CHART_COLORS = [
  'hsl(220, 80%, 60%)',
  'hsl(160, 70%, 50%)',
  'hsl(280, 60%, 60%)',
  'hsl(35, 85%, 55%)',
  'hsl(0, 75%, 55%)',
]

const TIME_RANGES = ['1D', '1W', '2W'] as const

export default function DashboardSection({ stocks, articles, marketStatus, lastUpdated, dashboardSummary, loading, onSelectStock }: DashboardProps) {
  const [selectedChartStock, setSelectedChartStock] = useState(0)
  const [timeRange, setTimeRange] = useState<typeof TIME_RANGES[number]>('2W')

  const safeStocks = Array.isArray(stocks) ? stocks : []
  const safeArticles = Array.isArray(articles) ? articles : []
  const activeStock = safeStocks[selectedChartStock]
  const historicalData = Array.isArray(activeStock?.historical_data) ? activeStock.historical_data : []

  const filteredHistory = (() => {
    if (historicalData.length === 0) return []
    const len = historicalData.length
    if (timeRange === '1D') return historicalData.slice(Math.max(0, len - 1))
    if (timeRange === '1W') return historicalData.slice(Math.max(0, len - 5))
    return historicalData
  })()

  if (loading && safeStocks.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded bg-muted" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <Skeleton className="lg:col-span-3 h-80 rounded bg-muted" />
          <Skeleton className="lg:col-span-2 h-80 rounded bg-muted" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Ticker Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {safeStocks.map((stock, idx) => {
          const pctChange = stock?.daily_change_percent ?? 0
          const isPositive = pctChange >= 0
          return (
            <Card
              key={stock?.symbol ?? idx}
              className="cursor-pointer border border-border bg-card hover:border-primary/40 transition-colors"
              onClick={() => onSelectStock(stock?.symbol ?? '')}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-xs text-foreground">{stock?.symbol ?? '--'}</span>
                  {isPositive ? (
                    <HiArrowTrendingUp className="h-4 w-4 text-accent" />
                  ) : (
                    <HiArrowTrendingDown className="h-4 w-4 text-destructive" />
                  )}
                </div>
                <p className="font-mono text-lg font-semibold text-foreground">${formatPrice(stock?.current_price)}</p>
                <p className={`font-mono text-xs font-medium ${isPositive ? 'text-accent' : 'text-destructive'}`}>
                  {isPositive ? '+' : ''}{pctChange.toFixed(2)}%
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Chart + News */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Chart Panel */}
        <Card className="lg:col-span-3 border border-border bg-card">
          <CardHeader className="pb-2 pt-3 px-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1">
                {safeStocks.map((s, i) => (
                  <button
                    key={s?.symbol ?? i}
                    onClick={() => setSelectedChartStock(i)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${i === selectedChartStock ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}
                  >
                    {s?.symbol ?? '--'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {TIME_RANGES.map((tr) => (
                  <button
                    key={tr}
                    onClick={() => setTimeRange(tr)}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${tr === timeRange ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-semibold text-foreground">{activeStock?.name ?? '--'}</span>
              <span className="font-mono text-sm text-foreground">${formatPrice(activeStock?.current_price)}</span>
            </div>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {filteredHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={filteredHistory} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS[selectedChartStock % CHART_COLORS.length]} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={CHART_COLORS[selectedChartStock % CHART_COLORS.length]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,18%,18%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(220,12%,55%)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(220,12%,55%)' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{ background: 'hsl(220,20%,13%)', border: '1px solid hsl(220,18%,18%)', borderRadius: '2px', fontSize: '11px' }}
                    labelStyle={{ color: 'hsl(220,15%,85%)' }}
                    itemStyle={{ color: 'hsl(220,15%,85%)' }}
                    formatter={(value: number, name: string) => [`$${formatPrice(value)}`, name.charAt(0).toUpperCase() + name.slice(1)]}
                  />
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke={CHART_COLORS[selectedChartStock % CHART_COLORS.length]}
                    fill="url(#chartGrad)"
                    strokeWidth={2}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">
                {loading ? 'Loading chart data...' : 'No historical data available. Click Refresh to load.'}
              </div>
            )}
          </CardContent>
        </Card>

        {/* News Feed */}
        <Card className="lg:col-span-2 border border-border bg-card">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-semibold text-foreground">Market News</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ScrollArea className="h-[290px]">
              {safeArticles.length > 0 ? (
                <div className="px-4 space-y-1">
                  {safeArticles.map((article, i) => (
                    <div key={i}>
                      <div className="py-2">
                        <a
                          href={article?.url ?? '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-foreground hover:text-primary transition-colors leading-snug block"
                        >
                          {article?.title ?? 'Untitled'}
                          <TbExternalLink className="inline ml-1 h-3 w-3 text-muted-foreground" />
                        </a>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted-foreground">{article?.source ?? ''}</span>
                          <span className="text-[10px] text-muted-foreground">{article?.published_at ?? ''}</span>
                          {article?.sentiment && (
                            <Badge className={`text-[9px] px-1.5 py-0 h-4 ${sentimentColor(article.sentiment)}`}>
                              {article.sentiment}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {i < safeArticles.length - 1 && <Separator className="bg-border" />}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-xs p-4">
                  {loading ? 'Loading news...' : 'No news available. Click Refresh to load market news.'}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Market Summary Bar */}
      <Card className="border border-border bg-card">
        <CardContent className="p-3 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Market:</span>
            <Badge variant="outline" className="text-[10px] h-5 border-border">
              {marketStatus || 'Unknown'}
            </Badge>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Last Updated:</span>
            <span className="font-mono text-foreground text-[11px]">{lastUpdated || '--'}</span>
          </div>
          {dashboardSummary && (
            <div className="flex-1 min-w-0">
              <span className="text-muted-foreground">Summary: </span>
              <span className="text-foreground text-[11px]">{dashboardSummary}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
