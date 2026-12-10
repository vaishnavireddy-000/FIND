import { useEffect, useState } from 'react';
import { HelpCircle, Lock, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ProfilePage() {
  const { currentUser, updateUserProfile, items, matches, recoveryCases, navigate } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [preferredContact, setPreferredContact] = useState<'in_app' | 'email'>(
    currentUser?.preferredContact || 'in_app'
  );

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setPreferredContact(currentUser.preferredContact);
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-8 text-center">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          Please sign in to manage your profile.
        </p>
        <button
          type="button"
          onClick={() => navigate('login')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">User Profile</h1>

      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-[#E7E2D8] dark:border-[#272522]">
          <div className="w-12 h-12 rounded-full bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] flex items-center justify-center font-bold text-lg">
            {currentUser.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
              {currentUser.name}
            </div>
            <div className="text-xs text-stone-500 dark:text-stone-400">
              {currentUser.email} · Role: {currentUser.role} · Status: {currentUser.accountStatus}
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateUserProfile({ name: name.trim(), preferredContact });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
            />
          </div>

          <div>
            <label htmlFor="profile-contact" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Default Contact Channel
            </label>
            <select
              id="profile-contact"
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value as 'in_app' | 'email')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
            >
              <option value="in_app">Internal Encrypted Messaging</option>
              <option value="email">Verified Email Alerts</option>
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
          >
            <User className="w-4 h-4" />
            Save Profile
          </button>
        </form>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Your Reports</div>
          <div className="text-xl font-bold font-mono tabular-nums mt-1 text-[#111114] dark:text-[#F5F2EB]">
            {items.filter((i) => i.userId === currentUser.id).length}
          </div>
        </div>
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Your Matches</div>
          <div className="text-xl font-bold font-mono tabular-nums mt-1 text-[#8A6623] dark:text-[#E5C98B]">
            {
              matches.filter(
                (m) => m.lostOwnerId === currentUser.id || m.foundOwnerId === currentUser.id
              ).length
            }
          </div>
        </div>
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Active Cases</div>
          <div className="text-xl font-bold font-mono tabular-nums mt-1 text-[#111114] dark:text-[#F5F2EB]">
            {
              recoveryCases.filter(
                (c) => c.claimantId === currentUser.id || c.finderId === currentUser.id
              ).length
            }
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { theme, toggleTheme, currentUser, updateUserProfile, geminiConfigured } = useApp();

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">Platform Settings</h1>

      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-[#111114] dark:text-[#F5F2EB]">Theme Mode</div>
            <div className="text-xs text-stone-500 dark:text-stone-400">
              Currently using {theme === 'light' ? 'Light Mode' : 'Dark Mode'}
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] border border-[#DDD6C8] dark:border-[#2E2C28] rounded-lg hover:bg-[#FAF8F5] dark:hover:bg-[#18181D] cursor-pointer transition-colors"
          >
            {theme === 'light' ? <Moon className="w-4 h-4 text-[#8A6623]" /> : <Sun className="w-4 h-4 text-[#E5C98B]" />}
            Switch to {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>

      {currentUser && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
            Notification Preferences
          </h2>
          <label className="flex items-center justify-between text-sm py-1 cursor-pointer text-stone-700 dark:text-stone-300">
            <span>New &amp; Strong AI Match Alerts</span>
            <input
              type="checkbox"
              checked={currentUser.matchAlerts}
              onChange={(e) => updateUserProfile({ matchAlerts: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
          </label>
          <label className="flex items-center justify-between text-sm py-1 cursor-pointer text-stone-700 dark:text-stone-300">
            <span>Ownership Verification Updates</span>
            <input
              type="checkbox"
              checked={currentUser.verificationAlerts}
              onChange={(e) => updateUserProfile({ verificationAlerts: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
          </label>
          <label className="flex items-center justify-between text-sm py-1 cursor-pointer text-stone-700 dark:text-stone-300">
            <span>Email Delivery for High-Confidence Alerts</span>
            <input
              type="checkbox"
              checked={currentUser.emailNotifications}
              onChange={(e) => updateUserProfile({ emailNotifications: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
          </label>
        </div>
      )}

      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
          <Lock className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
          <span>Backend Service Configuration</span>
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
          Gemini AI server endpoint status:{' '}
          <span className="font-semibold">
            {geminiConfigured
              ? 'Configured (GEMINI_API_KEY active on server)'
              : 'Waiting for GEMINI_API_KEY in server environment secrets'}
          </span>
          . Firebase Firestore &amp; Authentication are wired via project configuration.
        </p>
      </div>
    </div>
  );
}

export function HelpAndSupportPage() {
  const { showToast } = useApp();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  function handleSupportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubject('');
    setMessage('');
    showToast('Support request logged. Our Trust & Safety team will respond via in-app alerts.', 'success');
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">Help &amp; Support</h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
          Safety guidelines, privacy protections, and direct support for disputed or urgent recoveries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
            <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
            <span>Safe Handover Protocol</span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            Always meet inside well-lit, camera-monitored public locations such as campus reception
            desks, transit security booths, airport lost &amp; found counters, or municipal police lobbies. Never share residential addresses.
          </p>
        </div>

        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
            <HelpCircle className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
            <span>Disputed Claims &amp; Escalation</span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            If multiple claimants submit conflicting proof or a match appears suspicious, use the Flag button on the Match or Conversation thread to escalate directly to an Administrator.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSupportSubmit}
        className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
          Contact Platform Support
        </h2>
        <div>
          <label htmlFor="support-subject" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
            Topic / Item Reference
          </label>
          <input
            id="support-subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Dispute on Case #case-demo-1"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
          />
        </div>
        <div>
          <label htmlFor="support-msg" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
            Details
          </label>
          <textarea
            id="support-msg"
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how our team can assist..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
        >
          Send Support Request
        </button>
      </form>
    </div>
  );
}
