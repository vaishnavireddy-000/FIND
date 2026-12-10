import { ArrowRight, Bell, CheckCircle2, PlusCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AgentTimeline } from '../components/AgentTimeline';

export function DashboardPage() {
  const {
    currentUser,
    items,
    matches,
    verifications,
    notifications,
    recoveryCases,
    navigate,
  } = useApp();

  const lostReports = items.filter((i) => i.itemType === 'lost');
  const foundReports = items.filter((i) => i.itemType === 'found');
  const verifiedMatches = matches.filter((m) => m.matchStatus === 'verified');
  const recoveredItems = items.filter((i) => i.status === 'recovered');
  const activeRecoveryCases = recoveryCases.filter((c) => c.recoveryStatus !== 'case_closed');

  const recentReports = items.slice(0, 4);
  const topMatches = [...matches].sort((a, b) => b.overallScore - a.overallScore).slice(0, 3);
  const activeVerifs = verifications.filter(
    (v) => v.verificationStatus !== 'Verified' && v.verificationStatus !== 'Rejected'
  );
  const recentNotifications = notifications.slice(0, 4);
  const primaryTimeline = topMatches[0]?.agentTimeline ?? [];

  const stats = [
    { label: 'Total Lost Reports', value: lostReports.length },
    { label: 'Total Found Reports', value: foundReports.length },
    { label: 'Potential Matches', value: matches.length },
    { label: 'Verified Matches', value: verifiedMatches.length },
    { label: 'Recovered Items', value: recoveredItems.length },
    { label: 'Active Recovery Cases', value: activeRecoveryCases.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            Welcome back, {currentUser?.name || 'Member'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
            Live summary of reports, AI match recommendations, verification requests, and recovery progress.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('report-lost')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => navigate('report-found')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Report Found
          </button>
        </div>
      </div>

      {/* Live Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4"
          >
            <div className="text-xs text-stone-500 dark:text-stone-400">{s.label}</div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#111114] dark:text-[#F5F2EB]">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: AI Suggested Matches & Recent Reports */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
                <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                  AI Suggested Matches
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('matches')}
                className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
              >
                Open Match Center
              </button>
            </div>

            {topMatches.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400 py-4">
                No matches generated yet. Submit a lost or found report to trigger AI matching.
              </p>
            ) : (
              <div className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
                {topMatches.map((m) => {
                  const lost = items.find((i) => i.id === m.lostItemId);
                  const found = items.find((i) => i.id === m.foundItemId);
                  return (
                    <div key={m.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-mono font-semibold text-[#8A6623] dark:text-[#E5C98B] tabular-nums">
                            {m.overallScore}%
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{m.classification}</span>
                          <span aria-hidden="true">·</span>
                          <span>Status: {m.matchStatus}</span>
                        </div>
                        <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] truncate mt-0.5">
                          {lost?.title || 'Lost Item'} ↔ {found?.title || 'Found Item'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('matches', { matchId: m.id })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] border border-[#E7E2D8] dark:border-[#272522] rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22] shrink-0 cursor-pointer"
                      >
                        Inspect
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Recent Reports
              </h2>
              <button
                type="button"
                onClick={() => navigate('browse-lost')}
                className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
              >
                View Catalog
              </button>
            </div>
            <div className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
              {recentReports.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      <span className={item.itemType === 'lost' ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-[#8A6623] dark:text-[#E5C98B] font-semibold'}>
                        {item.itemType === 'lost' ? 'Lost' : 'Found'}
                      </span>
                      {' · '}
                      {item.category}
                      {' · '}
                      <span className="font-mono tabular-nums">{item.eventDate}</span>
                    </div>
                    <div className="text-sm font-medium text-[#111114] dark:text-[#F5F2EB] truncate">
                      {item.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('item-detail', { itemId: item.id })}
                    className="text-xs font-semibold text-stone-700 dark:text-stone-300 hover:text-[#8A6623] dark:hover:text-[#E5C98B] shrink-0 cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Verifications, Notifications & Agent Timeline */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
                <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                  Active Verification Requests
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('verification')}
                className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
              >
                Open
              </button>
            </div>
            {activeVerifs.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">
                No active verification requests pending.
              </p>
            ) : (
              <div className="space-y-3">
                {activeVerifs.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-lg bg-[#FAF8F5] dark:bg-[#0A0A0C] border border-[#E7E2D8] dark:border-[#272522]"
                  >
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-[#111114] dark:text-[#F5F2EB]">
                        {v.verificationStatus}
                      </span>
                      <span className="font-mono tabular-nums">
                        Consistency: {v.consistencyScore}%
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 line-clamp-2">
                      {v.aiSummary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
                <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                  Recent Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline cursor-pointer"
              >
                All Alerts
              </button>
            </div>
            <div className="space-y-2.5">
              {recentNotifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-[#E7E2D8] dark:border-[#272522] last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-semibold text-[#111114] dark:text-[#F5F2EB]">{n.title}</div>
                    <div className="text-stone-600 dark:text-stone-300 mt-0.5">{n.message}</div>
                  </div>
                  {!n.readStatus && (
                    <span className="text-[11px] font-semibold text-[#8A6623] dark:text-[#E5C98B] shrink-0">
                      Unread
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {primaryTimeline.length > 0 && (
            <AgentTimeline steps={primaryTimeline} title="Latest Recovery Case Timeline" />
          )}

          {activeRecoveryCases.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('recovery')}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#121216] text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
              Track Active Handover ({activeRecoveryCases.length})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
