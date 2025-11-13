'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

interface HealthMetricsProps {
  components: any[]
}

export function HealthMetrics({ components }: HealthMetricsProps) {
  const healthDistribution = [
    { name: 'Healthy (70-100%)', value: components.filter(c => (c.healthScore || 0) >= 70).length, color: '#10b981' },
    { name: 'Warning (40-69%)', value: components.filter(c => {
      const score = c.healthScore || 0
      return score >= 40 && score < 70
    }).length, color: '#f59e0b' },
    { name: 'Critical (<40%)', value: components.filter(c => (c.healthScore || 0) < 40).length, color: '#ef4444' },
  ]

  // Calculate average health over time (simulated - in real app, use historical data)
  const healthTrend = components.slice(0, 10).map((c, index) => ({
    name: c.componentName?.substring(0, 10) || `C${index + 1}`,
    health: c.healthScore || 0,
  }))

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Distribution</h3>
        <ResponsiveContainer width="100%" height={200}>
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
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Trend</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={healthTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="health" stroke="#0ea5e9" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">Avg Health Score</span>
            <span className="font-semibold">
              {components.length > 0
                ? (components.reduce((sum, c) => sum + (c.healthScore || 0), 0) / components.length).toFixed(1)
                : 0}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total Cycles</span>
            <span className="font-semibold">
              {components.reduce((sum, c) => sum + (c.usage?.totalCycles || 0), 0).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Components Monitored</span>
            <span className="font-semibold">{components.length}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

