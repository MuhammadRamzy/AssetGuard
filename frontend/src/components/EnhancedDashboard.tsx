'use client'

import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown, Clock, Zap } from 'lucide-react'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts'

interface EnhancedDashboardProps {
  components: any[]
  loading: boolean
}

export function EnhancedDashboard({ components, loading }: EnhancedDashboardProps) {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  
  const stats = {
    total: components.length,
    healthy: components.filter(c => (c.healthScore || 100) >= 70).length,
    warning: components.filter(c => {
      const score = c.healthScore || 100
      return score >= 40 && score < 70
    }).length,
    critical: components.filter(c => (c.healthScore || 100) < 40).length,
  }

  const avgHealthScore = components.length > 0
    ? components.reduce((sum, c) => sum + (c.healthScore || 0), 0) / components.length
    : 0

  const totalCycles = components.reduce((sum, c) => sum + (c.usage?.totalCycles || 0), 0)
  const avgCyclesPerDay = components.reduce((sum, c) => sum + (c.usage?.averageCyclesPerDay || 0), 0) / components.length || 0

  // Health distribution data
  const healthDistribution = [
    { name: 'Healthy', value: stats.healthy, color: '#10b981' },
    { name: 'Warning', value: stats.warning, color: '#f59e0b' },
    { name: 'Critical', value: stats.critical, color: '#ef4444' },
  ]

  // Component health trend (simulated - in production use historical data)
  const healthTrend = components.slice(0, 10).map((c, idx) => ({
    name: c.componentName?.substring(0, 8) || `C${idx + 1}`,
    health: c.healthScore || 0,
    cycles: c.usage?.totalCycles || 0,
  }))

  // Component type distribution
  const typeDistribution = components.reduce((acc: any, c) => {
    const type = c.componentType || 'Unknown'
    acc[type] = (acc[type] || 0) + 1
    return acc
  }, {})
  const typeChartData = Object.entries(typeDistribution).map(([name, value]) => ({
    name,
    value,
  }))

  const statCards = [
    {
      title: 'Total Components',
      value: stats.total,
      icon: Activity,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      trend: '+12%',
      trendUp: true,
    },
    {
      title: 'Healthy',
      value: stats.healthy,
      icon: CheckCircle,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/30',
      trend: `${stats.total > 0 ? ((stats.healthy / stats.total) * 100).toFixed(1) : 0}%`,
      trendUp: true,
    },
    {
      title: 'Warning',
      value: stats.warning,
      icon: AlertTriangle,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/30',
      trend: `${stats.total > 0 ? ((stats.warning / stats.total) * 100).toFixed(1) : 0}%`,
      trendUp: false,
    },
    {
      title: 'Critical',
      value: stats.critical,
      icon: XCircle,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/30',
      trend: `${stats.total > 0 ? ((stats.critical / stats.total) * 100).toFixed(1) : 0}%`,
      trendUp: false,
    },
    {
      title: 'Avg Health Score',
      value: avgHealthScore.toFixed(1),
      icon: TrendingUp,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
      trend: '+2.3%',
      trendUp: true,
      suffix: '%',
    },
    {
      title: 'Total Cycles',
      value: (totalCycles / 1000).toFixed(1),
      icon: Zap,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
      trend: '+5.2%',
      trendUp: true,
      suffix: 'K',
    },
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-4 bg-industrial-gray rounded w-3/4 mb-3"></div>
              <div className="h-8 bg-industrial-gray rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          const TrendIcon = stat.trendUp ? TrendingUp : TrendingDown
          return (
            <div
              key={index}
              className={`card ${stat.bgColor} border ${stat.borderColor} p-4 card-hover`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <p className="text-gray-400 text-xs font-medium mb-1">{stat.title}</p>
                  <div className="flex items-baseline space-x-2">
                    <p className={`text-2xl font-bold ${stat.color}`}>
                      {stat.value}
                    </p>
                    {stat.suffix && (
                      <span className="text-sm text-gray-500">{stat.suffix}</span>
                    )}
                  </div>
                  <div className="flex items-center space-x-1 mt-1">
                    <TrendIcon className={`h-3 w-3 ${stat.trendUp ? 'text-green-400' : 'text-red-400'}`} />
                    <span className={`text-xs ${stat.trendUp ? 'text-green-400' : 'text-red-400'}`}>
                      {stat.trend}
                    </span>
                  </div>
                </div>
                <Icon className={`h-6 w-6 ${stat.color} opacity-50`} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Health Trend Chart */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Component Health Trend</h3>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="input-field text-sm"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={healthTrend}>
              <defs>
                <linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1d29',
                  border: '1px solid #2d3142',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Area
                type="monotone"
                dataKey="health"
                stroke="#0ea5e9"
                fillOpacity={1}
                fill="url(#colorHealth)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Health Distribution Pie Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Health Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={healthDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {healthDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1d29',
                  border: '1px solid #2d3142',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Component Type Distribution */}
      {typeChartData.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Component Type Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={typeChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1d29',
                  border: '1px solid #2d3142',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="value" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Clock className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Avg Cycles/Day</p>
              <p className="text-xl font-bold text-white">{avgCyclesPerDay.toFixed(0)}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-500/10 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Health Rate</p>
              <p className="text-xl font-bold text-white">
                {stats.total > 0 ? ((stats.healthy / stats.total) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-yellow-500/10 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Attention Needed</p>
              <p className="text-xl font-bold text-white">{stats.warning + stats.critical}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

