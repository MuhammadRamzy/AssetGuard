'use client'

import { useState } from 'react'
import { Search, Filter, X, ChevronDown } from 'lucide-react'

interface SearchAndFiltersProps {
  onSearch: (query: string) => void
  onFilter: (filters: FilterState) => void
  onSort: (sortBy: string) => void
}

interface FilterState {
  status: string
  type: string
  healthRange: string
}

export function SearchAndFilters({ onSearch, onFilter, onSort }: SearchAndFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    type: 'all',
    healthRange: 'all',
  })

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    onSearch(value)
  }

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    const newFilters = { ...filters, [key]: value }
    setFilters(newFilters)
    onFilter(newFilters)
  }

  const clearFilters = () => {
    const emptyFilters = { status: 'all', type: 'all', healthRange: 'all' }
    setFilters(emptyFilters)
    onFilter(emptyFilters)
    setSearchQuery('')
    onSearch('')
  }

  const hasActiveFilters = filters.status !== 'all' || filters.type !== 'all' || filters.healthRange !== 'all' || searchQuery

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search components by name, ID, or asset..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="input-field w-full pl-10 pr-10"
        />
        {searchQuery && (
          <button
            onClick={() => handleSearch('')}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filters Toggle */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center space-x-2 text-gray-400 hover:text-white transition"
        >
          <Filter className="h-4 w-4" />
          <span className="text-sm font-medium">Filters</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-primary-400 hover:text-primary-300 transition"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="card p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="input-field w-full"
              >
                <option value="all">All Status</option>
                <option value="healthy">Healthy</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Component Type</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="input-field w-full"
              >
                <option value="all">All Types</option>
                <option value="Bearing">Bearing</option>
                <option value="Motor">Motor</option>
                <option value="Pump">Pump</option>
                <option value="Fan">Fan</option>
                <option value="Valve">Valve</option>
                <option value="Sensor">Sensor</option>
              </select>
            </div>

            {/* Health Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Health Range</label>
              <select
                value={filters.healthRange}
                onChange={(e) => handleFilterChange('healthRange', e.target.value)}
                className="input-field w-full"
              >
                <option value="all">All Ranges</option>
                <option value="high">High (70-100%)</option>
                <option value="medium">Medium (40-69%)</option>
                <option value="low">Low (0-39%)</option>
              </select>
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Sort By</label>
            <select
              onChange={(e) => onSort(e.target.value)}
              className="input-field w-full"
              defaultValue="name"
            >
              <option value="name">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="health">Health Score (High-Low)</option>
              <option value="health-desc">Health Score (Low-High)</option>
              <option value="cycles">Total Cycles (High-Low)</option>
              <option value="recent">Recently Updated</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}

