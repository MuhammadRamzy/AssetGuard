export function Footer() {
  return (
    <footer className="bg-industrial-dark border-t border-industrial-gray mt-12">
      <div className="container mx-auto px-4 py-8 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">AssetGuard Systems</h3>
            <p className="text-gray-400 text-sm">
              Cloud-based asset component health tracking and maintenance alert system.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Team</h3>
            <ul className="text-gray-400 text-sm space-y-2">
              <li>Muhammad Ramzy – 23BCE1623</li>
              <li>Gowshick S – 23BCE1200</li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Resources</h3>
            <ul className="text-gray-400 text-sm space-y-2">
              <li>
                <a href="https://docs.aws.amazon.com" target="_blank" rel="noopener noreferrer" className="hover:text-primary-400 transition">
                  AWS Documentation
                </a>
              </li>
              <li>
                <a href="https://www.iso.org/iso-55001-asset-management.html" target="_blank" rel="noopener noreferrer" className="hover:text-primary-400 transition">
                  ISO 55000 Standards
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-industrial-gray text-center text-gray-400 text-sm">
          <p>&copy; 2024 AssetGuard Systems. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

