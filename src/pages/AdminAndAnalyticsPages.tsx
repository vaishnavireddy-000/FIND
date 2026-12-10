import { useState } from 'react';
import { BarChart3, CheckCircle2, Flag, Shield, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectPotentialDuplicates } from '../utils/matchingEngine';

export function AdminDashboardPage() {
  const {
    isAdmin,
    users,
    items,
    matches,
    verifications,
    auditLogs,
    recoveryCases,
    reviewVerificationAsAdmin,
    moderateItem,
    moderateUser,
    enterDemoWorkspace,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'verifications' | 'items' | 'users' | 'audit'>('overview');

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-8 text-center space-y-3">
        <Shield className="w-8 h-8 text-amber-600 dark:text-amber-400 mx-auto" />
        <h1 className="text-xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          Administrator Access Required
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto">
          This moderation console is restricted to verified administrators. Switch to the Demo Admin persona or sign in with an authorized admin account.
        </p>
        <button
          type="button"
          onClick={() => enterDemoWorkspace('demo-admin')}
          className="px-4 py-2 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
        >
          Switch to Demo Admin Persona
        </button>
      </div>
    );
  }

  const lostCount = items.filter((i) => i.itemType === 'lost').length;
  const foundCount = items.filter((i) => i.itemType === 'found').length;
  const verifiedRecoveries =
    verifications.filter((v) => v.verificationStatus === 'Verified').length +
    recoveryCases.filter((c) => c.recoveryStatus === 'case_closed').length;
  const flaggedMatches = matches.filter((m) => m.matchStatus === 'reported');

  const duplicatePairs = items.flatMap((it) => {
    const dups = detectPotentialDuplicates(it, items);
    return dups.map((d) => ({ source: it, duplicate: d }));
  }).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            Administrator &amp; Moderation Console
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
            Role-based oversight for user accounts, item moderation, verification disputes, duplicate detection, and audit logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#EFECE5] dark:bg-[#1C1C22] rounded-lg">
          {(
            [
              ['overview', 'Overview'],
              ['verifications', 'Verifications'],
              ['items', 'Items'],
              ['users', 'Users'],
              ['audit', 'Audit Logs'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === id
                  ? 'bg-white dark:bg-[#121216] text-[#111114] dark:text-[#E5C98B] shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Registered Users', value: users.length },
          { label: 'Lost Reports', value: lostCount },
          { label: 'Found Reports', value: foundCount },
          { label: 'Potential Matches', value: matches.length },
          { label: 'Verified Recoveries', value: verifiedRecoveries },
          { label: 'Flagged Disputes', value: flaggedMatches.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4"
          >
            <div className="text-xs text-stone-500 dark:text-stone-400">{kpi.label}</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111114] dark:text-[#F5F2EB]">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              <Flag className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Admin Support Agent: Duplicate &amp; Suspicious Activity</span>
            </div>
            {flaggedMatches.length === 0 && duplicatePairs.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400 py-3">
                No suspicious matches or duplicate report clusters currently detected.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {flaggedMatches.map((fm) => (
                  <div key={fm.id} className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                    Flagged Match {fm.id} · Score {fm.overallScore}%
                  </div>
                ))}
                {duplicatePairs.map((dp, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522] text-stone-700 dark:text-stone-300">
                    Possible duplicate: &ldquo;{dp.source.title}&rdquo; ↔ &ldquo;{dp.duplicate.title}&rdquo;
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span>Pending Verification Reviews</span>
            </div>
            <div className="space-y-2.5">
              {verifications.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg border border-[#E7E2D8] dark:border-[#272522] flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#111114] dark:text-[#F5F2EB]">
                      {v.verificationStatus} · Consistency {v.consistencyScore}%
                    </div>
                    <div className="text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">{v.aiSummary}</div>
                  </div>
                  {v.verificationStatus !== 'Verified' && (
                    <button
                      type="button"
                      onClick={() =>
                        reviewVerificationAsAdmin(v.id, 'Verified', 'Approved by Administrator')
                      }
                      className="px-3 py-1.5 font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shrink-0 cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'verifications' && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E7E2D8] dark:border-[#272522] text-stone-500 dark:text-stone-400">
              <tr>
                <th className="p-3.5">Verification ID</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Consistency</th>
                <th className="p-3.5">Summary</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
              {verifications.map((v) => (
                <tr key={v.id}>
                  <td className="p-3.5 font-mono text-stone-700 dark:text-stone-300">{v.id}</td>
                  <td className="p-3.5 font-semibold text-[#111114] dark:text-[#F5F2EB]">{v.verificationStatus}</td>
                  <td className="p-3.5 font-mono tabular-nums text-[#8A6623] dark:text-[#E5C98B]">{v.consistencyScore}%</td>
                  <td className="p-3.5 max-w-md text-stone-600 dark:text-stone-300">{v.aiSummary}</td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => reviewVerificationAsAdmin(v.id, 'Verified', 'Admin verified')}
                      className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded cursor-pointer"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewVerificationAsAdmin(v.id, 'Rejected', 'Rejected by admin')}
                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'items' && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E7E2D8] dark:border-[#272522] text-stone-500 dark:text-stone-400">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="p-3.5 font-medium text-[#111114] dark:text-[#F5F2EB]">{it.title}</td>
                  <td className="p-3.5 uppercase text-stone-600 dark:text-stone-300">{it.itemType}</td>
                  <td className="p-3.5 text-stone-600 dark:text-stone-300">{it.category}</td>
                  <td className="p-3.5 font-mono text-stone-600 dark:text-stone-300">{it.status}</td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => moderateItem(it.id, 'flagged')}
                      className="px-2.5 py-1 border border-amber-500/60 text-amber-700 dark:text-amber-300 rounded cursor-pointer"
                    >
                      Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateItem(it.id, 'closed')}
                      className="px-2.5 py-1 border border-[#DDD6C8] dark:border-[#2E2C28] text-stone-700 dark:text-stone-200 rounded cursor-pointer"
                    >
                      Close
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E7E2D8] dark:border-[#272522] text-stone-500 dark:text-stone-400">
              <tr>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3.5 font-medium text-[#111114] dark:text-[#F5F2EB] flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-[#8A6623] dark:text-[#E5C98B]" />
                    {u.name}
                  </td>
                  <td className="p-3.5 font-mono text-stone-600 dark:text-stone-300">{u.email}</td>
                  <td className="p-3.5 text-stone-600 dark:text-stone-300">{u.role}</td>
                  <td className="p-3.5 text-stone-600 dark:text-stone-300">{u.accountStatus}</td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        moderateUser(
                          u.id,
                          u.accountStatus === 'suspended' ? 'active' : 'suspended'
                        )
                      }
                      className="px-2.5 py-1 border border-[#DDD6C8] dark:border-[#2E2C28] text-stone-700 dark:text-stone-200 rounded cursor-pointer"
                    >
                      {u.accountStatus === 'suspended' ? 'Restore' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E7E2D8] dark:border-[#272522] text-stone-500 dark:text-stone-400">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Resource</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D8] dark:divide-[#272522]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3.5 font-mono tabular-nums whitespace-nowrap text-stone-500 dark:text-stone-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3.5 text-[#111114] dark:text-[#F5F2EB]">{log.actorName}</td>
                  <td className="p-3.5 font-mono font-semibold text-[#8A6623] dark:text-[#E5C98B]">{log.action}</td>
                  <td className="p-3.5 font-mono text-stone-600 dark:text-stone-300">
                    {log.resourceType}/{log.resourceId}
                  </td>
                  <td className="p-3.5 text-stone-600 dark:text-stone-300">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AnalyticsDashboardPage() {
  const { items, matches, verifications, recoveryCases } = useApp();

  const categoryCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  const categories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
  const maxCatCount = Math.max(1, ...categories.map(([, c]) => c));

  const avgScore =
    matches.length > 0
      ? Math.round(matches.reduce((s, m) => s + m.overallScore, 0) / matches.length)
      : 0;
  const recoveryRate =
    items.length > 0
      ? Math.round(
          ((verifications.filter((v) => v.verificationStatus === 'Verified').length +
            recoveryCases.length) /
            Math.max(1, items.filter((i) => i.itemType === 'lost').length)) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <BarChart3 className="w-5 h-5 text-[#8A6623] dark:text-[#E5C98B]" />
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          Platform Analytics
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
          <div className="text-xs text-stone-500 dark:text-stone-400">Average AI Match Confidence</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#8A6623] dark:text-[#E5C98B] mt-1">
            {avgScore}%
          </div>
        </div>
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
          <div className="text-xs text-stone-500 dark:text-stone-400">Active Case Resolution Rate</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-green-600 dark:text-green-400 mt-1">
            {Math.min(100, recoveryRate)}%
          </div>
        </div>
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5">
          <div className="text-xs text-stone-500 dark:text-stone-400">Lost vs Found Inventory Ratio</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-[#111114] dark:text-[#F5F2EB]">
            {items.filter((i) => i.itemType === 'lost').length} :{' '}
            {items.filter((i) => i.itemType === 'found').length}
          </div>
        </div>
      </div>

      {/* Category Distribution Bar Chart */}
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
          Reports by Item Category
        </h2>
        <div className="space-y-3">
          {categories.map(([cat, count]) => (
            <div key={cat} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-stone-700 dark:text-stone-300">{cat}</span>
                <span className="font-mono tabular-nums text-[#111114] dark:text-[#F5F2EB]">
                  {count}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#EFECE5] dark:bg-[#22222A] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#141418] dark:bg-[#D4AF6A] rounded-full"
                  style={{ width: `${Math.round((count / maxCatCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Match Confidence Distribution */}
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
          Match Classification Breakdown
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(
            [
              'Very Strong Match',
              'Strong Match',
              'Possible Match',
              'Low Confidence',
            ] as const
          ).map((tier) => {
            const count = matches.filter((m) => m.classification === tier).length;
            return (
              <div
                key={tier}
                className="p-4 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-[#FAF8F5] dark:bg-[#18181D]"
              >
                <div className="text-xs text-stone-500 dark:text-stone-400">{tier}</div>
                <div className="text-xl font-bold font-mono tabular-nums mt-1 text-[#111114] dark:text-[#F5F2EB]">{count}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
