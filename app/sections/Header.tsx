'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { HiArrowPath, HiBell } from 'react-icons/hi2'
import { TbActivity } from 'react-icons/tb'

interface HeaderProps {
  onRefresh: () => void
  loading: boolean
  lastRefreshed: string | null
  notificationCount: number
  sidebarCollapsed: boolean
}

export default function Header({ onRefresh, loading, lastRefreshed, notificationCount, sidebarCollapsed }: HeaderProps) {
  return (
    <header
      className={`fixed top-0 right-0 z-30 h-14 border-b border-border flex items-center justify-between px-4 transition-all duration-200 ${sidebarCollapsed ? 'left-16' : 'left-56'}`}
      style={{ background: 'hsl(220 25% 7% / 0.95)', backdropFilter: 'blur(8px)' }}
    >
      <div className="flex items-center gap-3">
        <TbActivity className="h-5 w-5 text-primary md:hidden" />
        <h1 className="text-sm font-semibold text-foreground font-sans">StockPulse</h1>
        <span className="hidden sm:inline text-xs text-muted-foreground">Market Dashboard</span>
      </div>

      <div className="flex items-center gap-3">
        {lastRefreshed && (
          <span className="hidden md:inline text-[11px] text-muted-foreground font-mono">
            Updated {lastRefreshed}
          </span>
        )}

        <div className="relative">
          <HiBell className="h-5 w-5 text-muted-foreground" />
          {notificationCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-4 min-w-[16px] px-1 text-[9px] bg-destructive text-white border-0 flex items-center justify-center">
              {notificationCount}
            </Badge>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          className="h-8 text-xs gap-1.5 border-border bg-secondary hover:bg-muted"
        >
          <HiArrowPath className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Fetching...' : 'Refresh'}
        </Button>
      </div>
    </header>
  )
}
