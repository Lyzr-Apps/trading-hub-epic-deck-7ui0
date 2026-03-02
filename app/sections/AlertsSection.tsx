'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { HiPlus, HiTrash, HiBell, HiPlay, HiClock } from 'react-icons/hi2'
import { TbAlertTriangle } from 'react-icons/tb'
import { listSchedules, pauseSchedule, resumeSchedule, triggerScheduleNow, cronToHuman, getScheduleLogs } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'

interface Alert {
  id: string
  symbol: string
  condition: 'above' | 'below'
  targetPrice: number
  status: 'active' | 'triggered'
  createdAt: string
  triggeredAt?: string
  message?: string
}

interface AlertsProps {
  onCheckAlerts: (alerts: Alert[]) => void
  triggeredAlerts: Array<{ symbol: string; condition: string; target_price: number; current_price: number; triggered_at: string; message: string }>
  alertCheckLoading: boolean
  notifications: Array<{ id: string; message: string; time: string }>
}

const SYMBOLS = ['NVDA', 'AAPL', 'TSLA', 'GOOGL', 'MSFT']
const ALERTS_KEY = 'stockpulse_alerts'
const SCHEDULE_ID = '69a5235c25d4d77f732fed52'

function loadAlerts(): Alert[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(ALERTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function saveAlerts(alerts: Alert[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts))
}

export default function AlertsSection({ onCheckAlerts, triggeredAlerts, alertCheckLoading, notifications }: AlertsProps) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [form, setForm] = useState({ symbol: '', condition: 'above' as 'above' | 'below', targetPrice: '' })
  const [mounted, setMounted] = useState(false)

  // Schedule state
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [scheduleId, setScheduleId] = useState(SCHEDULE_ID)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [triggerStatus, setTriggerStatus] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    setAlerts(loadAlerts())
    loadScheduleData()
  }, [])

  useEffect(() => {
    if (mounted) saveAlerts(alerts)
  }, [alerts, mounted])

  // Process triggered alerts from agent
  useEffect(() => {
    if (!Array.isArray(triggeredAlerts) || triggeredAlerts.length === 0) return
    setAlerts(prev => {
      const updated = [...prev]
      triggeredAlerts.forEach(ta => {
        const idx = updated.findIndex(a => a.symbol === ta?.symbol && a.status === 'active' && a.condition === ta?.condition)
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], status: 'triggered', triggeredAt: ta?.triggered_at ?? new Date().toISOString(), message: ta?.message ?? '' }
        }
      })
      return updated
    })
  }, [triggeredAlerts])

  const loadScheduleData = async () => {
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      const result = await listSchedules()
      if (result.success && Array.isArray(result.schedules)) {
        const found = result.schedules.find(s => s.id === scheduleId)
        if (found) setSchedule(found)
      }
      const logsResult = await getScheduleLogs(scheduleId, { limit: 5 })
      if (logsResult.success && Array.isArray(logsResult.executions)) {
        setLogs(logsResult.executions)
      }
    } catch (e) {
      setScheduleError('Failed to load schedule')
    }
    setScheduleLoading(false)
  }

  const handleToggleSchedule = async () => {
    if (!schedule) return
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      if (schedule.is_active) {
        await pauseSchedule(scheduleId)
      } else {
        await resumeSchedule(scheduleId)
      }
      const result = await listSchedules()
      if (result.success && Array.isArray(result.schedules)) {
        const found = result.schedules.find(s => s.id === scheduleId)
        if (found) setSchedule(found)
      }
    } catch (e) {
      setScheduleError('Failed to toggle schedule')
    }
    setScheduleLoading(false)
  }

  const handleTriggerNow = async () => {
    setScheduleLoading(true)
    setTriggerStatus(null)
    try {
      const result = await triggerScheduleNow(scheduleId)
      setTriggerStatus(result.success ? 'Triggered successfully' : (result.error ?? 'Failed'))
      await loadScheduleData()
    } catch {
      setTriggerStatus('Failed to trigger')
    }
    setScheduleLoading(false)
  }

  const handleAdd = () => {
    if (!form.symbol || !form.targetPrice) return
    const newAlert: Alert = {
      id: Date.now().toString(),
      symbol: form.symbol,
      condition: form.condition,
      targetPrice: parseFloat(form.targetPrice),
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setAlerts(prev => [...prev, newAlert])
    setForm({ symbol: '', condition: 'above', targetPrice: '' })
  }

  const handleDelete = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id))
  }

  const activeAlerts = alerts.filter(a => a.status === 'active')
  const triggeredList = alerts.filter(a => a.status === 'triggered')
  const safeNotifications = Array.isArray(notifications) ? notifications : []

  return (
    <div className="space-y-4">
      {/* Create Alert */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <HiBell className="h-4 w-4 text-primary" />
            Create Price Alert
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-28">
              <label className="text-[10px] text-muted-foreground mb-1 block">Stock</label>
              <Select value={form.symbol} onValueChange={(v) => setForm(prev => ({ ...prev, symbol: v }))}>
                <SelectTrigger className="h-8 text-xs bg-input border-border">
                  <SelectValue placeholder="Symbol" />
                </SelectTrigger>
                <SelectContent>
                  {SYMBOLS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-28">
              <label className="text-[10px] text-muted-foreground mb-1 block">Condition</label>
              <Select value={form.condition} onValueChange={(v) => setForm(prev => ({ ...prev, condition: v as 'above' | 'below' }))}>
                <SelectTrigger className="h-8 text-xs bg-input border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Above</SelectItem>
                  <SelectItem value="below">Below</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-28">
              <label className="text-[10px] text-muted-foreground mb-1 block">Target Price ($)</label>
              <Input
                type="number"
                step="0.01"
                placeholder="200.00"
                className="h-8 text-xs bg-input border-border"
                value={form.targetPrice}
                onChange={(e) => setForm(prev => ({ ...prev, targetPrice: e.target.value }))}
              />
            </div>
            <Button size="sm" onClick={handleAdd} disabled={!form.symbol || !form.targetPrice} className="h-8 text-xs gap-1">
              <HiPlus className="h-3.5 w-3.5" /> Set Alert
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onCheckAlerts(activeAlerts)}
              disabled={alertCheckLoading || activeAlerts.length === 0}
              className="h-8 text-xs gap-1 border-border"
            >
              {alertCheckLoading ? <HiClock className="h-3.5 w-3.5 animate-spin" /> : <TbAlertTriangle className="h-3.5 w-3.5" />}
              Check Now
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm">Active Alerts ({activeAlerts.length})</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {activeAlerts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-[10px] text-muted-foreground h-8">Stock</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8">Condition</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Target</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8">Created</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeAlerts.map(alert => (
                  <TableRow key={alert.id} className="border-border">
                    <TableCell className="text-xs font-medium py-2">{alert.symbol}</TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className="text-[9px] border-border">{alert.condition}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">${alert.targetPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-[10px] text-muted-foreground py-2">{alert.createdAt}</TableCell>
                    <TableCell className="py-2">
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(alert.id)}>
                        <HiTrash className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-8 text-center text-muted-foreground text-xs">No active alerts. Create one above to get started.</div>
          )}
        </CardContent>
      </Card>

      {/* Triggered Alerts */}
      {triggeredList.length > 0 && (
        <Card className="border border-border bg-card">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm">Triggered Alerts ({triggeredList.length})</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-[10px] text-muted-foreground h-8">Stock</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8">Condition</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 text-right">Target</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8">Triggered</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8">Message</TableHead>
                  <TableHead className="text-[10px] text-muted-foreground h-8 w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {triggeredList.map(alert => (
                  <TableRow key={alert.id} className="border-border">
                    <TableCell className="text-xs font-medium py-2">{alert.symbol}</TableCell>
                    <TableCell className="py-2">
                      <Badge className="text-[9px] bg-destructive/20 text-destructive border-0">{alert.condition}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-right py-2">${alert.targetPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-[10px] text-muted-foreground py-2">{alert.triggeredAt ?? '--'}</TableCell>
                    <TableCell className="text-[10px] text-muted-foreground py-2 max-w-[200px] truncate">{alert.message ?? '--'}</TableCell>
                    <TableCell className="py-2">
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(alert.id)}>
                        <HiTrash className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Schedule Management */}
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <HiClock className="h-4 w-4 text-primary" />
            Automated Price Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3 space-y-3">
          {scheduleLoading && !schedule ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-full bg-muted rounded" />
              <Skeleton className="h-6 w-3/4 bg-muted rounded" />
            </div>
          ) : schedule ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground font-medium">Schedule Status</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'No schedule'} (UTC)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">{schedule.is_active ? 'Active' : 'Paused'}</span>
                  <Switch
                    checked={schedule.is_active}
                    onCheckedChange={handleToggleSchedule}
                    disabled={scheduleLoading}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={schedule.is_active ? 'default' : 'outline'} className={`text-[9px] ${schedule.is_active ? 'bg-accent text-accent-foreground' : 'border-border text-muted-foreground'}`}>
                  {schedule.is_active ? 'ACTIVE' : 'PAUSED'}
                </Badge>
                {schedule.next_run_time && (
                  <span className="text-[10px] text-muted-foreground">Next run: {schedule.next_run_time}</span>
                )}
                {schedule.last_run_at && (
                  <span className="text-[10px] text-muted-foreground">Last run: {schedule.last_run_at}</span>
                )}
              </div>

              <Separator className="bg-border" />

              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleTriggerNow} disabled={scheduleLoading} className="h-7 text-[10px] gap-1 border-border">
                  <HiPlay className="h-3 w-3" /> Trigger Now
                </Button>
                <Button size="sm" variant="ghost" onClick={loadScheduleData} disabled={scheduleLoading} className="h-7 text-[10px]">
                  Refresh
                </Button>
                {triggerStatus && <span className="text-[10px] text-muted-foreground">{triggerStatus}</span>}
              </div>

              {/* Execution Logs */}
              {logs.length > 0 && (
                <>
                  <Separator className="bg-border" />
                  <p className="text-[10px] text-muted-foreground font-medium">Recent Executions</p>
                  <ScrollArea className="max-h-[120px]">
                    <div className="space-y-1">
                      {logs.map((log, i) => (
                        <div key={log?.id ?? i} className="flex items-center gap-2 text-[10px] py-1 border-b border-border">
                          <Badge className={`h-4 text-[8px] ${log?.success ? 'bg-accent/20 text-accent border-0' : 'bg-destructive/20 text-destructive border-0'}`}>
                            {log?.success ? 'OK' : 'FAIL'}
                          </Badge>
                          <span className="text-muted-foreground font-mono">{log?.executed_at ?? '--'}</span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </>
              )}
            </>
          ) : (
            <div className="text-xs text-muted-foreground">
              {scheduleError ?? 'Schedule not found. It may not have been created yet.'}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
