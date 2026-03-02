'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { HiPlus, HiTrash, HiArrowTrendingUp, HiArrowTrendingDown } from 'react-icons/hi2'
import { TbCurrencyDollar, TbChartLine, TbCalendar } from 'react-icons/tb'

interface StockData {
  symbol: string
  name: string
  current_price: number
  daily_change_percent: number
}

interface Position {
  id: string
  symbol: string
  shares: number
  buyPrice: number
  date: string
}

interface PortfolioProps {
  stocks: StockData[]
  onSelectStock: (symbol: string) => void
}

const SYMBOLS = ['NVDA', 'AAPL', 'TSLA', 'GOOGL', 'MSFT']
const STORAGE_KEY = 'stockpulse_portfolio'

function loadPositions(): Position[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function savePositions(positions: Position[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
}

function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function PortfolioSection({ stocks, onSelectStock }: PortfolioProps) {
  const [positions, setPositions] = useState<Position[]>([])
  const [form, setForm] = useState({ symbol: '', shares: '', buyPrice: '', date: '' })
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    setPositions(loadPositions())
  }, [])

  useEffect(() => {
    if (mounted) savePositions(positions)
  }, [positions, mounted])

  const safeStocks = Array.isArray(stocks) ? stocks : []

  const getCurrentPrice = (symbol: string): number => {
    const stock = safeStocks.find(s => s?.symbol === symbol)
    return stock?.current_price ?? 0
  }

  const getDailyChange = (symbol: string): number => {
    const stock = safeStocks.find(s => s?.symbol === symbol)
    return stock?.daily_change_percent ?? 0
  }

  const handleAdd = () => {
    if (!form.symbol || !form.shares || !form.buyPrice) return
    const newPos: Position = {
      id: Date.now().toString(),
      symbol: form.symbol,
      shares: parseFloat(form.shares),
      buyPrice: parseFloat(form.buyPrice),
      date: form.date || new Date().toISOString().slice(0, 10),
    }
    setPositions(prev => [...prev, newPos])
    setForm({ symbol: '', shares: '', buyPrice: '', date: '' })
  }

  const handleDelete = (id: string) => {
    setPositions(prev => prev.filter(p => p.id !== id))
  }

  const totalValue = positions.reduce((sum, p) => sum + p.shares * getCurrentPrice(p.symbol), 0)
  const totalCost = positions.reduce((sum, p) => sum + p.shares * p.buyPrice, 0)
  const totalPnL = totalValue - totalCost
  const totalPnLPercent = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0

  const dayChange = positions.reduce((sum, p) => {
    const price = getCurrentPrice(p.symbol)
    const pct = getDailyChange(p.symbol)
    const prevPrice = price / (1 + pct / 100)
    return sum + (price - prevPrice) * p.shares
  }, 0)

  const summaryCards = [
    { label: 'Total Value', value: '$' + fmt(totalValue), icon: <TbCurrencyDollar className="h-4 w-4" /> },
    { label: 'Total P&L', value: (totalPnL >= 0 ? '+$' : '-$') + fmt(Math.abs(totalPnL)), sub: (totalPnLPercent >= 0 ? '+' : '') + totalPnLPercent.toFixed(2) + '%', positive: totalPnL >= 0, icon: <TbChartLine className="h-4 w-4" /> },
    { label: "Day's Change", value: (dayChange >= 0 ? '+$' : '-$') + fmt(Math.abs(dayChange)), positive: dayChange >= 0, icon: <HiArrowTrendingUp className="h-4 w-4" /> },
    { label: 'Holdings', value: positions.length.toString(), icon: <TbCalendar className="h-4 w-4" /> },
  ]

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((card) => (
          <Card key={card.label} className="border border-border bg-card">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-muted-foreground">{card.icon}</span>
                <span className="text-[11px] text-muted-foreground">{card.label}</span>
              </div>
              <p className={`font-mono text-lg font-semibold ${'positive' in card ? (card.positive ? 'text-accent' : 'text-destructive') : 'text-foreground'}`}>
                {card.value}
              </p>
              {'sub' in card && card.sub && (
                <p className={`font-mono text-[11px] ${card.positive ? 'text-accent' : 'text-destructive'}`}>{card.sub}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Position Form */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm">Add Position</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32">
              <label className="text-[10px] text-muted-foreground mb-1 block">Stock</label>
              <Select value={form.symbol} onValueChange={(v) => setForm(prev => ({ ...prev, symbol: v }))}>
                <SelectTrigger className="h-8 text-xs bg-input border-border">
                  <SelectValue placeholder="Symbol" />
                </SelectTrigger>
                <SelectContent>
                  {SYMBOLS.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-24">
              <label className="text-[10px] text-muted-foreground mb-1 block">Shares</label>
              <Input
                type="number"
                placeholder="100"
                className="h-8 text-xs bg-input border-border"
                value={form.shares}
                onChange={(e) => setForm(prev => ({ ...prev, shares: e.target.value }))}
              />
            </div>
            <div className="w-28">
              <label className="text-[10px] text-muted-foreground mb-1 block">Buy Price ($)</label>
              <Input
                type="number"
                step="0.01"
                placeholder="150.00"
                className="h-8 text-xs bg-input border-border"
                value={form.buyPrice}
                onChange={(e) => setForm(prev => ({ ...prev, buyPrice: e.target.value }))}
              />
            </div>
            <div className="w-32">
              <label className="text-[10px] text-muted-foreground mb-1 block">Date</label>
              <Input
                type="date"
                className="h-8 text-xs bg-input border-border"
                value={form.date}
                onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={!form.symbol || !form.shares || !form.buyPrice}
              className="h-8 text-xs gap-1"
            >
              <HiPlus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Holdings Table */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm">Holdings</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {positions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-[10px] text-muted-foreground h-8">Stock</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Shares</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Avg Buy</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Current</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">P&L</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Return</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {positions.map((pos) => {
                  const curPrice = getCurrentPrice(pos.symbol)
                  const pnl = (curPrice - pos.buyPrice) * pos.shares
                  const returnPct = pos.buyPrice > 0 ? ((curPrice - pos.buyPrice) / pos.buyPrice) * 100 : 0
                  const isPos = pnl >= 0
                  return (
                    <TableRow key={pos.id} className="border-border hover:bg-secondary/50 cursor-pointer" onClick={() => onSelectStock(pos.symbol)}>
                      <TableCell className="text-xs font-medium py-2">
                        {pos.symbol}
                        <span className="text-[10px] text-muted-foreground ml-1">{pos.date}</span>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-right py-2">{pos.shares}</TableCell>
                      <TableCell className="text-xs font-mono text-right py-2">${fmt(pos.buyPrice)}</TableCell>
                      <TableCell className="text-xs font-mono text-right py-2">{curPrice > 0 ? '$' + fmt(curPrice) : '--'}</TableCell>
                      <TableCell className={`text-xs font-mono text-right py-2 ${isPos ? 'text-accent' : 'text-destructive'}`}>
                        {isPos ? '+' : ''}{curPrice > 0 ? '$' + fmt(pnl) : '--'}
                      </TableCell>
                      <TableCell className={`text-xs font-mono text-right py-2 ${isPos ? 'text-accent' : 'text-destructive'}`}>
                        {curPrice > 0 ? (isPos ? '+' : '') + returnPct.toFixed(2) + '%' : '--'}
                      </TableCell>
                      <TableCell className="py-2">
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(pos.id) }}>
                          <HiTrash className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center text-muted-foreground text-xs">
              No positions yet. Add your first holding above to start tracking your portfolio.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
