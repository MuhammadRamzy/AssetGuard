'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RefreshCw, Plus, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { format } from 'date-fns'

interface ComponentListProps {
  components: any[]
  loading: boolean
  onRefresh: () => void
}

export function ComponentList({ components, loading, onRefresh }: ComponentListProps) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await onRefresh()
    setRefreshing(false)
  }

  const getHealthStatus = (healthScore: number) => {
    if (healthScore >= 70) {
      return { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', label: 'Healthy' }
    } else if (healthScore >= 40) {
      return { icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50', label: 'Warning' }
    } else {
      return { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Critical' }
    }
  }

  if (loading && components.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Components</h2>
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border rounded-lg p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">Components</h2>
          <div className="flex space-x-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/components/new"
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Component</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="divide-y">
        {components.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>No components found. Add your first component to get started.</p>
          </div>
        ) : (
          components.map((component) => {
            const healthScore = component.healthScore || 0
            const status = getHealthStatus(healthScore)
            const StatusIcon = status.icon

            return (
              <Link
                key={component.componentId}
                href={`/components/detail?id=${component.componentId}`}
                className="block p-6 hover:bg-gray-50 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {component.componentName || component.componentId}
                      </h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${status.bg} ${status.color}`}>
                        <StatusIcon className="h-3 w-3 inline mr-1" />
                        {status.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Health Score:</span>{' '}
                        <span className="font-bold">{healthScore.toFixed(1)}%</span>
                      </div>
                      <div>
                        <span className="font-medium">Type:</span>{' '}
                        {component.componentType || 'N/A'}
                      </div>
                      <div>
                        <span className="font-medium">Cycles:</span>{' '}
                        {component.usage?.totalCycles || 0}
                      </div>
                      <div>
                        <span className="font-medium">Remaining Days:</span>{' '}
                        {component.remainingDays ? Math.round(component.remainingDays) : 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="w-16 h-16 rounded-full border-4 border-gray-200 relative">
                      <svg className="w-16 h-16 transform -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          className="text-gray-200"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                          strokeDasharray={`${(healthScore / 100) * 175.9} 175.9`}
                          className={status.color}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className={`text-xs font-bold ${status.color}`}>
                          {Math.round(healthScore)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}

