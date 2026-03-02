'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { HiChartBar, HiBriefcase, HiFunnel, HiBell, HiChevronLeft, HiChevronRight } from 'react-icons/hi2'
import { TbActivity } from 'react-icons/tb'

type ViewType = 'dashboard' | 'portfolio' | 'screener' | 'alerts' | 'stock-detail'

interface SidebarProps {
  currentView: ViewType
  onNavigate: (view: ViewType) => void
  collapsed: boolean
  onToggleCollapse: () => void
  notificationCount: number
}

const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <HiChartBar className="h-5 w-5" /> },
  { id: 'portfolio', label: 'Portfolio', icon: <HiBriefcase className="h-5 w-5" /> },
  { id: 'screener', label: 'Screener', icon: <HiFunnel className="h-5 w-5" /> },
  { id: 'alerts', label: 'Alerts', icon: <HiBell className="h-5 w-5" /> },
]

export default function Sidebar({ currentView, onNavigate, collapsed, onToggleCollapse, notificationCount }: SidebarProps) {
  return (
    <aside
      className={`fixed left-0 top-0 h-screen z-40 flex flex-col border-r border-border transition-all duration-200 ${collapsed ? 'w-16' : 'w-56'}`}
      style={{ background: 'hsl(220 24% 8%)' }}
    >
      <div className={`flex items-center h-14 px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <TbActivity className="h-6 w-6 text-primary" />
            <span className="font-sans font-semibold text-sm tracking-tight text-foreground">StockPulse</span>
          </div>
        )}
        {collapsed && <TbActivity className="h-6 w-6 text-primary" />}
        <Button variant="ghost" size="icon" onClick={onToggleCollapse} className="h-7 w-7 text-muted-foreground hover:text-foreground">
          {collapsed ? <HiChevronRight className="h-4 w-4" /> : <HiChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <Separator className="bg-border" />

      <nav className="flex-1 py-3 px-2 space-y-1">
        {navItems.map((item) => {
          const isActive = currentView === item.id || (item.id === 'dashboard' && currentView === 'stock-detail')
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-3 w-full rounded px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'} ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <span className="relative">
                {item.icon}
                {item.id === 'alerts' && notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-destructive text-[8px] text-white flex items-center justify-center font-bold">{notificationCount > 9 ? '9+' : notificationCount}</span>
                )}
              </span>
              {!collapsed && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="px-3 pb-4">
        <Separator className="bg-border mb-3" />
        {!collapsed && (
          <p className="text-[10px] text-muted-foreground leading-tight">AI-powered market intelligence and learning platform</p>
        )}
      </div>
    </aside>
  )
}
