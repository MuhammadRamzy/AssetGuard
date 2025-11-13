import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const api = {
  // Components
  getComponents: async () => {
    const response = await apiClient.get('/components')
    return response.data
  },

  getComponent: async (componentId: string) => {
    const response = await apiClient.get(`/components/${componentId}`)
    return response.data
  },

  createComponent: async (component: any) => {
    const response = await apiClient.post('/components', component)
    return response.data
  },

  updateComponent: async (componentId: string, updates: any) => {
    const response = await apiClient.put(`/components/${componentId}`, updates)
    return response.data
  },

  deleteComponent: async (componentId: string) => {
    const response = await apiClient.delete(`/components/${componentId}`)
    return response.data
  },

  // Usage Tracking
  updateUsage: async (usageData: any) => {
    const response = await apiClient.post('/usage', usageData)
    return response.data
  },

  // Maintenance
  scheduleMaintenance: async (maintenanceData: any) => {
    const response = await apiClient.post('/maintenance', {
      action: 'schedule',
      ...maintenanceData,
    })
    return response.data
  },

  completeMaintenance: async (scheduleId: string, notes?: string) => {
    const response = await apiClient.post('/maintenance', {
      action: 'complete',
      scheduleId,
      notes,
    })
    return response.data
  },

  // Inspections
  analyzeImage: async (componentId: string, imageData: any) => {
    const response = await apiClient.post('/inspections', {
      componentId,
      ...imageData,
    })
    return response.data
  },
}

