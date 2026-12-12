import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navItemClass = (tab: ActiveTab) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white sm:text-lg">StagePass</span>
            <p className="hidden text-[11px] text-slate-400 sm:block">Live Events &amp; Ticketing</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={navItemClass('events')}
          >
            <CalendarDays className="h-4 w-4 shrink-0" />
            Upcoming Events
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            className={navItemClass('bookings')}
          >
            <Ticket className="h-4 w-4 shrink-0" />
            My Bookings
          </button>

          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={navItemClass('admin')}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Admin Console
            </button>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium text-white">{user.name}</p>
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                user.role === 'ADMIN'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
