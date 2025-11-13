'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { ArrowLeft, Calendar, Activity, AlertTriangle, CheckCircle, XCircle, BarChart3, History } from 'lucide-react'
import { api } from '@/lib/api'
import Link from 'next/link'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

export default function ComponentDetailPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const componentId = searchParams.get('id') || ''
  const [component, setComponent] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'metrics' | 'history' | 'maintenance'>('overview')

  useEffect(() => {
    if (!componentId) {
      setLoading(false)
      return
    }
    loadComponent()
    const interval = setInterval(loadComponent, 30000)
    return () => clearInterval(interval)
  }, [componentId])

  const loadComponent = async () => {
    if (!componentId) return
    try {
      setLoading(true)
      const data = await api.getComponent(componentId)
      setComponent(data)
    } catch (error) {
      console.error('Error loading component:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!componentId) {
    return (
      <div className="min-h-screen bg-industrial-darker">
        <div className="container mx-auto px-4 py-8">
          <div className="card p-8 text-center">
            <p className="text-gray-400">Invalid component ID. Please return to the dashboard and select a component.</p>
            <Link href="/" className="btn-primary inline-flex items-center space-x-2 mt-4">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (loading && !component) {
    return (
      <div className="min-h-screen bg-industrial-darker">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-industrial-gray rounded w-1/4"></div>
            <div className="h-64 bg-industrial-gray rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!component) {
    return (
      <div className="min-h-screen bg-industrial-darker">
        <div className="container mx-auto px-4 py-8">
          <div className="card p-8 text-center">
            <p className="text-gray-400">Component not found.</p>
            <Link href="/" className="btn-primary inline-flex items-center space-x-2 mt-4">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const healthScore = component.healthScore || 0

  const getHealthStatus = (score: number) => {
    if (score >= 70) return { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/30', label: 'Healthy' }
    if (score >= 40) return { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/30', label: 'Warning' }
    return { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/30', label: 'Critical' }
  }

  const status = getHealthStatus(healthScore)
  const StatusIcon = status.icon

  const healthHistory = [
    { date: '2024-01-01', health: 95, cycles: 1000 },
    { date: '2024-01-15', health: 92, cycles: 2500 },
    { date: '2024-02-01', health: 88, cycles: 4000 },
    { date: '2024-02-15', health: 85, cycles: 5500 },
    { date: '2024-03-01', health: 82, cycles: 7000 },
    { date: '2024-03-15', health: 78, cycles: 8500 },
    { date: '2024-04-01', health: healthScore, cycles: component.usage?.totalCycles || 0 },
  ]

  return (
    <div className="min-h-screen bg-industrial-darker">
      <div className="container mx-auto px-4 py-6 lg:px-8">
        <Link href="/" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-6 transition">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Link>

        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-white">
                  {component.componentName || component.componentId}
                </h1>
                <span className={`px-3 py-1 rounded-lg text-sm font-medium border ${status.bg} ${status.border} ${status.color}`}>
                  <StatusIcon className="h-4 w-4 inline mr-1" />
                  {status.label}
                </span>
              </div>
              <p className="text-gray-400">Component ID: {component.componentId}</p>
              {component.assetId && <p className="text-gray-400">Asset ID: {component.assetId}</p>}
            </div>
            <div className="text-right">
              <div className={`text-5xl font-bold ${status.color} mb-2`}>{healthScore.toFixed(1)}%</div>
              <p className="text-sm text-gray-400">Health Score</p>
              <div className="mt-4 w-32 h-2 bg-industrial-gray rounded-full overflow-hidden">
                <div className={`h-full ${status.bg} transition-all`} style={{ width: `${healthScore}%` }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Component Type</p>
              <p className="text-lg font-semibold text-white">{component.componentType || 'N/A'}</p>
            </div>
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Total Cycles</p>
              <p className="text-lg font-semibold text-white">{(component.usage?.totalCycles || 0).toLocaleString()}</p>
            </div>
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Remaining Cycles</p>
              <p className="text-lg font-semibold text-white">{component.remainingCycles ? Math.round(component.remainingCycles).toLocaleString() : 'N/A'}</p>
            </div>
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Remaining Days</p>
              <p className="text-lg font-semibold text-white">{component.remainingDays ? Math.round(component.remainingDays) : 'N/A'}</p>
            </div>
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Avg Temperature</p>
              <p className="text-lg font-semibold text-white">{component.usage?.averageTemperature ? `${component.usage.averageTemperature.toFixed(1)}°C` : 'N/A'}</p>
            </div>
            <div className="p-4 bg-industrial-gray/30 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Avg Load</p>
              <p className="text-lg font-semibold text-white">{component.usage?.averageLoad ? `${component.usage.averageLoad.toFixed(1)}%` : 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex space-x-2 border-b border-industrial-gray">
            <button onClick={() => setActiveTab('overview')} className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition ${activeTab === 'overview' ? 'border-primary-400 text-primary-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
              <Activity className="h-4 w-4" />
              <span className="font-medium">Overview</span>
            </button>
            <button onClick={() => setActiveTab('metrics')} className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition ${activeTab === 'metrics' ? 'border-primary-400 text-primary-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
              <BarChart3 className="h-4 w-4" />
              <span className="font-medium">Metrics</span>
            </button>
            <button onClick={() => setActiveTab('history')} className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition ${activeTab === 'history' ? 'border-primary-400 text-primary-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
              <History className="h-4 w-4" />
              <span className="font-medium">History</span>
            </button>
            <button onClick={() => setActiveTab('maintenance')} className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition ${activeTab === 'maintenance' ? 'border-primary-400 text-primary-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
              <Calendar className="h-4 w-4" />
              <span className="font-medium">Maintenance</span>
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Health Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={healthHistory}>
                    <defs>
                      <linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
                    <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#9ca3af" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1a1d29', border: '1px solid #2d3142', borderRadius: '8px', color: '#fff' }} />
                    <Area type="monotone" dataKey="health" stroke="#0ea5e9" fillOpacity={1} fill="url(#colorHealth)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Usage Metrics</h3>
                <div className="space-y-4">
                  <MetricBar label="Temperature" value={component.usage?.averageTemperature?.toFixed(1)} unit="°C" color="bg-blue-500" percentage={(component.usage?.averageTemperature || 0) / 100 * 100} />
                  <MetricBar label="Load" value={component.usage?.averageLoad?.toFixed(1)} unit="%" color="bg-yellow-500" percentage={component.usage?.averageLoad || 0} />
                  <MetricBar label="Vibration" value={component.usage?.averageVibration?.toFixed(2)} unit="" color="bg-purple-500" percentage={(component.usage?.averageVibration || 0) / 10 * 100} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Detailed Metrics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-4">Cycle Progression</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={healthHistory.slice(-7)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1d29', border: '1px solid #2d3142', borderRadius: '8px', color: '#fff' }} />
                      <Bar dataKey="cycles" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-4">Health vs Cycles</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={healthHistory.slice(-7)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1d29', border: '1px solid #2d3142', borderRadius: '8px', color: '#fff' }} />
                      <Line type="monotone" dataKey="health" stroke="#10b981" strokeWidth={2} />
                      <Line type="monotone" dataKey="cycles" stroke="#0ea5e9" strokeWidth={2} yAxisId="right" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              {component.inspections && component.inspections.length > 0 ? (
                <div className="card p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Inspection History</h3>
                  <div className="space-y-4">
                    {component.inspections.map((inspection: any) => (
                      <div key={inspection.inspectionId} className="border border-industrial-gray rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-white">Inspection {inspection.inspectionId}</p>
                            <p className="text-sm text-gray-400">{format(new Date(inspection.timestamp), 'PPpp')}</p>
                          </div>
                          <span className="px-2 py-1 bg-industrial-gray rounded text-xs">{inspection.status}</span>
                        </div>
                        {inspection.issuesDetected && inspection.issuesDetected.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium text-gray-300 mb-2">Issues Detected:</p>
                            <div className="flex flex-wrap gap-2">
                              {inspection.issuesDetected.map((issue: any, idx: number) => (
                                <span key={idx} className={`px-2 py-1 rounded text-xs ${issue.severity === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : issue.severity === 'major' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                                  {issue.type} ({issue.confidence?.toFixed(0)}%)
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="card p-12 text-center">
                  <p className="text-gray-400">No inspection history available</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'maintenance' && (
            <div className="space-y-6">
              {component.maintenanceSchedules && component.maintenanceSchedules.length > 0 ? (
                <div className="card p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Maintenance Schedules</h3>
                  <div className="space-y-4">
                    {component.maintenanceSchedules.map((schedule: any) => (
                      <div key={schedule.scheduleId} className="border border-industrial-gray rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold text-white">{schedule.maintenanceType}</p>
                            <p className="text-sm text-gray-400 mt-1">Scheduled: {format(new Date(schedule.scheduledDate), 'PPpp')}</p>
                            {schedule.priority && (
                              <span className={`inline-block mt-2 px-2 py-1 rounded text-xs ${schedule.priority === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : schedule.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                                {schedule.priority} priority
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-1 rounded text-xs ${schedule.status === 'completed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : schedule.status === 'scheduled' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'}`}>
                            {schedule.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="card p-12 text-center">
                  <p className="text-gray-400 mb-4">No maintenance schedules</p>
                  <button onClick={() => router.push(`/maintenance?componentId=${componentId}`)} className="btn-primary inline-flex items-center space-x-2">
                    <Calendar className="h-4 w-4" />
                    <span>Schedule Maintenance</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricBar({ label, value, unit, color, percentage }: { label: string; value?: string; unit?: string; color: string; percentage: number }) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <span className="text-sm text-gray-400">{label}</span>
        <span className="text-sm font-semibold text-white">{value ? `${value}${unit || ''}` : 'N/A'}</span>
      </div>
      <div className="w-full h-2 bg-industrial-gray rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(Math.max(percentage, 0), 100)}%` }} />
      </div>
    </div>
  )
}
