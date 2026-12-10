import { useState } from 'react';
import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SAFE_PUBLIC_HANDOVER_SPOTS } from '../data/demoSeed';
import type { RecoveryStage } from '../types';
import { LeafletMap } from '../components/LeafletMap';

const RECOVERY_STAGES: Array<{ key: RecoveryStage; label: string }> = [
  { key: 'potential_match_found', label: '1. Potential Match Found' },
  { key: 'match_accepted', label: '2. Match Accepted' },
  { key: 'ownership_verification', label: '3. Ownership Verification' },
  { key: 'verification_completed', label: '4. Verification Completed' },
  { key: 'handover_proposed', label: '5. Handover Proposed' },
  { key: 'handover_confirmed', label: '6. Handover Confirmed' },
  { key: 'item_recovered', label: '7. Item Recovered' },
  { key: 'case_closed', label: '8. Case Closed' },
];

export function RecoveryPage() {
  const {
    recoveryCases,
    currentUser,
    proposeHandover,
    confirmRecoveryParty,
    closeRecoveryCase,
    navigate,
  } = useApp();

  const [selectedSpotIdx, setSelectedSpotIdx] = useState(0);
  const [handoverDate, setHandoverDate] = useState('2026-12-12');
  const [timeWindow, setTimeWindow] = useState('12:00 PM – 1:00 PM');
  const [notes, setNotes] = useState('Meet at the staffed security counter during daylight hours.');
  const [feedback, setFeedback] = useState('');

  if (recoveryCases.length === 0) {
    return (
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-10 text-center space-y-3">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          No active recovery cases yet. Accept a match from AI Match Results to begin coordination.
        </p>
        <button
          type="button"
          onClick={() => navigate('matches')}
          className="px-4 py-2 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
        >
          Go to AI Match Results
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          Recovery &amp; Safe Handover Tracking
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
          Coordinate public staffed meeting points and confirm return on both sides before closing a case. Private home addresses are never shared.
        </p>
      </div>

      {recoveryCases.map((rc) => {
        const currentStageIndex = RECOVERY_STAGES.findIndex((s) => s.key === rc.recoveryStatus);
        const spot = SAFE_PUBLIC_HANDOVER_SPOTS[selectedSpotIdx];
        const mapLat = rc.proposedHandover?.latitude ?? spot.latitude;
        const mapLng = rc.proposedHandover?.longitude ?? spot.longitude;

        return (
          <section
            key={rc.id}
            className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E7E2D8] dark:border-[#272522]">
              <div>
                <div className="text-xs text-stone-500 dark:text-stone-400 font-mono">
                  Case ID: {rc.id}
                </div>
                <h2 className="text-lg font-bold text-[#111114] dark:text-[#F5F2EB] mt-0.5">
                  {rc.itemTitle}
                </h2>
              </div>
              <div className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B]">
                Stage: {RECOVERY_STAGES[currentStageIndex]?.label ?? rc.recoveryStatus}
              </div>
            </div>

            {/* 8-Stage Recovery Stepper */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {RECOVERY_STAGES.map((stage, idx) => {
                const reached = idx <= currentStageIndex;
                return (
                  <div
                    key={stage.key}
                    className={`p-2.5 rounded-lg border text-xs ${
                      reached
                        ? 'border-[#8A6623] bg-[#D4AF6A]/15 text-[#8A6623] dark:text-[#E5C98B] dark:border-[#D4AF6A]/50 font-semibold'
                        : 'border-[#E7E2D8] dark:border-[#272522] text-stone-400'
                    }`}
                  >
                    {stage.label}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Handover Proposal & Safe Venue Map */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                  <MapPin className="w-4 h-4 text-green-600 dark:text-green-400" />
                  <span>Safe Public Handover Location</span>
                </div>

                <LeafletMap
                  centerLat={mapLat}
                  centerLng={mapLng}
                  zoom={14}
                  markers={[
                    {
                      id: 'handover-pin',
                      label: rc.proposedHandover?.locationName || spot.name,
                      latitude: mapLat,
                      longitude: mapLng,
                      kind: 'handover',
                    },
                  ]}
                  heightClass="h-56"
                />

                {rc.proposedHandover && (
                  <div className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522] text-xs space-y-1">
                    <div className="font-semibold text-[#111114] dark:text-[#F5F2EB]">
                      Proposed Venue: {rc.proposedHandover.locationName}
                    </div>
                    <div className="text-stone-600 dark:text-stone-300">
                      {rc.proposedHandover.addressHint}
                    </div>
                    <div className="font-mono text-stone-700 dark:text-stone-200 pt-1">
                      {rc.proposedHandover.date} · {rc.proposedHandover.timeWindow}
                    </div>
                  </div>
                )}
              </div>

              {/* Propose / Confirm Controls */}
              <div className="lg:col-span-6 space-y-5">
                {rc.recoveryStatus !== 'case_closed' && (
                  <div className="p-4 rounded-xl border border-[#E7E2D8] dark:border-[#272522] space-y-3">
                    <h3 className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                      Schedule or Update Public Handover
                    </h3>
                    <div>
                      <label htmlFor={`spot-${rc.id}`} className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                        Suggested Safe Public Desks
                      </label>
                      <select
                        id={`spot-${rc.id}`}
                        value={selectedSpotIdx}
                        onChange={(e) => setSelectedSpotIdx(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-xs text-[#111114] dark:text-[#F5F2EB]"
                      >
                        {SAFE_PUBLIC_HANDOVER_SPOTS.map((s, idx) => (
                          <option key={s.name} value={idx}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor={`date-${rc.id}`} className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                          Date
                        </label>
                        <input
                          id={`date-${rc.id}`}
                          type="date"
                          value={handoverDate}
                          onChange={(e) => setHandoverDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-xs font-mono text-[#111114] dark:text-[#F5F2EB]"
                        />
                      </div>
                      <div>
                        <label htmlFor={`time-${rc.id}`} className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                          Time Window
                        </label>
                        <input
                          id={`time-${rc.id}`}
                          type="text"
                          value={timeWindow}
                          onChange={(e) => setTimeWindow(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-xs text-[#111114] dark:text-[#F5F2EB]"
                        />
                      </div>
                    </div>

                    <input
                      aria-label="Handover safety notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-xs text-[#111114] dark:text-[#F5F2EB]"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        proposeHandover(rc.id, {
                          locationName: spot.name,
                          addressHint: spot.addressHint,
                          date: handoverDate,
                          timeWindow,
                          latitude: spot.latitude,
                          longitude: spot.longitude,
                          notes,
                        })
                      }
                      className="px-4 py-2 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] bg-[#FAF8F5] dark:bg-[#1A1A20] border border-[#8A6623]/40 dark:border-[#D4AF6A]/45 hover:bg-[#F4F1EA] dark:hover:bg-[#23232B] rounded-lg cursor-pointer transition-colors"
                    >
                      Propose Public Handover
                    </button>
                  </div>
                )}

                {/* Dual-Party Confirmation */}
                <div className="p-4 rounded-xl border border-[#E7E2D8] dark:border-[#272522] space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                    <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
                    <span>Dual-Party Recovery Confirmation</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522]">
                      <div className="text-stone-500 dark:text-stone-400">Claimant Confirmed</div>
                      <div className="font-semibold text-[#111114] dark:text-[#F5F2EB] mt-0.5">
                        {rc.claimantConfirmed ? 'Confirmed' : 'Pending'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522]">
                      <div className="text-stone-500 dark:text-stone-400">Finder Confirmed</div>
                      <div className="font-semibold text-[#111114] dark:text-[#F5F2EB] mt-0.5">
                        {rc.finderConfirmed ? 'Confirmed' : 'Pending'}
                      </div>
                    </div>
                  </div>

                  {rc.recoveryStatus !== 'case_closed' && (
                    <>
                      <input
                        aria-label="Recovery feedback"
                        type="text"
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="Optional handover feedback..."
                        className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-xs text-[#111114] dark:text-[#F5F2EB]"
                      />

                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => confirmRecoveryParty(rc.id, feedback)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirm Item Handed Over ({currentUser?.name.split(' ')[0] || 'Party'})
                        </button>

                        {(rc.claimantConfirmed && rc.finderConfirmed) ||
                        currentUser?.role === 'admin' ? (
                          <button
                            type="button"
                            onClick={() => closeRecoveryCase(rc.id)}
                            className="px-4 py-2 text-xs font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
                          >
                            Close Recovery Case
                          </button>
                        ) : null}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
