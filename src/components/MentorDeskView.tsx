import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Plus,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { SKILL_CATEGORIES } from '../engine/seed';
import {
  formatShortDateTime,
  getMemberById,
  getOfferAverageRating,
  getOpenSlots,
} from '../engine/skillswap';
import type {
  AppState,
  CreateOfferInput,
  SessionDuration,
  SkillCategory,
  SkillLevel,
} from '../engine/types';
import { Avatar } from './Avatar';

interface MentorDeskViewProps {
  state: AppState;
  nowMs: number;
  onCreateOffer: (input: CreateOfferInput) => { ok: true } | { ok: false; message: string };
  onCompleteBooking: (bookingId: string) => void;
}

function toLocalDateTimeInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MentorDeskView({
  state,
  nowMs,
  onCreateOffer,
  onCompleteBooking,
}: MentorDeskViewProps) {
  const member = getMemberById(state, state.activeMemberId) ?? state.members[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [slotDraftInput, setSlotDraftInput] = useState<string>(() =>
    toLocalDateTimeInputValue(nowMs + 24 * 60 * 60 * 1000)
  );
  const [slots, setSlots] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Incoming bookings on this mentor's offers — sorted chronologically by startTime ascending!
  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === state.activeMemberId)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));

  const mentorOffers = state.offers.filter((o) => o.mentorId === state.activeMemberId);

  const handleAddSlotFromInput = () => {
    if (!slotDraftInput) {
      setFormError('Choose a date and time before adding a slot.');
      return;
    }
    const parsed = new Date(slotDraftInput);
    if (Number.isNaN(parsed.getTime())) {
      setFormError('Invalid date or time format.');
      return;
    }
    const iso = parsed.toISOString();
    if (slots.includes(iso)) {
      setFormError('That exact time slot is already in your list.');
      return;
    }
    setSlots((prev) => [...prev, iso].sort((a, b) => Date.parse(a) - Date.parse(b)));
    setFormError(null);
  };

  const handleQuickAddOffset = (hoursAhead: number) => {
    const roundedMs = Math.ceil((nowMs + hoursAhead * 3600_000) / (15 * 60_000)) * (15 * 60_000);
    const iso = new Date(roundedMs).toISOString();
    if (!slots.includes(iso)) {
      setSlots((prev) => [...prev, iso].sort((a, b) => Date.parse(a) - Date.parse(b)));
      setFormError(null);
    }
  };

  const handleRemoveSlot = (iso: string) => {
    setSlots((prev) => prev.filter((s) => s !== iso));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess(null);
    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost,
      slotStartTimes: slots,
    });
    if (res.ok) {
      setFormError(null);
      setFormSuccess(`Published "${title.trim()}" with ${slots.length} open time slot${slots.length === 1 ? '' : 's'}.`);
      setTitle('');
      setDescription('');
      setSlots([]);
    } else {
      setFormError(res.message);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6">
        <p className="text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6]">
          Mentor Desk · {member.name}
        </p>
        <h1 className="font-display-heading text-4xl text-[#0B1F4B] dark:text-[#F3F1E2] mt-0.5">
          Teach &amp; Earn Time Credits
        </h1>
        <p className="text-sm text-[#42567C] dark:text-[#B6C7E6] mt-1">
          Publish new skill offers with future slots, review bookings sorted by start time, and mark sessions completed once they begin so credits transfer to your wallet.
        </p>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Create Offer Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="lg:col-span-5 rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 space-y-5"
        >
          <div>
            <h2
              id="create-offer-heading"
              className="font-display-heading text-2xl sm:text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]"
            >
              Create a Skill Offer
            </h2>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6] mt-0.5">
              All fields and at least one future time slot are required.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              data-testid="mentor-form-error"
              className="rounded-xl p-3.5 bg-rose-50 dark:bg-rose-950/55 border border-rose-300 dark:border-rose-500/50 flex items-start gap-2.5 text-xs sm:text-sm text-rose-900 dark:text-rose-100"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div
              role="status"
              data-testid="mentor-form-success"
              className="rounded-xl p-3.5 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-500/45 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-950 dark:text-[#F3F1E2]"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#B5F062] shrink-0 mt-0.5" />
              <span>{formSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmitOffer} className="space-y-4" noValidate>
            <div>
              <label htmlFor="offer-title" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                Skill Title *
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Git Branching & Pull Request Mastery"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] placeholder:text-[#6B7E9F] dark:placeholder:text-[#8CA3CC] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-category" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                  Category *
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-level" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                  Level *
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-duration" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                  Duration *
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) as SessionDuration)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label htmlFor="offer-cost" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                  Credit Cost (1–5) *
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm font-mono text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="offer-description" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1.5">
                Short Description
              </label>
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will the learner walk away knowing?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] placeholder:text-[#6B7E9F] dark:placeholder:text-[#8CA3CC] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
              />
            </div>

            {/* Time Slots Builder */}
            <div className="space-y-2.5 pt-1">
              <label htmlFor="offer-slot-picker" className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                Available Time Slots * ({slots.length} added)
              </label>
              <div className="flex gap-2">
                <input
                  id="offer-slot-picker"
                  type="datetime-local"
                  value={slotDraftInput}
                  onChange={(e) => setSlotDraftInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-xs sm:text-sm text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                />
                <button
                  type="button"
                  onClick={handleAddSlotFromInput}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#0B1F4B]/22 dark:border-[#4A6FB8] text-[#0B1F4B] dark:text-[#F3F1E2] hover:bg-[#0B1F4B]/6 dark:hover:bg-[#173574] whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slot</span>
                </button>
              </div>

              {/* Quick Slot Presets */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[#54688E] dark:text-[#9EB2D6]">Quick add:</span>
                {[
                  { label: '+4 hours', hours: 4 },
                  { label: '+1 day', hours: 24 },
                  { label: '+2 days', hours: 48 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleQuickAddOffset(preset.hours)}
                    className="px-2.5 py-1 rounded-lg bg-[#EFECE0] dark:bg-[#14306E] text-[#0B1F4B] dark:text-[#C5D5F0] hover:bg-[#0B1F4B]/12 dark:hover:bg-[#1C408E] font-medium transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {slots.length > 0 && (
                <ul className="space-y-1.5 pt-1" data-testid="new-offer-slots-list">
                  {slots.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B]/70 border border-[#0B1F4B]/12 dark:border-[#2E4F94]/55 text-xs"
                    >
                      <span className="font-mono text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                        {formatShortDateTime(iso)} ({durationMinutes}m)
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove slot ${formatShortDateTime(iso)}`}
                        onClick={() => handleRemoveSlot(iso)}
                        className="p-1 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Publish Skill Offer</span>
            </button>
          </form>
        </section>

        {/* Right: Incoming Bookings (Sorted by Start Time) + Published Offers */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-labelledby="incoming-bookings-heading"
            className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2
                  id="incoming-bookings-heading"
                  className="font-display-heading text-2xl sm:text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]"
                >
                  Bookings on Your Offers
                </h2>
                <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                  Sorted chronologically by start time. Mark completed after start time to earn credits.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6] tabular-nums">
                {mentorBookings.length} total
              </span>
            </div>

            {mentorBookings.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#54688E] dark:text-[#9EB2D6]">
                No learners have booked your skill offers yet. Switch to another demo member to test booking one of your offers.
              </div>
            ) : (
              <div className="divide-y divide-[#0B1F4B]/10 dark:divide-[#2C4D94]/50" data-testid="mentor-bookings-list">
                {mentorBookings.map((booking) => {
                  const learner = getMemberById(state, booking.learnerId);
                  const hasStarted = nowMs >= Date.parse(booking.startTime);

                  return (
                    <div
                      key={booking.id}
                      data-testid={`mentor-booking-${booking.id}`}
                      className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0B1F4B] dark:text-[#B5F062]">
                            {booking.id}
                          </span>
                          <span aria-hidden="true" className="text-[#8B9BB8]">·</span>
                          <span className="font-mono text-[#42567C] dark:text-[#B6C7E6] tabular-nums">
                            {formatShortDateTime(booking.startTime)}
                          </span>
                          <span aria-hidden="true" className="text-[#8B9BB8]">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              booking.status === 'Booked'
                                ? 'text-sky-700 dark:text-sky-300'
                                : booking.status === 'Completed'
                                ? 'text-emerald-700 dark:text-[#B5F062]'
                                : 'text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {booking.status === 'Booked' && <Clock className="w-3.5 h-3.5" />}
                            {booking.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {booking.status === 'Cancelled' && <XCircle className="w-3.5 h-3.5" />}
                            <span>{booking.status}</span>
                          </span>
                        </div>

                        <p className="text-base font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                          {booking.offerTitle}
                        </p>

                        <div className="flex items-center gap-2 text-xs text-[#54688E] dark:text-[#9EB2D6]">
                          {learner && <Avatar src={learner.avatarUrl} name={learner.name} size="xs" />}
                          <span>Learner: {learner?.name}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                            +{booking.creditCost} cr on completion
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 flex flex-col sm:items-end gap-1.5">
                        {booking.status === 'Booked' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onCompleteBooking(booking.id)}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-opacity whitespace-nowrap ${
                                hasStarted
                                  ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92'
                                  : 'border border-[#0B1F4B]/22 dark:border-[#4A6FB8] text-[#42567C] dark:text-[#B4C6E7] hover:bg-[#0B1F4B]/5 dark:hover:bg-[#173574]'
                              }`}
                            >
                              Mark Completed
                            </button>
                            <span className="text-[11px] text-[#54688E] dark:text-[#9EB2D6]">
                              {hasStarted
                                ? 'Session started · Ready to complete'
                                : 'Starts in future · Locked until start'}
                            </span>
                          </>
                        )}

                        {booking.status === 'Completed' && (
                          <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-[#B5F062]">
                            +{booking.creditCost} cr credited
                          </span>
                        )}

                        {booking.status === 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => onCompleteBooking(booking.id)}
                            className="text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline"
                          >
                            Cancelled (Cannot complete)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mentor's Published Offers */}
          <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 space-y-4">
            <h2 className="font-display-heading text-2xl sm:text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]">
              Your Published Offers ({mentorOffers.length})
            </h2>
            {mentorOffers.length === 0 ? (
              <p className="text-sm text-[#54688E] dark:text-[#9EB2D6]">
                You haven&rsquo;t published any skill offers yet.
              </p>
            ) : (
              <div className="divide-y divide-[#0B1F4B]/10 dark:divide-[#2C4D94]/50">
                {mentorOffers.map((offer) => {
                  const openCount = getOpenSlots(offer, nowMs).length;
                  const avg = getOfferAverageRating(offer);
                  return (
                    <div
                      key={offer.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0B1F4B] dark:text-[#F3F1E2] truncate">
                          {offer.title}
                        </p>
                        <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                          {offer.category} · {offer.level} · {offer.durationMinutes} min · {offer.creditCost} cr
                        </p>
                      </div>
                      <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                        <p className={openCount === 0 ? 'text-rose-700 dark:text-rose-300 font-semibold' : 'text-emerald-700 dark:text-[#B5F062] font-semibold'}>
                          {openCount === 0 ? 'Fully Booked' : `${openCount} open slots`}
                        </p>
                        <p className="text-[#54688E] dark:text-[#9EB2D6] inline-flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-500 dark:text-[#B5F062] fill-current" />
                          {avg !== null ? `${avg.toFixed(1)} (${offer.ratings.length})` : 'New'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
