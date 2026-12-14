import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { CREST_IMAGE } from '../engine/seed';
import { getMemberBalance } from '../engine/skillswap';
import type { AppState } from '../engine/types';
import { Avatar } from './Avatar';

export type NavTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor' | 'leaderboard';

interface TopNavProps {
  state: AppState;
  activeTab: NavTab;
  isCloudMode: boolean;
  onSelectTab: (tab: NavTab) => void;
  onSwitchMember: (memberId: string) => void;
  onSignOutCloud: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor', label: 'Mentor Desk' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export function TopNav({
  state,
  activeTab,
  isCloudMode,
  onSelectTab,
  onSwitchMember,
  onSignOutCloud,
}: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);
  const activeMember = state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);

  return (
    <header className="sticky top-0 z-40 border-b border-[#0B1F4B]/12 dark:border-[#2E4F94]/45 bg-[#F4F2E6]/92 dark:bg-[#08173B]/92 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('marketplace');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5F062] rounded-lg"
        >
          {!crestFailed ? (
            <img
              src={CREST_IMAGE}
              alt="SkillSwap crest"
              referrerPolicy="no-referrer"
              onError={() => setCrestFailed(true)}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-[#3B5FA8]/50 shrink-0"
            />
          ) : (
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0B1F4B] dark:bg-[#B5F062] text-[#B5F062] dark:text-[#0B1F4B] font-display-heading text-xl flex items-center justify-center shrink-0">
              S
            </span>
          )}
          <span className="font-display-heading text-2xl sm:text-3xl tracking-wider text-[#0B1F4B] dark:text-[#F3F1E2] leading-none">
            SkillSwap
          </span>
        </button>

        {/* Zone 2: 5 Clean Single-Line SkillSwap Nav Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5F062] ${
                  isActive
                    ? 'text-[#0B1F4B] dark:text-[#B5F062]'
                    : 'text-[#3B4E73] dark:text-[#B4C6E7] hover:text-[#0B1F4B] dark:hover:text-[#F3F1E2]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#0B1F4B] dark:bg-[#B5F062]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Active Account / Peer Member Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          {isCloudMode ? (
            <div className="flex items-center gap-2 bg-white dark:bg-[#112A63] border border-[#0B1F4B]/18 dark:border-[#3457A0]/70 rounded-xl px-2.5 py-1.5 min-w-0">
              <Avatar
                src={activeMember.avatarUrl}
                name={activeMember.name}
                size="xs"
                className="hidden sm:block"
              />
              <span className="text-xs sm:text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] truncate max-w-[115px] sm:max-w-[175px]">
                {activeMember.name.split(' ')[0]} ({activeBalance} cr)
              </span>
              <button
                type="button"
                onClick={onSignOutCloud}
                title="Sign out of Google Cloud Sync"
                aria-label="Sign out"
                className="p-1 rounded-lg text-[#54688E] dark:text-[#9EB2D6] hover:text-rose-600 dark:hover:text-rose-300"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-[#112A63] border border-[#0B1F4B]/18 dark:border-[#3457A0]/70 rounded-xl px-2 sm:px-2.5 py-1.5 min-w-0">
              <Avatar
                src={activeMember.avatarUrl}
                name={activeMember.name}
                size="xs"
                className="hidden sm:block"
              />
              <label htmlFor="demo-member-switcher" className="sr-only">
                Active Peer Member
              </label>
              <select
                id="demo-member-switcher"
                aria-label="Switch active member"
                value={state.activeMemberId}
                onChange={(e) => onSwitchMember(e.target.value)}
                className="bg-transparent text-xs sm:text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] pr-0.5 sm:pr-1 focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[205px] truncate"
              >
                {state.members.map((m) => {
                  const bal = getMemberBalance(state, m.id);
                  return (
                    <option
                      key={m.id}
                      value={m.id}
                      className="bg-white text-[#0B1F4B] dark:bg-[#0F265B] dark:text-[#F3F1E2]"
                    >
                      {m.name} ({bal} cr)
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-[#0B1F4B]/18 dark:border-[#3457A0]/70 text-[#0B1F4B] dark:text-[#F3F1E2] bg-white dark:bg-[#112A63] min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#0B1F4B]/10 dark:border-[#2E4F94]/45 bg-[#F4F2E6] dark:bg-[#091A42] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]'
                    : 'text-[#2D4168] dark:text-[#C4D3EE] hover:bg-[#0B1F4B]/5 dark:hover:bg-[#14306E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
