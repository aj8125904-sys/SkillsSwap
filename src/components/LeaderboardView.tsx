import { Award, CheckCircle2, Lock, Star, ArrowRight, Trophy } from 'lucide-react';
import { computeMemberProgress } from '../engine/badges';
import { getMemberById, getMentorLeaderboard } from '../engine/skillswap';
import type { AppState } from '../engine/types';
import { Avatar } from './Avatar';
import type { NavTab } from './TopNav';

interface LeaderboardViewProps {
  state: AppState;
  onFilterMentorInMarketplace: (mentorName: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export function LeaderboardView({
  state,
  onFilterMentorInMarketplace,
  onNavigateTab,
}: LeaderboardViewProps) {
  const rows = getMentorLeaderboard(state);
  const activeMember = getMemberById(state, state.activeMemberId) ?? state.members[0];
  const progress = computeMemberProgress(state, state.activeMemberId);
  const pct = Math.min(100, Math.round((progress.xpIntoLevel / progress.xpForNextLevel) * 100));

  return (
    <div className="space-y-8">
      {/* Top Mentors Leaderboard (SkillSwap Optional Enhancement) */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 sm:p-8">
        <p className="text-xs font-mono font-semibold text-[#4D7C0F] dark:text-[#B5F062] inline-flex items-center gap-1.5">
          <Award className="w-4 h-4" />
          <span>Peer Teaching Impact</span>
        </p>
        <h1 className="font-display-heading text-4xl sm:text-5xl text-[#0B1F4B] dark:text-[#F3F1E2] mt-1">
          Top Mentors Leaderboard
        </h1>
        <p className="text-sm text-[#42567C] dark:text-[#B6C7E6] mt-1 max-w-2xl">
          Ranked live by completed peer teaching sessions, with average learner rating and earned time credits as tie-breakers. Mark sessions completed in Mentor Desk to climb the ranks.
        </p>
      </section>

      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" data-testid="mentor-leaderboard-table">
            <thead>
              <tr className="border-b border-[#0B1F4B]/10 dark:border-[#2E4F94]/55 text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6] bg-[#FAF9F3] dark:bg-[#0B1F4B]/60">
                <th className="py-3.5 px-5">Rank</th>
                <th className="py-3.5 px-4">Mentor</th>
                <th className="py-3.5 px-4 text-right">Completed Sessions</th>
                <th className="py-3.5 px-4 text-right">Avg Rating</th>
                <th className="py-3.5 px-4 text-right">Credits Earned</th>
                <th className="py-3.5 px-5 text-right">Offers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1F4B]/8 dark:divide-[#274482]/50 text-sm">
              {rows.map((row, index) => {
                const isCurrent = row.member.id === state.activeMemberId;
                return (
                  <tr
                    key={row.member.id}
                    className={`transition-colors ${
                      isCurrent
                        ? 'bg-[#0B1F4B]/[0.04] dark:bg-[#193A7A]/60'
                        : 'hover:bg-[#0B1F4B]/[0.02] dark:hover:bg-[#15316D]/40'
                    }`}
                  >
                    <td className="py-4 px-5 font-mono font-bold text-base text-[#0B1F4B] dark:text-[#B5F062] tabular-nums">
                      #{index + 1}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={row.member.avatarUrl} name={row.member.name} size="md" />
                        <div>
                          <p className="font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                            {row.member.name}
                            {isCurrent && (
                              <span className="ml-2 text-xs font-semibold text-[#4D7C0F] dark:text-[#B5F062]">
                                (Active)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                            {row.member.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-bold text-base text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                      {row.completedSessions}
                    </td>
                    <td className="py-4 px-4 text-right font-mono tabular-nums">
                      {row.averageRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                          <Star className="w-3.5 h-3.5 text-amber-500 dark:text-[#B5F062] fill-current" />
                          {row.averageRating.toFixed(1)}{' '}
                          <span className="text-xs text-[#54688E] dark:text-[#9EB2D6] font-normal">
                            ({row.totalRatings})
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#54688E] dark:text-[#9EB2D6]">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-semibold text-emerald-700 dark:text-[#B5F062] tabular-nums">
                      +{row.creditsEarned} cr
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onFilterMentorInMarketplace(row.member.name)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F4B] dark:text-[#B5F062] hover:underline"
                      >
                        <span>View {row.activeOffers} offers</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SkillSwap Peer Exchange Milestones */}
      <section
        aria-labelledby="milestones-heading"
        className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono font-semibold text-[#4D7C0F] dark:text-[#B5F062] inline-flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>SkillSwap Member Milestones</span>
            </p>
            <h2
              id="milestones-heading"
              className="font-display-heading text-3xl sm:text-4xl text-[#0B1F4B] dark:text-[#F3F1E2]"
            >
              {activeMember.name.split(' ')[0]}&rsquo;s Exchange Standing
            </h2>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Standing</p>
              <p
                data-testid="progress-xp-level"
                className="font-mono text-lg font-bold text-[#0B1F4B] dark:text-[#B5F062]"
              >
                Lv.{progress.level} · {progress.levelTitle}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Unlocked</p>
              <p className="font-mono text-lg font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                {progress.unlockedCount} / {progress.totalBadges}
              </p>
            </div>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[#E5E3D8] dark:bg-[#0B1F4B] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0B1F4B] dark:bg-[#B5F062] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div
          data-testid="skillswap-badges-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {progress.badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                badge.unlocked
                  ? 'bg-[#FAF9F3] dark:bg-[#132E6B] border-[#4D7C0F]/45 dark:border-[#B5F062]/55'
                  : 'bg-[#FAF9F3]/60 dark:bg-[#0B1F4B]/55 border-[#0B1F4B]/12 dark:border-[#3457A0]/45'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                    {badge.title}
                  </h3>
                  {badge.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#B5F062] shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#54688E] dark:text-[#9EB2D6] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#42567C] dark:text-[#B6C7E6] leading-relaxed">
                  {badge.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#0B1F4B]/8 dark:border-[#2E4F94]/45">
                <span className="font-mono text-xs text-[#54688E] dark:text-[#9EB2D6]">
                  {badge.progressText}
                </span>
                {!badge.unlocked && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(badge.actionTab)}
                    className="text-xs font-bold text-[#0B1F4B] dark:text-[#B5F062] hover:underline"
                  >
                    {badge.actionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
