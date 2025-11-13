'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save } from 'lucide-react'
import { api } from '@/lib/api'
import Link from 'next/link'

export default function NewComponentPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    componentName: '',
    assetId: '',
    componentType: '',
    expectedLifespanCycles: '10000',
    expectedLifespanDays: '365',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)
      await api.createComponent({
        ...formData,
        expectedLifespanCycles: parseInt(formData.expectedLifespanCycles),
        expectedLifespanDays: parseInt(formData.expectedLifespanDays),
      })
      router.push('/')
    } catch (error) {
      console.error('Error creating component:', error)
      alert('Error creating component')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-industrial-darker">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-6 transition"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Link>

        <div className="card p-6">
          <h1 className="text-2xl font-bold text-white mb-6">Add New Component</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Component Name *
            </label>
            <input
              type="text"
              required
              value={formData.componentName}
              onChange={(e) => setFormData({ ...formData, componentName: e.target.value })}
              className="input-field w-full"
              placeholder="e.g., Main Bearing Assembly"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Asset ID *
            </label>
            <input
              type="text"
              required
              value={formData.assetId}
              onChange={(e) => setFormData({ ...formData, assetId: e.target.value })}
              className="input-field w-full"
              placeholder="e.g., ASSET-001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Component Type
            </label>
            <input
              type="text"
              value={formData.componentType}
              onChange={(e) => setFormData({ ...formData, componentType: e.target.value })}
              className="input-field w-full"
              placeholder="e.g., Bearing, Motor, Pump"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Expected Lifespan (Cycles)
              </label>
              <input
                type="number"
                value={formData.expectedLifespanCycles}
                onChange={(e) => setFormData({ ...formData, expectedLifespanCycles: e.target.value })}
                className="input-field w-full"
                placeholder="10000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Expected Lifespan (Days)
              </label>
              <input
                type="number"
                value={formData.expectedLifespanDays}
                onChange={(e) => setFormData({ ...formData, expectedLifespanDays: e.target.value })}
                className="input-field w-full"
                placeholder="365"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <Link
              href="/"
              className="btn-secondary px-6 py-2"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-6 py-2 flex items-center space-x-2 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{loading ? 'Creating...' : 'Create Component'}</span>
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  )
}

