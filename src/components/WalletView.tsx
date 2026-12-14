import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  exportLedgerToCsv,
  formatShortDateTime,
  getMemberById,
  getMemberLedger,
  getWalletSummary,
} from '../engine/skillswap';
import type { AppState, LedgerEntryType } from '../engine/types';

interface WalletViewProps {
  state: AppState;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

export function WalletView({ state, onNotify }: WalletViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | LedgerEntryType>('all');
  const member = getMemberById(state, state.activeMemberId) ?? state.members[0];
  const summary = getWalletSummary(state, state.activeMemberId);
  const chronologicalLedger = getMemberLedger(state, state.activeMemberId);

  // Compute running balance chronologically, then display newest-first
  let running = summary.startingCredits;
  const rowsWithRunning = chronologicalLedger.map((entry) => {
    running += entry.amount;
    return { entry, runningBalance: running };
  });

  const displayedRows = [...rowsWithRunning]
    .reverse()
    .filter((row) => (typeFilter === 'all' ? true : row.entry.type === typeFilter));

  const handleExportCsv = () => {
    const csv = exportLedgerToCsv(state, state.activeMemberId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `skillswap-ledger-${safeName}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${member.name}'s transaction ledger as CSV.`);
  };

  return (
    <div className="space-y-7">
      {/* Header & Balance Card */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6]">
              Credit Wallet · {member.name}
            </p>
            <h1 className="font-display-heading text-4xl sm:text-5xl text-[#0B1F4B] dark:text-[#F3F1E2] mt-1">
              <span data-testid="wallet-balance-value" className="font-mono tabular-nums">
                {summary.balance}
              </span>{' '}
              Time Credits
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#42567C] dark:text-[#B6C7E6] flex items-center gap-2 flex-wrap">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#B5F062] shrink-0" />
              <span data-testid="wallet-reconciliation-proof" className="font-mono tabular-nums">
                Reconciled: {summary.startingCredits} starting{' '}
                {summary.ledgerSum >= 0 ? `+ ${summary.ledgerSum}` : `- ${Math.abs(summary.ledgerSum)}`}{' '}
                ledger = {summary.balance} credits
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-6 pt-6 border-t border-[#0B1F4B]/10 dark:border-[#2E4F94]/55 grid grid-cols-2 lg:grid-cols-4 gap-6 font-mono tabular-nums">
          <div>
            <p className="font-sans text-xs text-[#54688E] dark:text-[#9EB2D6]">Starting Grant</p>
            <p className="mt-1 text-2xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
              +{summary.startingCredits}
            </p>
          </div>
          <div>
            <p className="font-sans text-xs text-[#54688E] dark:text-[#9EB2D6]">Spent on Bookings</p>
            <p className="mt-1 text-2xl font-bold text-rose-700 dark:text-rose-300">
              -{summary.totalSpent}
            </p>
          </div>
          <div>
            <p className="font-sans text-xs text-[#54688E] dark:text-[#9EB2D6]">Cancellation Refunds</p>
            <p className="mt-1 text-2xl font-bold text-sky-700 dark:text-sky-300">
              +{summary.totalRefunded}
            </p>
          </div>
          <div>
            <p className="font-sans text-xs text-[#54688E] dark:text-[#9EB2D6]">Earned Teaching</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-[#B5F062]">
              +{summary.totalEarned}
            </p>
          </div>
        </div>
      </section>

      {/* Complete Transaction Ledger */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#0B1F4B]/10 dark:border-[#2E4F94]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display-heading text-2xl sm:text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]">
              Transaction Ledger
            </h2>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
              Every credit movement is recorded with date, amount, and session reference.
            </p>
          </div>

          {/* Interactive Filter Segmented Control */}
          <div
            role="group"
            aria-label="Filter ledger by transaction type"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] dark:bg-[#091A42] border border-[#0B1F4B]/12 dark:border-[#2E4F94]/55 self-start sm:self-auto"
          >
            {(['all', 'booking', 'refund', 'earning'] as const).map((t) => {
              const active = typeFilter === t;
              const label =
                t === 'all' ? 'All' : t === 'booking' ? 'Bookings' : t === 'refund' ? 'Refunds' : 'Earnings';
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]'
                      : 'text-[#42567C] dark:text-[#B4C6E7] hover:text-[#0B1F4B] dark:hover:text-[#F3F1E2]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {displayedRows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-base font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
              No ledger entries yet for this filter
            </p>
            <p className="text-sm text-[#54688E] dark:text-[#9EB2D6]">
              {member.name} currently holds the initial {summary.startingCredits}-credit starting grant. Book or complete a session to see live entries here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="wallet-ledger-table">
              <thead>
                <tr className="border-b border-[#0B1F4B]/10 dark:border-[#2E4F94]/55 text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6] bg-[#FAF9F3] dark:bg-[#0B1F4B]/60">
                  <th className="py-3 px-5">Date &amp; Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Session &amp; ID</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1F4B]/8 dark:divide-[#274482]/50 text-sm">
                {displayedRows.map(({ entry, runningBalance }) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-[#0B1F4B]/[0.03] dark:hover:bg-[#173676]/45 transition-colors"
                  >
                    <td className="py-3.5 px-5 text-xs text-[#42567C] dark:text-[#B6C7E6] whitespace-nowrap font-mono tabular-nums">
                      {formatShortDateTime(entry.timestamp)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          entry.type === 'booking'
                            ? 'text-rose-700 dark:text-rose-300'
                            : entry.type === 'refund'
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-emerald-700 dark:text-[#B5F062]'
                        }`}
                      >
                        {entry.type === 'booking' && <ArrowUpRight className="w-3.5 h-3.5" />}
                        {entry.type === 'refund' && <RotateCcw className="w-3.5 h-3.5" />}
                        {entry.type === 'earning' && <ArrowDownLeft className="w-3.5 h-3.5" />}
                        <span>
                          {entry.type === 'booking'
                            ? 'Booking'
                            : entry.type === 'refund'
                            ? 'Refund'
                            : 'Earning'}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                        {entry.offerTitle}
                      </p>
                      <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                        <span className="font-mono">{entry.bookingId}</span> · {entry.note}
                      </p>
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        entry.amount < 0
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-[#B5F062]'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums whitespace-nowrap">
                      {runningBalance} cr
                    </td>
                  </tr>
                ))}

                {/* Anchor row showing starting grant */}
                {typeFilter === 'all' && (
                  <tr className="bg-[#FAF9F3]/70 dark:bg-[#0B1F4B]/45">
                    <td className="py-3 px-5 text-xs text-[#54688E] dark:text-[#9EB2D6] font-mono">
                      Initial Grant
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#42567C] dark:text-[#B6C7E6]">
                      Starting Credits
                    </td>
                    <td className="py-3 px-4 text-xs text-[#54688E] dark:text-[#9EB2D6]">
                      New member allocation for {member.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 dark:text-[#B5F062] tabular-nums">
                      +{summary.startingCredits} cr
                    </td>
                    <td className="py-3 px-5 text-right font-mono font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                      {summary.startingCredits} cr
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
