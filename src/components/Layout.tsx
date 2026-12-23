import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCaptureDrafts, useOpenReminders } from '../lib/hooks'
import { flushCaptures } from '../lib/captureOutbox'
import { isDueNow } from '../lib/utils'
import { Icon } from './Icon'

const TABS = [
  { to: '/', label: 'Catch Up', icon: 'home' },
  { to: '/contacts', label: 'Contacts', icon: 'users' },
  { to: '/network', label: 'Network', icon: 'share' },
  { to: '/inbox', label: 'Inbox', icon: 'inbox' },
  { to: '/reminders', label: 'Reminders', icon: 'bell' },
  { to: '/settings', label: 'Settings', icon: 'sliders' },
]

function Badge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="absolute -top-1 -right-2 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[0.625rem] font-bold grid place-items-center">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function Layout() {
  const { data: reminders } = useOpenReminders()
  const dueCount = (reminders ?? []).filter(isDueNow).length
  const { data: captures } = useCaptureDrafts()
  const inboxCount = (captures ?? []).length
  const location = useLocation()
  const queryClient = useQueryClient()

  // In-app alerting: badge the installed app icon (PWA badging API) with due count.
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => void; clearAppBadge?: () => void }
    if (dueCount > 0) nav.setAppBadge?.(dueCount)
    else nav.clearAppBadge?.()
  }, [dueCount])

  // Captures queued on this phone go out whenever they can: on opening the
  // app, on coming back to it, and the moment the connection returns — so
  // something said in a lift reaches the inbox without anyone pressing retry.
  useEffect(() => {
    const send = () => {
      if (!navigator.onLine) return
      void flushCaptures().then((r) => {
        if (r.status === 'sent') void queryClient.invalidateQueries({ queryKey: ['captureDrafts'] })
      })
    }
    const onVisible = () => document.visibilityState === 'visible' && send()
    send()
    window.addEventListener('online', send)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', send)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [queryClient])

  // Realtime: any change made on another device invalidates local caches.
  useEffect(() => {
    const channel = supabase
      .channel('db-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => queryClient.invalidateQueries())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  // The banner can be put away until something new falls due: closing it
  // remembers how many were due (for this browser session), and it comes back
  // only when that number goes up.
  const [dismissedAt, setDismissedAt] = useState(() => Number(sessionStorage.getItem('crm-banner-dismissed') ?? 0))
  const dismissBanner = () => {
    sessionStorage.setItem('crm-banner-dismissed', String(dueCount))
    setDismissedAt(dueCount)
  }
  const showBanner =
    dueCount > dismissedAt && location.pathname !== '/' && location.pathname !== '/reminders'
  // Not on the capture screen itself, and not on the network chart, where it
  // would sit on top of the selection panel that has to stay in view.
  const showCaptureButton = location.pathname !== '/capture' && location.pathname !== '/network'

  return (
    <div className="min-h-screen md:pl-56">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-56 flex-col border-r border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center gap-2 px-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 grid place-items-center">
            <Icon name="users" className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold">Personal CRM</span>
        </div>
        <nav className="space-y-1">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-indigo-600/20 text-indigo-300' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`
              }
            >
              <span className="relative">
                <Icon name={t.icon} className="w-5 h-5" />
                {t.label === 'Reminders' && <Badge count={dueCount} />}
                {t.label === 'Inbox' && <Badge count={inboxCount} />}
              </span>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Overdue banner — persistent in-app alert, shown on every screen except Catch Up/Reminders */}
      {showBanner && (
        <div className="flex items-center border-b border-amber-500/30 bg-amber-500/10 text-sm">
          <NavLink to="/" className="flex-1 flex items-center justify-center gap-2 py-2 px-4 text-slate-200 hover:text-slate-100">
            <Icon name="bell" className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {dueCount} reminder{dueCount === 1 ? '' : 's'} need{dueCount === 1 ? 's' : ''} your attention
              <span className="ml-1 underline underline-offset-2">Catch up →</span>
            </span>
          </NavLink>
          <button onClick={dismissBanner} className="p-2 mr-1 text-slate-400 hover:text-slate-200" aria-label="Hide until another reminder is due">
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Full width beside the sidebar — the content sizes itself, so wide
          screens get more room rather than a narrow centred column. */}
      <main className={`w-full px-4 sm:px-6 lg:px-8 py-6 ${showCaptureButton ? 'pb-36' : 'pb-24'} md:pb-10`}>
        <Outlet />
      </main>

      {/* One tap from anywhere to start talking. Phone only — on a laptop the
          keyboard is right there, and it's in the Inbox header too. */}
      {showCaptureButton && (
        <NavLink
          to="/capture"
          className="md:hidden fixed right-4 z-20 w-14 h-14 rounded-full bg-indigo-600 text-white grid place-items-center shadow-lg shadow-black/40 active:bg-indigo-500"
          style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom))' }}
          aria-label="Capture by voice"
        >
          <Icon name="mic" className="w-6 h-6" />
        </NavLink>
      )}

      {/* Mobile bottom tabs */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t border-slate-800 bg-slate-900/95 backdrop-blur flex pb-[env(safe-area-inset-bottom)]">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] font-medium ${
                isActive ? 'text-indigo-400' : 'text-slate-500'
              }`
            }
          >
            <span className="relative">
              <Icon name={t.icon} className="w-5 h-5" />
              {t.label === 'Reminders' && <Badge count={dueCount} />}
              {t.label === 'Inbox' && <Badge count={inboxCount} />}
            </span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
