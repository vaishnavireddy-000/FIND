import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function VerificationPage() {
  const {
    matches,
    items,
    verifications,
    claimantSecrets,
    selectedMatchId,
    currentUser,
    isAdmin,
    submitVerificationAnswers,
    reviewVerificationAsAdmin,
    navigate,
  } = useApp();

  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ??
    matches.find((m) => m.matchStatus !== 'rejected') ??
    matches[0];

  const existingVerif = activeMatch
    ? verifications.find((v) => v.matchId === activeMatch.id)
    : undefined;
  const existingSecret = existingVerif ? claimantSecrets[existingVerif.id] : undefined;

  const [hiddenMarkAnswer, setHiddenMarkAnswer] = useState(
    existingSecret?.hiddenMarkAnswer ?? ''
  );
  const [distinctiveFeatureAnswer, setDistinctiveFeatureAnswer] = useState(
    existingSecret?.distinctiveFeatureAnswer ?? ''
  );
  const [proofOfPurchaseNote, setProofOfPurchaseNote] = useState(
    existingSecret?.proofOfPurchaseNote ?? ''
  );
  const [privateDetailAnswer, setPrivateDetailAnswer] = useState(
    existingSecret?.privateDetailAnswer ?? ''
  );
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setHiddenMarkAnswer(existingSecret?.hiddenMarkAnswer ?? '');
    setDistinctiveFeatureAnswer(existingSecret?.distinctiveFeatureAnswer ?? '');
    setProofOfPurchaseNote(existingSecret?.proofOfPurchaseNote ?? '');
    setPrivateDetailAnswer(existingSecret?.privateDetailAnswer ?? '');
    setErrorMsg('');
  }, [activeMatch?.id, existingSecret?.hiddenMarkAnswer, existingSecret?.distinctiveFeatureAnswer, existingSecret?.proofOfPurchaseNote, existingSecret?.privateDetailAnswer]);

  if (!activeMatch) {
    return (
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-8 text-center">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          No active match selected for ownership verification yet.
        </p>
        <button
          type="button"
          onClick={() => navigate('matches')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
        >
          View AI Match Results
        </button>
      </div>
    );
  }

  const lostItem = items.find((i) => i.id === activeMatch.lostItemId);
  const foundItem = items.find((i) => i.id === activeMatch.foundItemId);
  const isClaimant = currentUser?.id === activeMatch.lostOwnerId || (!isAdmin && currentUser?.id !== activeMatch.foundOwnerId);
  const isFinder = currentUser?.id === activeMatch.foundOwnerId;

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (hiddenMarkAnswer.trim().length < 4) {
      setErrorMsg('Please describe a non-public identifying characteristic.');
      return;
    }
    setSubmitting(true);
    try {
      await submitVerificationAnswers(activeMatch.id, {
        hiddenMarkAnswer: hiddenMarkAnswer.trim(),
        distinctiveFeatureAnswer: distinctiveFeatureAnswer.trim(),
        proofOfPurchaseNote: proofOfPurchaseNote.trim(),
        privateDetailAnswer: privateDetailAnswer.trim(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit verification.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          Private Ownership Verification
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
          A match score never proves ownership. Confidential verification answers are isolated from the finder, and finder custody secrets are isolated from claimants.
        </p>
      </div>

      {/* Match Context */}
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-stone-500 dark:text-stone-400">
            Match Score: <span className="font-mono font-bold text-[#8A6623] dark:text-[#E5C98B] tabular-nums">{activeMatch.overallScore}%</span> · {activeMatch.classification}
          </div>
          <div className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB] mt-0.5">
            {lostItem?.title || 'Lost Item'} ↔ {foundItem?.title || 'Found Item'}
          </div>
        </div>
        <div className="text-xs font-semibold text-stone-700 dark:text-stone-200">
          Status: {existingVerif?.verificationStatus || 'Not Started'}
        </div>
      </div>

      {/* AI Consistency Assessment (Sanitized - Zero Secret Leakage) */}
      {existingVerif && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              {existingVerif.flagged ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
              )}
              <span>AI Verification Agent Assessment</span>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[#8A6623] dark:text-[#E5C98B]">
              Consistency: {existingVerif.consistencyScore}%
            </span>
          </div>

          <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            {existingVerif.aiSummary}
          </p>

          {existingVerif.adminDecision && (
            <p className="text-xs text-stone-600 dark:text-stone-400 pt-2 border-t border-[#E7E2D8] dark:border-[#272522]">
              Administrator Note: {existingVerif.adminDecision}
            </p>
          )}
        </div>
      )}

      {/* Mutual Privacy Enforcement */}
      {isFinder && !isAdmin ? (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
            <Lock className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
            <span>Claimant Responses Protected</span>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            As the finder, you see only the verification status and the sanitized AI review summary above. Raw claimant answers are kept confidential so verification stays unbiased until administrator sign-off.
          </p>
          {existingVerif?.verificationStatus === 'Verified' && (
            <button
              type="button"
              onClick={() => navigate('recovery')}
              className="px-4 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg cursor-pointer"
            >
              Proceed to Handover Coordination
            </button>
          )}
        </div>
      ) : (
        isClaimant && (
          <form
            onSubmit={handleSubmitProof}
            className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              <ShieldCheck className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
              <span>Submit Private Ownership Evidence</span>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="verif-hidden" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                1. Describe an identifying characteristic NOT visible in the public listing *
              </label>
              <textarea
                id="verif-hidden"
                rows={2}
                required
                value={hiddenMarkAnswer}
                onChange={(e) => setHiddenMarkAnswer(e.target.value)}
                placeholder="e.g., Engraving inside hinge, custom lockscreen photo, hidden sticker inside port..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="verif-feature" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                2. What is a distinctive wear mark, accessory, or interior item?
              </label>
              <input
                id="verif-feature"
                type="text"
                value={distinctiveFeatureAnswer}
                onChange={(e) => setDistinctiveFeatureAnswer(e.target.value)}
                placeholder="e.g., Blue dot inside port cover, transit pass inside front sleeve..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="verif-receipt" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                3. Proof of purchase, serial suffix, or registration reference (if available)
              </label>
              <input
                id="verif-receipt"
                type="text"
                value={proofOfPurchaseNote}
                onChange={(e) => setProofOfPurchaseNote(e.target.value)}
                placeholder="e.g., Receipt #INV-40912 or partial serial suffix"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="verif-private" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                4. Any other private detail only the owner would know
              </label>
              <input
                id="verif-private"
                type="text"
                value={privateDetailAnswer}
                onChange={(e) => setPrivateDetailAnswer(e.target.value)}
                placeholder="e.g., Paired Bluetooth device name or personal card inside"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Protected by Verification Privacy Rules
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Evaluating Privately...' : 'Submit Verification Proof'}
              </button>
            </div>
          </form>
        )
      )}

      {/* Administrator Decision Controls */}
      {isAdmin && existingVerif && (
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
            Administrator Verification Review
          </h2>
          <div>
            <label htmlFor="admin-verif-note" className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
              Review Decision Note
            </label>
            <input
              id="admin-verif-note"
              type="text"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Document basis for approval, follow-up, or rejection..."
              className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                reviewVerificationAsAdmin(
                  existingVerif.id,
                  'Verified',
                  adminNote || 'Confirmed ownership against confidential custody record.'
                )
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg cursor-pointer"
            >
              Approve &amp; Mark Verified
            </button>
            <button
              type="button"
              onClick={() =>
                reviewVerificationAsAdmin(
                  existingVerif.id,
                  'Additional Information Required',
                  adminNote || 'Please upload receipt or describe another private feature.'
                )
              }
              className="px-4 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 hover:bg-amber-200 dark:hover:bg-amber-900/60 rounded-lg cursor-pointer"
            >
              Request More Info
            </button>
            <button
              type="button"
              onClick={() =>
                reviewVerificationAsAdmin(
                  existingVerif.id,
                  'Rejected',
                  adminNote || 'Claim details did not match custody evidence.'
                )
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
            >
              Reject Claim
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
