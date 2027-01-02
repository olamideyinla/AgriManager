import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, LayoutDashboard, FolderKanban, UserCog, Receipt } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'

export default function InstitutionPortalLayout() {
  const navigate = useNavigate()
  const institution = useInstitutionStore(s => s.institution)
  const signOut = useInstitutionStore(s => s.signOut)

  const handleSignOut = async () => {
    await signOut()
    navigate('/institutions/signin', { replace: true })
  }

  const NAV = [
    { to: '/institutions/portal', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/institutions/portal/programmes', label: 'Programmes', icon: <FolderKanban size={18} />, end: false },
    { to: '/institutions/portal/field-officers', label: 'Field Officers', icon: <UserCog size={18} />, end: false },
    { to: '/institutions/portal/billing', label: 'Billing', icon: <Receipt size={18} />, end: false },
  ]

  return (
    <div className="min-h-dvh bg-gray-50 flex flex-col">
      <header className="bg-primary-700 text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-40">
        <span className="text-xl font-bold">🌾</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm truncate">{institution?.name ?? 'Institution'}</span>
            {institution?.verificationStatus === 'pending' && (
              <span className="text-xs bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full font-bold flex-shrink-0">
                Pending Verification
              </span>
            )}
          </div>
          <p className="text-xs text-primary-300">Institution Portal</p>
        </div>
        <button
          onClick={() => void handleSignOut()}
          title="Sign out"
          className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white"
        >
          <LogOut size={18} />
        </button>
      </header>

      <nav className="bg-white border-b border-gray-200 sticky top-14 z-30">
        <div className="max-w-4xl mx-auto flex overflow-x-auto scrollbar-hide">
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  isActive ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
