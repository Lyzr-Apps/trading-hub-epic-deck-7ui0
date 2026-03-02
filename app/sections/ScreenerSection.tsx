'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { HiArrowTrendingUp, HiArrowTrendingDown, HiAdjustmentsHorizontal } from 'react-icons/hi2'

interface StockData {
  symbol: string
  name: string
  current_price: number
  daily_change_percent: number
  weekly_change_percent: number
  volume: number
  market_cap: number
  pe_ratio: number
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
  recommendation: string
}

interface ScreenerProps {
  stocks: StockData[]
  analyses: AnalysisData[]
  onSelectStock: (symbol: string) => void
}

type SortKey = 'symbol' | 'current_price' | 'daily_change_percent' | 'volume' | 'market_cap' | 'pe_ratio'

function fmt(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtCompact(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return '--'
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T'
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  return n.toLocaleString()
}

export default function ScreenerSection({ stocks, analyses, onSelectStock }: ScreenerProps) {
  const safeStocks = Array.isArray(stocks) ? stocks : []
  const safeAnalyses = Array.isArray(analyses) ? analyses : []

  const [priceRange, setPriceRange] = useState([0, 2000])
  const [changeRange, setChangeRange] = useState([-20, 20])
  const [sortKey, setSortKey] = useState<SortKey>('symbol')
  const [sortAsc, setSortAsc] = useState(true)
  const [showFilters, setShowFilters] = useState(true)

  const getAnalysis = (symbol: string) => safeAnalyses.find(a => a?.symbol === symbol)

  const filtered = useMemo(() => {
    return safeStocks
      .filter(s => {
        const price = s?.current_price ?? 0
        const change = s?.daily_change_percent ?? 0
        return price >= priceRange[0] && price <= priceRange[1] && change >= changeRange[0] && change <= changeRange[1]
      })
      .sort((a, b) => {
        const av = a?.[sortKey] ?? 0
        const bv = b?.[sortKey] ?? 0
        if (typeof av === 'string' && typeof bv === 'string') {
          return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
        }
        return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number)
      })
  }, [safeStocks, priceRange, changeRange, sortKey, sortAsc])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(true)
    }
  }

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return ''
    return sortAsc ? ' ^' : ' v'
  }

  if (safeStocks.length === 0) {
    return (
      <Card className="border border-border bg-card">
        <CardContent className="py-12 text-center text-muted-foreground text-xs">
          No stock data available. Click Refresh in the header to load market data for the screener.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <HiAdjustmentsHorizontal className="h-4 w-4 text-muted-foreground" />
              Filters
            </CardTitle>
            <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? 'Hide' : 'Show'}
            </Button>
          </div>
        </CardHeader>
        {showFilters && (
          <CardContent className="px-4 pb-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] text-muted-foreground">Price Range</label>
                  <span className="font-mono text-[10px] text-foreground">${priceRange[0]} - ${priceRange[1]}</span>
                </div>
                <Slider
                  value={priceRange}
                  onValueChange={setPriceRange}
                  min={0}
                  max={2000}
                  step={10}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] text-muted-foreground">Daily Change %</label>
                  <span className="font-mono text-[10px] text-foreground">{changeRange[0]}% to {changeRange[1]}%</span>
                </div>
                <Slider
                  value={changeRange}
                  onValueChange={setChangeRange}
                  min={-20}
                  max={20}
                  step={0.5}
                  className="w-full"
                />
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">{filtered.length} of {safeStocks.length} stocks match filters</p>
          </CardContent>
        )}
      </Card>

      {/* Results Table */}
      <Card className="border border-border bg-card">
        <CardContent className="px-0 pb-0 pt-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-[10px] text-muted-foreground h-8 cursor-pointer" onClick={() => handleSort('symbol')}>Symbol{sortIndicator('symbol')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right cursor-pointer" onClick={() => handleSort('current_price')}>Price{sortIndicator('current_price')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right cursor-pointer" onClick={() => handleSort('daily_change_percent')}>Change{sortIndicator('daily_change_percent')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right cursor-pointer" onClick={() => handleSort('volume')}>Volume{sortIndicator('volume')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right cursor-pointer" onClick={() => handleSort('market_cap')}>Mkt Cap{sortIndicator('market_cap')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right cursor-pointer" onClick={() => handleSort('pe_ratio')}>P/E{sortIndicator('pe_ratio')}</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right">RS</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Vol Idx</TableHead>
                <TableHead className="text-[10px] text-muted-foreground h-8">Rec</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((stock) => {
                const analysis = getAnalysis(stock?.symbol ?? '')
                const pctChange = stock?.daily_change_percent ?? 0
                const isPos = pctChange >= 0
                return (
                  <TableRow key={stock?.symbol ?? ''} className="border-border hover:bg-secondary/50 cursor-pointer" onClick={() => onSelectStock(stock?.symbol ?? '')}>
                    <TableCell className="py-2">
                      <div>
                        <span className="text-xs font-semibold text-foreground">{stock?.symbol ?? '--'}</span>
                        <span className="text-[10px] text-muted-foreground block">{stock?.name ?? ''}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">${fmt(stock?.current_price)}</TableCell>
                    <TableCell className={`text-xs font-mono text-right py-2 ${isPos ? 'text-accent' : 'text-destructive'}`}>
                      <span className="flex items-center justify-end gap-0.5">
                        {isPos ? <HiArrowTrendingUp className="h-3 w-3" /> : <HiArrowTrendingDown className="h-3 w-3" />}
                        {isPos ? '+' : ''}{pctChange.toFixed(2)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">{fmtCompact(stock?.volume)}</TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">{fmtCompact(stock?.market_cap)}</TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">{fmt(stock?.pe_ratio)}</TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">{analysis?.screener_data?.relative_strength != null ? analysis.screener_data.relative_strength.toFixed(1) : '--'}</TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">{analysis?.screener_data?.volatility_index != null ? analysis.screener_data.volatility_index.toFixed(1) : '--'}</TableCell>
                    <TableCell className="py-2">
                      {analysis?.recommendation ? (
                        <Badge variant="outline" className="text-[9px] border-border">{analysis.recommendation}</Badge>
                      ) : '--'}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {filtered.length === 0 && (
            <div className="py-8 text-center text-muted-foreground text-xs">No stocks match current filters. Adjust the filters above.</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
