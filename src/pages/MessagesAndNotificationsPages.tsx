import { useState } from 'react';
import { Bell, CheckCheck, Flag, ImagePlus, Lock, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function MessagesPage() {
  const {
    conversations,
    messagesByConv,
    selectedConversationId,
    navigate,
    currentUser,
    sendMessage,
    reportConversation,
  } = useApp();

  const [activeId, setActiveId] = useState<string>(
    selectedConversationId || conversations[0]?.id || ''
  );
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');

  const activeThread = conversations.find((c) => c.id === activeId) ?? conversations[0];
  const messages = activeThread ? messagesByConv[activeThread.id] || [] : [];

  function handleAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, or WebP images can be attached.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('Image attachment must be under 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachment(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThread || (!draft.trim() && !attachment)) return;
    await sendMessage(activeThread.id, draft.trim() || 'Shared an image attachment.', attachment);
    setDraft('');
    setAttachment(undefined);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            Secure Internal Messaging
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#8A6623] dark:text-[#E5C98B]" />
            Personal phone numbers and email addresses are automatically masked to keep handovers safe.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-hidden min-h-[520px]">
        {/* Thread List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E7E2D8] dark:border-[#272522] divide-y divide-[#E7E2D8] dark:divide-[#272522]">
          {conversations.length === 0 ? (
            <div className="p-6 text-sm text-stone-500 dark:text-stone-400">
              No conversations yet. Accept a match to message the other party safely.
            </div>
          ) : (
            conversations.map((conv) => {
              const selected = activeThread?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#141418]/10 dark:bg-[#D4AF6A]/15'
                      : 'hover:bg-[#FAF8F5] dark:hover:bg-[#18181D]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-semibold text-[#111114] dark:text-[#F5F2EB] truncate">
                      {conv.itemTitle}
                    </span>
                    <span className="text-[#8A6623] dark:text-[#E5C98B]">{conv.status}</span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 truncate">
                    {conv.lastMessage}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Active Conversation */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          {!activeThread ? (
            <div className="p-8 text-sm text-stone-500 dark:text-stone-400">Select a conversation thread.</div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-[#E7E2D8] dark:border-[#272522] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                    {activeThread.itemTitle}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Thread Status: {activeThread.status}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('recovery')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] border border-[#DDD6C8] dark:border-[#2E2C28] hover:bg-[#FAF8F5] dark:hover:bg-[#18181D] rounded-lg cursor-pointer transition-colors"
                  >
                    Coordinate Handover
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reportConversation(activeThread.id, 'Flagged by participant for review.')
                    }
                    aria-label="Report conversation"
                    className="p-1.5 text-stone-400 hover:text-amber-600 rounded-lg cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px]">
                {messages.map((msg) => {
                  const mine = msg.senderId === currentUser?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'bg-[#141418] text-[#F5F2EB] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                            : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-[#111114] dark:text-[#F5F2EB]'
                        }`}
                      >
                        <div className={`text-[11px] mb-0.5 ${mine ? 'text-[#E5C98B] dark:text-[#0A0A0C]/75' : 'text-stone-500 dark:text-stone-400'}`}>
                          {msg.senderName}
                        </div>
                        <p className="leading-relaxed">{msg.message}</p>
                        {msg.attachmentUrl && (
                          <img
                            src={msg.attachmentUrl}
                            alt="Message attachment"
                            className="mt-2 rounded-lg max-h-40 object-cover"
                          />
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-stone-400 mt-1">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {msg.readBy.length > 1 ? 'Read' : 'Sent'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-[#E7E2D8] dark:border-[#272522] space-y-2"
              >
                {errorMsg && <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>}
                {attachment && (
                  <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
                    <span>Photo attached</span>
                    <button
                      type="button"
                      onClick={() => setAttachment(undefined)}
                      className="text-red-500 underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="chat-image"
                    aria-label="Attach image"
                    className="p-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] text-stone-600 dark:text-stone-300 hover:bg-[#FAF8F5] dark:hover:bg-[#18181D] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <input
                      id="chat-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAttachment}
                      className="sr-only"
                    />
                  </label>
                  <input
                    aria-label="Message text"
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message about pickup timing or verification..."
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#141418] hover:bg-[#232329] text-[#E5C98B] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] dark:text-[#0A0A0C] text-sm font-semibold cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
    currentUser,
    updateUserProfile,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.readStatus : true));

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            Notification Center
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
            Alerts from the Notification Agent for new matches, verification requests, messages, and handover updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-1 bg-[#EFECE5] dark:bg-[#1C1C22] rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#121216] text-[#111114] dark:text-[#F5F2EB]'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white dark:bg-[#121216] text-[#111114] dark:text-[#F5F2EB]'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Unread
            </button>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] border border-[#DDD6C8] dark:border-[#2E2C28] hover:bg-[#FAF8F5] dark:hover:bg-[#18181D] rounded-lg cursor-pointer transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>
        </div>
      </div>

      {/* Preferences Strip */}
      {currentUser && (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4 flex flex-wrap items-center gap-6 text-xs">
          <span className="font-semibold text-[#111114] dark:text-[#F5F2EB]">Preferences:</span>
          <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={currentUser.matchAlerts}
              onChange={(e) => updateUserProfile({ matchAlerts: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
            Match Alerts
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={currentUser.verificationAlerts}
              onChange={(e) => updateUserProfile({ verificationAlerts: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
            Verification Reminders
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={currentUser.emailNotifications}
              onChange={(e) => updateUserProfile({ emailNotifications: e.target.checked })}
              className="accent-[#141418] dark:accent-[#D4AF6A]"
            />
            Email Notifications
          </label>
        </div>
      )}

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-8 text-center text-sm text-stone-500 dark:text-stone-400">
            No notifications in this view.
          </div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <Bell
                  className={`w-4 h-4 mt-1 shrink-0 ${
                    n.readStatus ? 'text-stone-400' : 'text-[#8A6623] dark:text-[#E5C98B]'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                    {n.title}
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 leading-relaxed">
                    {n.message}
                  </p>
                  <div className="text-[11px] font-mono text-stone-400 mt-1 tabular-nums">
                    {new Date(n.createdAt).toLocaleString()} · {n.readStatus ? 'Read' : 'Unread'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.readStatus && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 border border-[#DDD6C8] dark:border-[#2E2C28] hover:bg-[#FAF8F5] dark:hover:bg-[#18181D] rounded-lg cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    navigate((n.actionRoute as 'matches' | 'verification' | 'recovery') || 'matches');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer transition-colors"
                >
                  Open
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
