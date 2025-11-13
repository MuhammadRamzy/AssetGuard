'use client'

import { useEffect, useState, useMemo } from 'react'
import { EnhancedDashboard } from '@/components/EnhancedDashboard'
import { EnhancedComponentList } from '@/components/EnhancedComponentList'
import { SearchAndFilters } from '@/components/SearchAndFilters'
import { AlertNotification } from '@/components/AlertNotification'
import { api } from '@/lib/api'
import { Activity } from 'lucide-react'

export default function Home() {
  const [components, setComponents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState({ status: 'all', type: 'all', healthRange: 'all' })
  const [sortBy, setSortBy] = useState('name')
  const [alerts, setAlerts] = useState<any[]>([])

  useEffect(() => {
    loadComponents()
    // Set up polling for real-time updates (every 30 seconds)
    const interval = setInterval(loadComponents, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadComponents = async () => {
    try {
      setLoading(true)
      const data = await api.getComponents()
      const loadedComponents = data.components || []
      setComponents(loadedComponents)
      
      // Generate alerts for critical components
      const criticalComponents = loadedComponents.filter((c: any) => (c.healthScore || 100) < 40)
      if (criticalComponents.length > 0) {
        const newAlerts = criticalComponents.map((c: any) => ({
          id: `alert-${c.componentId}-${Date.now()}`,
          type: 'critical' as const,
          title: 'Critical Component Alert',
          message: `Component ${c.componentName || c.componentId} requires immediate attention`,
          componentId: c.componentId,
          componentName: c.componentName,
          timestamp: new Date(),
        }))
        setAlerts(newAlerts)
      }
    } catch (error) {
      console.error('Error loading components:', error)
    } finally {
      setLoading(false)
    }
  }

  // Filter and sort components
  const filteredAndSortedComponents = useMemo(() => {
    let filtered = [...components]

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(c =>
        c.componentName?.toLowerCase().includes(query) ||
        c.componentId?.toLowerCase().includes(query) ||
        c.assetId?.toLowerCase().includes(query) ||
        c.componentType?.toLowerCase().includes(query)
      )
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(c => {
        const score = c.healthScore || 100
        if (filters.status === 'healthy') return score >= 70
        if (filters.status === 'warning') return score >= 40 && score < 70
        if (filters.status === 'critical') return score < 40
        return true
      })
    }

    // Type filter
    if (filters.type !== 'all') {
      filtered = filtered.filter(c => c.componentType === filters.type)
    }

    // Health range filter
    if (filters.healthRange !== 'all') {
      filtered = filtered.filter(c => {
        const score = c.healthScore || 100
        if (filters.healthRange === 'high') return score >= 70
        if (filters.healthRange === 'medium') return score >= 40 && score < 70
        if (filters.healthRange === 'low') return score < 40
        return true
      })
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.componentName || a.componentId).localeCompare(b.componentName || b.componentId)
        case 'name-desc':
          return (b.componentName || b.componentId).localeCompare(a.componentName || a.componentId)
        case 'health':
          return (b.healthScore || 0) - (a.healthScore || 0)
        case 'health-desc':
          return (a.healthScore || 0) - (b.healthScore || 0)
        case 'cycles':
          return (b.usage?.totalCycles || 0) - (a.usage?.totalCycles || 0)
        case 'recent':
          return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
        default:
          return 0
      }
    })

    return filtered
  }, [components, searchQuery, filters, sortBy])

  return (
    <div className="min-h-screen bg-industrial-darker">
      <div className="container mx-auto px-4 py-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-primary-600/20 rounded-lg">
                  <Activity className="h-6 w-6 text-primary-400" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">
                    AssetGuard Systems
                  </h1>
                  <p className="text-gray-400 text-sm mt-1">
                    Asset Component Health Tracking & Maintenance Alerts
                  </p>
                </div>
              </div>
            </div>
            <AlertNotification alerts={alerts} />
          </div>
        </div>

        {/* Enhanced Dashboard */}
        <div className="mb-8">
          <EnhancedDashboard components={components} loading={loading} />
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <SearchAndFilters
            onSearch={setSearchQuery}
            onFilter={setFilters}
            onSort={setSortBy}
          />
        </div>

        {/* Component List */}
        <EnhancedComponentList
          components={filteredAndSortedComponents}
          loading={loading}
          onRefresh={loadComponents}
        />
      </div>
    </div>
  )
}

