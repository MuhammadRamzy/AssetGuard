'use client'

import { useState, useEffect } from 'react'
import { AlertTriangle, X, Bell, CheckCircle, XCircle } from 'lucide-react'

interface Alert {
  id: string
  type: 'critical' | 'warning' | 'info' | 'success'
  title: string
  message: string
  componentId?: string
  componentName?: string
  timestamp: Date
}

interface AlertNotificationProps {
  alerts?: Alert[]
}

export function AlertNotification({ alerts: propAlerts }: AlertNotificationProps) {
  const [alerts, setAlerts] = useState<Alert[]>(propAlerts || [])
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (propAlerts) {
      setAlerts(propAlerts)
      setUnreadCount(propAlerts.length)
    }
  }, [propAlerts])

  const removeAlert = (id: string) => {
    setAlerts(alerts.filter(a => a.id !== id))
    setUnreadCount(Math.max(0, unreadCount - 1))
  }

  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return <XCircle className="h-5 w-5 text-red-400" />
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-400" />
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-400" />
      default:
        return <AlertTriangle className="h-5 w-5 text-blue-400" />
    }
  }

  const getAlertColor = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return 'border-red-500/30 bg-red-500/10'
      case 'warning':
        return 'border-yellow-500/30 bg-yellow-500/10'
      case 'success':
        return 'border-green-500/30 bg-green-500/10'
      default:
        return 'border-blue-500/30 bg-blue-500/10'
    }
  }

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-400 hover:text-white transition"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="absolute right-0 top-12 w-96 card border border-industrial-gray z-50 max-h-[600px] overflow-hidden flex flex-col">
          <div className="p-4 border-b border-industrial-gray flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Alerts & Notifications</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="overflow-y-auto flex-1">
            {alerts.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No alerts at this time</p>
              </div>
            ) : (
              <div className="divide-y divide-industrial-gray">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 border-l-4 ${getAlertColor(alert.type)} hover:bg-industrial-gray/50 transition`}
                  >
                    <div className="flex items-start space-x-3">
                      {getAlertIcon(alert.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-white">{alert.title}</p>
                            <p className="text-xs text-gray-400 mt-1">{alert.message}</p>
                            {alert.componentName && (
                              <p className="text-xs text-primary-400 mt-1">
                                Component: {alert.componentName}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-2">
                              {new Date(alert.timestamp).toLocaleString()}
                            </p>
                          </div>
                          <button
                            onClick={() => removeAlert(alert.id)}
                            className="text-gray-400 hover:text-white ml-2"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {alerts.length > 0 && (
            <div className="p-3 border-t border-industrial-gray">
              <button
                onClick={() => {
                  setAlerts([])
                  setUnreadCount(0)
                }}
                className="text-sm text-primary-400 hover:text-primary-300 w-full text-center"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}

