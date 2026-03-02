'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { HiArrowLeft, HiArrowTrendingUp, HiArrowTrendingDown } from 'react-icons/hi2'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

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

interface AnalysisData {
  symbol: string
  name: string
  fundamental_metrics: {
    pe_ratio: number
    market_cap_billions: number
    revenue_growth_percent: number
    profit_margin_percent: number
    debt_to_equity: number
    dividend_yield_percent: number
  }
  screener_data: {
    price_range_position: number
    volume_vs_average: number
    relative_strength: number
    volatility_index: number
  }
  educational_insight: string
  recommendation: string
}

interface NewsArticle {
  title: string
  source: string
  url: string
  sentiment: string
  related_symbols: string[]
}

interface StockDetailProps {
  stock: StockData | null
  analysis: AnalysisData | null
  relatedNews: NewsArticle[]
  onBack: () => void
}

function fmt(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtVol(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T'
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  return n.toLocaleString()
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-xs mt-2 mb-0.5">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-sm mt-2 mb-0.5">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-base mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-3 list-disc text-xs">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-0.5" />
        return <p key={i} className="text-xs leading-relaxed">{line}</p>
      })}
    </div>
  )
}

export default function StockDetailSection({ stock, analysis, relatedNews, onBack }: StockDetailProps) {
  if (!stock) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground text-sm">Stock not found. Please select a stock from the dashboard.</p>
      </div>
    )
  }

  const pctChange = stock?.daily_change_percent ?? 0
  const isPositive = pctChange >= 0
  const historicalData = Array.isArray(stock?.historical_data) ? stock.historical_data : []
  const fiftyTwoHigh = stock?.fifty_two_week_high ?? 1
  const fiftyTwoLow = stock?.fifty_two_week_low ?? 0
  const rangeSpread = fiftyTwoHigh - fiftyTwoLow
  const rangePosition = rangeSpread > 0 ? ((stock?.current_price ?? 0) - fiftyTwoLow) / rangeSpread * 100 : 50
  const safeNews = Array.isArray(relatedNews) ? relatedNews : []
  const fm = analysis?.fundamental_metrics
  const sd = analysis?.screener_data

  const metrics = [
    { label: 'Open', value: '$' + fmt(stock?.open) },
    { label: 'High', value: '$' + fmt(stock?.high) },
    { label: 'Low', value: '$' + fmt(stock?.low) },
    { label: 'Prev Close', value: '$' + fmt(stock?.previous_close) },
    { label: 'Volume', value: fmtVol(stock?.volume) },
    { label: 'Market Cap', value: fmtVol(stock?.market_cap) },
    { label: 'P/E Ratio', value: fmt(stock?.pe_ratio) },
    { label: 'Weekly Chg', value: (stock?.weekly_change_percent ?? 0).toFixed(2) + '%' },
  ]

  const fundamentalMetrics = fm ? [
    { label: 'P/E Ratio', value: fmt(fm.pe_ratio) },
    { label: 'Market Cap', value: (fm.market_cap_billions ?? 0).toFixed(1) + 'B' },
    { label: 'Rev Growth', value: (fm.revenue_growth_percent ?? 0).toFixed(1) + '%' },
    { label: 'Profit Margin', value: (fm.profit_margin_percent ?? 0).toFixed(1) + '%' },
    { label: 'D/E Ratio', value: fmt(fm.debt_to_equity) },
    { label: 'Div Yield', value: (fm.dividend_yield_percent ?? 0).toFixed(2) + '%' },
  ] : []

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <HiArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg font-semibold text-foreground">{stock?.name ?? '--'}</h2>
            <Badge variant="outline" className="text-[10px] border-border">{stock?.symbol ?? '--'}</Badge>
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="font-mono text-2xl font-bold text-foreground">${fmt(stock?.current_price)}</span>
            <span className={`font-mono text-sm font-semibold flex items-center gap-1 ${isPositive ? 'text-accent' : 'text-destructive'}`}>
              {isPositive ? <HiArrowTrendingUp className="h-4 w-4" /> : <HiArrowTrendingDown className="h-4 w-4" />}
              {isPositive ? '+' : ''}{pctChange.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* 52-week range */}
      <Card className="border border-border bg-card">
        <CardContent className="p-3">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
            <span>52W Low: ${fmt(fiftyTwoLow)}</span>
            <span>52-Week Range</span>
            <span>52W High: ${fmt(fiftyTwoHigh)}</span>
          </div>
          <Progress value={Math.min(100, Math.max(0, rangePosition))} className="h-1.5" />
        </CardContent>
      </Card>

      {/* Chart */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-1 pt-3 px-4">
          <CardTitle className="text-sm">Price History</CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          {historicalData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={historicalData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,18%,18%)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(220,12%,55%)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(220,12%,55%)' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'hsl(220,20%,13%)', border: '1px solid hsl(220,18%,18%)', borderRadius: '2px', fontSize: '11px' }} />
                <Line type="monotone" dataKey="close" stroke="hsl(220,80%,60%)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-muted-foreground text-sm">No chart data available</div>
          )}
        </CardContent>
      </Card>

      {/* Metrics + Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Key Metrics */}
        <Card className="border border-border bg-card">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm">Key Metrics</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              {metrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between py-1 border-b border-border">
                  <span className="text-[11px] text-muted-foreground">{m.label}</span>
                  <span className="font-mono text-[11px] text-foreground">{m.value}</span>
                </div>
              ))}
            </div>
            {fundamentalMetrics.length > 0 && (
              <>
                <Separator className="my-3 bg-border" />
                <p className="text-[11px] text-muted-foreground mb-2 font-medium">Fundamental Metrics</p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  {fundamentalMetrics.map((m) => (
                    <div key={m.label} className="flex items-center justify-between py-1 border-b border-border">
                      <span className="text-[11px] text-muted-foreground">{m.label}</span>
                      <span className="font-mono text-[11px] text-foreground">{m.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* AI Insight + News */}
        <div className="space-y-4">
          {analysis?.educational_insight && (
            <Card className="border border-border bg-card">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm">AI Educational Insight</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3">
                {renderMarkdown(analysis.educational_insight)}
                {analysis?.recommendation && (
                  <div className="mt-3 p-2 rounded bg-secondary">
                    <p className="text-[10px] text-muted-foreground mb-0.5">Recommendation</p>
                    <p className="text-xs font-medium text-foreground">{analysis.recommendation}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {safeNews.length > 0 && (
            <Card className="border border-border bg-card">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm">Related News</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 space-y-2">
                {safeNews.slice(0, 4).map((article, i) => (
                  <a key={i} href={article?.url ?? '#'} target="_blank" rel="noopener noreferrer" className="block text-xs text-foreground hover:text-primary transition-colors">
                    {article?.title ?? 'Untitled'} <span className="text-muted-foreground">- {article?.source ?? ''}</span>
                  </a>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
