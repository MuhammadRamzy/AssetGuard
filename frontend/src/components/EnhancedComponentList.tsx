'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RefreshCw, Plus, AlertTriangle, CheckCircle, XCircle, TrendingDown, TrendingUp, Calendar, Zap } from 'lucide-react'
import { api } from '@/lib/api'
import { format } from 'date-fns'

interface EnhancedComponentListProps {
  components: any[]
  loading: boolean
  onRefresh: () => void
}

export function EnhancedComponentList({ components, loading, onRefresh }: EnhancedComponentListProps) {
  const [refreshing, setRefreshing] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')

  const handleRefresh = async () => {
    setRefreshing(true)
    await onRefresh()
    setRefreshing(false)
  }

  const getHealthStatus = (healthScore: number) => {
    if (healthScore >= 70) {
      return {
        icon: CheckCircle,
        color: 'text-green-400',
        bg: 'bg-green-500/20',
        border: 'border-green-500/30',
        label: 'Healthy',
        badge: 'status-healthy',
      }
    } else if (healthScore >= 40) {
      return {
        icon: AlertTriangle,
        color: 'text-yellow-400',
        bg: 'bg-yellow-500/20',
        border: 'border-yellow-500/30',
        label: 'Warning',
        badge: 'status-warning',
      }
    } else {
      return {
        icon: XCircle,
        color: 'text-red-400',
        bg: 'bg-red-500/20',
        border: 'border-red-500/30',
        label: 'Critical',
        badge: 'status-critical',
      }
    }
  }

  if (loading && components.length === 0) {
    return (
      <div className="card p-6">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border border-industrial-gray rounded-lg p-4 animate-pulse">
              <div className="h-4 bg-industrial-gray rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-industrial-gray rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      {/* Header */}
      <div className="p-6 border-b border-industrial-gray">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Components</h2>
            <p className="text-sm text-gray-400 mt-1">
              {components.length} {components.length === 1 ? 'component' : 'components'} found
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-industrial-gray rounded-lg p-1">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded text-sm transition ${
                  viewMode === 'list'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                List
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded text-sm transition ${
                  viewMode === 'grid'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Grid
              </button>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-secondary flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/components/new"
              className="btn-primary flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Component</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
          {components.length === 0 ? (
        <div className="p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-industrial-gray rounded-full mb-4">
            <AlertTriangle className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-gray-400 text-lg mb-2">No components found</p>
          <p className="text-gray-500 text-sm mb-6">
            Try adjusting your search or filters, or add a new component to get started
          </p>
            <Link href="/components/new" className="btn-primary inline-flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Add Component</span>
            </Link>
        </div>
      ) : viewMode === 'list' ? (
        <div className="divide-y divide-industrial-gray">
          {components.map((component) => {
            const healthScore = component.healthScore || 0
            const status = getHealthStatus(healthScore)
            const StatusIcon = status.icon

            return (
              <Link
                key={component.componentId}
                href={`/components/detail?id=${component.componentId}`}
                className="block p-6 hover:bg-industrial-gray/30 transition group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-3">
                      <h3 className="text-lg font-semibold text-white group-hover:text-primary-400 transition">
                        {component.componentName || component.componentId}
                      </h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${status.badge}`}>
                        <StatusIcon className="h-3 w-3 inline mr-1" />
                        {status.label}
                      </span>
                      {component.componentType && (
                        <span className="px-2 py-1 bg-industrial-gray text-gray-300 rounded text-xs">
                          {component.componentType}
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400 mb-1">Health Score</p>
                        <div className="flex items-center space-x-2">
                          <span className={`text-lg font-bold ${status.color}`}>
                            {healthScore.toFixed(1)}%
                          </span>
                          <div className="w-24 h-2 bg-industrial-gray rounded-full overflow-hidden">
                            <div
                              className={`h-full ${status.bg} transition-all`}
                              style={{ width: `${healthScore}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Total Cycles</p>
                        <p className="text-white font-semibold">
                          {(component.usage?.totalCycles || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Remaining Days</p>
                        <p className="text-white font-semibold">
                          {component.remainingDays ? Math.round(component.remainingDays) : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Avg Temperature</p>
                        <p className="text-white font-semibold">
                          {component.usage?.averageTemperature
                            ? `${component.usage.averageTemperature.toFixed(1)}°C`
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Avg Load</p>
                        <p className="text-white font-semibold">
                          {component.usage?.averageLoad
                            ? `${component.usage.averageLoad.toFixed(1)}%`
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Asset ID</p>
                        <p className="text-white font-semibold">{component.assetId || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="ml-6 flex flex-col items-center">
                    <div className="relative w-20 h-20 mb-2">
                      <svg className="w-20 h-20 transform -rotate-90">
                        <circle
                          cx="40"
                          cy="40"
                          r="36"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          className="text-industrial-gray"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="36"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          strokeDasharray={`${(healthScore / 100) * 226} 226`}
                          className={status.color}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className={`text-sm font-bold ${status.color}`}>
                          {Math.round(healthScore)}%
                        </span>
                      </div>
                    </div>
                    {component.lastEvaluated && (
                      <p className="text-xs text-gray-500 text-center">
                        Updated {format(new Date(component.lastEvaluated), 'MMM d')}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {components.map((component) => {
            const healthScore = component.healthScore || 0
            const status = getHealthStatus(healthScore)
            const StatusIcon = status.icon

            return (
              <Link
                key={component.componentId}
                href={`/components/detail?id=${component.componentId}`}
                className="card p-6 card-hover"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-1">
                      {component.componentName || component.componentId}
                    </h3>
                    <p className="text-sm text-gray-400">{component.componentId}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${status.badge}`}>
                    <StatusIcon className="h-3 w-3 inline mr-1" />
                    {status.label}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Health Score</span>
                    <span className={`text-lg font-bold ${status.color}`}>
                      {healthScore.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-industrial-gray rounded-full overflow-hidden">
                    <div
                      className={`h-full ${status.bg} transition-all`}
                      style={{ width: `${healthScore}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400 mb-1">Cycles</p>
                    <p className="text-white font-semibold">
                      {(component.usage?.totalCycles || 0).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 mb-1">Remaining</p>
                    <p className="text-white font-semibold">
                      {component.remainingDays ? `${Math.round(component.remainingDays)}d` : 'N/A'}
                    </p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
