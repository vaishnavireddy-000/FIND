import { useState } from 'react';
import {
  Check,
  Flag,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_MATCH_WEIGHTS, type MatchWeights } from '../types';
import { AgentTimeline } from '../components/AgentTimeline';

export function MatchesPage() {
  const {
    items,
    matches,
    selectedMatchId,
    matchWeights,
    recalculateMatches,
    runGeminiDeepMatch,
    updateMatchStatus,
    startOrOpenConversation,
    navigate,
    geminiConfigured,
  } = useApp();

  const [showWeights, setShowWeights] = useState(false);
  const [draftWeights, setDraftWeights] = useState<MatchWeights>(matchWeights);
  const [minConfidence, setMinConfidence] = useState<number>(0);
  const [deepMatchingId, setDeepMatchingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string>('');

  const filteredMatches = [...matches]
    .filter((m) => m.overallScore >= minConfidence)
    .sort((a, b) => {
      if (a.id === selectedMatchId) return -1;
      if (b.id === selectedMatchId) return 1;
      return b.overallScore - a.overallScore;
    });

  async function handleDeepMatch(matchId: string) {
    setAiError('');
    setDeepMatchingId(matchId);
    try {
      await runGeminiDeepMatch(matchId);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gemini semantic match failed.');
    } finally {
      setDeepMatchingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            AI Match Results
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
            Explainable multi-signal compatibility rankings. Match scores assist discovery and never automatically prove ownership.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Filter by minimum confidence"
            value={minConfidence}
            onChange={(e) => setMinConfidence(Number(e.target.value))}
            className="px-3 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#121216] text-xs font-medium"
          >
            <option value={0}>All Confidence Levels</option>
            <option value={55}>Possible Match (55%+)</option>
            <option value={75}>Strong Match (75%+)</option>
            <option value={90}>Very Strong (90%+)</option>
          </select>

          <button
            type="button"
            onClick={() => setShowWeights((s) => !s)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#121216] text-xs font-semibold hover:border-[#8A6623] dark:hover:border-[#D4AF6A] cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Configure Weights
          </button>
        </div>
      </div>

      {aiError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200"
        >
          {aiError}
        </div>
      )}

      {showWeights && (
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              Configurable Matching Signal Weights (Auto-Normalized to 100%)
            </h2>
            <button
              type="button"
              onClick={() => {
                setDraftWeights(DEFAULT_MATCH_WEIGHTS);
                recalculateMatches(DEFAULT_MATCH_WEIGHTS);
              }}
              className="text-xs text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
            >
              Reset Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                ['image', 'Image Similarity (30% default)'],
                ['description', 'Description Semantics (20%)'],
                ['features', 'Distinctive Features (15%)'],
                ['category', 'Category Compatibility (10%)'],
                ['color', 'Color Similarity (10%)'],
                ['location', 'Location Proximity (10%)'],
                ['time', 'Time Proximity (5%)'],
              ] as Array<[keyof MatchWeights, string]>
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 dark:text-stone-300">{label}</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {Math.round(draftWeights[key] * 100)}%
                  </span>
                </div>
                <input
                  aria-label={label}
                  type="range"
                  min={0}
                  max={60}
                  value={Math.round(draftWeights[key] * 100)}
                  onChange={(e) =>
                    setDraftWeights((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full accent-[#D4AF6A]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => recalculateMatches(draftWeights)}
              className="px-4 py-2 text-xs font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer"
            >
              Apply Weights &amp; Recalculate
            </button>
          </div>
        </section>
      )}

      {filteredMatches.length === 0 ? (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-10 text-center text-sm text-stone-600 dark:text-stone-300">
          No matches meet this confidence filter yet.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredMatches.map((m) => {
            const lost = items.find((i) => i.id === m.lostItemId);
            const found = items.find((i) => i.id === m.foundItemId);
            const scoreColor =
              m.overallScore >= 90
                ? 'text-green-600 dark:text-green-400'
                : m.overallScore >= 75
                  ? 'text-[#8A6623] dark:text-[#E5C98B]'
                  : m.overallScore >= 55
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-stone-500';

            return (
              <article
                key={m.id}
                className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E7E2D8] dark:border-[#272522]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className={`font-bold font-mono tabular-nums text-base ${scoreColor}`}>
                        {m.overallScore}%
                      </span>
                      <span className={`font-semibold ${scoreColor}`}>{m.classification}</span>
                      <span aria-hidden="true">·</span>
                      <span>Status: {m.matchStatus}</span>
                      {m.aiEnhanced && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#8A6623] dark:text-[#E5C98B] font-medium">
                            Gemini Semantic Evaluated
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-[#111114] dark:text-[#F5F2EB] mt-1">
                      {lost?.title || 'Lost Item'} ↔ {found?.title || 'Found Item'}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={deepMatchingId === m.id}
                      onClick={() => handleDeepMatch(m.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] border border-[#E7E2D8] dark:border-[#272522] rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22] cursor-pointer disabled:opacity-50"
                      title={geminiConfigured ? 'Run multimodal Gemini analysis' : 'Requires GEMINI_API_KEY'}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {deepMatchingId === m.id ? 'Analyzing...' : 'Run Gemini Deep Match'}
                    </button>

                    {m.matchStatus !== 'accepted' && m.matchStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => updateMatchStatus(m.id, 'accepted')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept Match
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate('verification', { matchId: m.id })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verify Ownership
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const convId = startOrOpenConversation(m.id);
                        navigate('messages', { conversationId: convId });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 border border-[#E7E2D8] dark:border-[#272522] rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22] cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message
                    </button>

                    <button
                      type="button"
                      onClick={() => updateMatchStatus(m.id, 'rejected')}
                      aria-label={`Reject match ${m.id}`}
                      className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg border border-transparent hover:border-[#E7E2D8] dark:hover:border-[#272522] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => updateMatchStatus(m.id, 'reported')}
                      aria-label={`Report suspicious match ${m.id}`}
                      className="p-1.5 text-stone-400 hover:text-amber-600 rounded-lg border border-transparent hover:border-[#E7E2D8] dark:hover:border-[#272522] cursor-pointer"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Pair Side-by-Side Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#0A0A0C] border border-[#E7E2D8] dark:border-[#272522] flex gap-4">
                    {lost?.images[0] && (
                      <img
                        src={lost.images[0]}
                        alt={lost.title}
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Lost Report · {lost?.eventDate}
                      </div>
                      <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] truncate">
                        {lost?.title}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 line-clamp-2">
                        {lost?.location} — {lost?.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#0A0A0C] border border-[#E7E2D8] dark:border-[#272522] flex gap-4">
                    {found?.images[0] && (
                      <img
                        src={found.images[0]}
                        alt={found.title}
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B]">
                        Found Report · {found?.eventDate}
                      </div>
                      <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] truncate">
                        {found?.title}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 line-clamp-2">
                        {found?.location} — {found?.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Weighted Signal Breakdown */}
                <div className="space-y-3">
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {m.explanation}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {[
                      { label: 'Image (30%)', val: m.imageScore },
                      { label: 'Text (20%)', val: m.descriptionScore },
                      { label: 'Features (15%)', val: m.featureScore },
                      { label: 'Category (10%)', val: m.categoryScore },
                      { label: 'Color (10%)', val: m.colorScore },
                      { label: 'Location (10%)', val: m.locationScore },
                      { label: 'Time (5%)', val: m.timeScore },
                    ].map((sig) => (
                      <div
                        key={sig.label}
                        className="p-2.5 rounded-lg border border-[#E7E2D8] dark:border-[#272522]"
                      >
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">
                          {sig.label}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-[#111114] dark:text-[#F5F2EB] mt-0.5">
                          {sig.val}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <AgentTimeline steps={m.agentTimeline} />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
