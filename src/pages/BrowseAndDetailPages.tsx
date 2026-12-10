import { useMemo, useState } from 'react';
import { ArrowLeft, Lock, MapPin, MessageSquare, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ITEM_CATEGORIES, type ItemType } from '../types';
import { ItemCard } from '../components/ItemCard';
import { LeafletMap } from '../components/LeafletMap';

export function BrowseItemsPage({ itemType }: { itemType: ItemType }) {
  const { items, navigate, currentUser, enterDemoWorkspace } = useApp();

  const [queryText, setQueryText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'title'>('recent');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = items.filter((item) => {
      if (item.itemType !== itemType) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (dateFrom && item.eventDate < dateFrom) return false;
      if (q) {
        const haystack =
          `${item.title} ${item.description} ${item.category} ${item.color} ${item.brand} ${item.location} ${item.city}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [categoryFilter, dateFrom, itemType, items, queryText, sortBy, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
            {itemType === 'lost' ? 'Browse Lost Items' : 'Browse Found Items'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
            {itemType === 'lost'
              ? 'Search reported missing belongings by keyword, category, color, brand, location, or date.'
              : 'Public summaries of found items. Sensitive serial numbers and storage addresses are protected.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!currentUser) enterDemoWorkspace(itemType === 'lost' ? 'demo-claimant' : 'demo-finder');
            navigate(itemType === 'lost' ? 'report-lost' : 'report-found');
          }}
          className="px-4 py-2 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {itemType === 'lost' ? 'Report Lost Item' : 'Report Found Item'}
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="sm:col-span-2 relative">
          <label htmlFor="catalog-search" className="sr-only">
            Search items
          </label>
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            id="catalog-search"
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search name, color, brand, city, or description..."
            className="w-full pl-10 pr-3.5 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm"
          />
        </div>

        <div>
          <label htmlFor="catalog-category" className="sr-only">
            Category filter
          </label>
          <select
            id="catalog-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm"
          >
            <option value="All">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="catalog-status" className="sr-only">
            Status filter
          </label>
          <select
            id="catalog-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-sm"
          >
            <option value="All">All Statuses</option>
            <option value="open">Open</option>
            <option value="matched">Matched</option>
            <option value="verifying">Verifying</option>
            <option value="recovered">Recovered</option>
          </select>
        </div>

        <div className="flex gap-2">
          <input
            aria-label="Filter from date"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="flex-1 px-2.5 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-xs font-mono"
          />
          <select
            aria-label="Sort order"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'title')}
            className="px-2.5 py-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] text-xs"
          >
            <option value="recent">Recent</option>
            <option value="title">A–Z</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            No {itemType} items match your current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setCategoryFilter('All');
              setStatusFilter('All');
              setDateFrom('');
            }}
            className="px-4 py-2 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] border border-[#E7E2D8] dark:border-[#272522] rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onSelect={(id) => navigate('item-detail', { itemId: id })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ItemDetailPage() {
  const {
    items,
    itemSecrets,
    matches,
    selectedItemId,
    currentUser,
    isAdmin,
    navigate,
    startOrOpenConversation,
    enterDemoWorkspace,
  } = useApp();

  const item = items.find((i) => i.id === selectedItemId) ?? items[0];

  if (!item) {
    return (
      <div className="p-8 bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl">
        <p className="text-sm text-stone-600 dark:text-stone-300">Item not found.</p>
      </div>
    );
  }

  const isOwner = currentUser?.id === item.userId;
  const canViewSecrets = isOwner || isAdmin;
  const secret = canViewSecrets ? itemSecrets[item.id] : undefined;
  const relatedMatches = matches.filter(
    (m) => m.lostItemId === item.id || m.foundItemId === item.id
  );

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(item.itemType === 'lost' ? 'browse-lost' : 'browse-found')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-[#111114] dark:hover:text-[#E5C98B] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {item.itemType === 'lost' ? 'Lost' : 'Found'} Catalog
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl overflow-hidden">
            <div className="aspect-[4/3] bg-[#F4F1EA] dark:bg-[#1A1A20]">
              {item.images[0] ? (
                <img
                  src={item.images[0]}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-stone-500">
                  No photo uploaded
                </div>
              )}
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-semibold text-[#8A6623] dark:text-[#E5C98B]">
                  {item.itemType === 'lost' ? 'Lost Item' : 'Found Item'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>Status: {item.status}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.eventDate}</span>
              </div>

              <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">{item.title}</h1>
              <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                {item.description}
              </p>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E7E2D8] dark:border-[#272522] text-sm">
                <div>
                  <dt className="text-xs text-stone-500 dark:text-stone-400">Color</dt>
                  <dd className="font-medium text-[#111114] dark:text-[#F5F2EB] mt-0.5">{item.color || 'Unspecified'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500 dark:text-stone-400">Brand</dt>
                  <dd className="font-medium text-[#111114] dark:text-[#F5F2EB] mt-0.5">{item.brand || 'Unknown'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500 dark:text-stone-400">Approximate Area</dt>
                  <dd className="font-medium text-[#111114] dark:text-[#F5F2EB] mt-0.5">{item.location}</dd>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <dt className="text-xs text-stone-500 dark:text-stone-400">Distinctive Features</dt>
                  <dd className="font-medium text-[#111114] dark:text-[#F5F2EB] mt-0.5">
                    {item.distinctiveFeatures || 'None listed publicly'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {item.aiMetadata && (
            <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
                  AI-Extracted Visual Metadata
                </span>
                <span className="text-xs font-mono tabular-nums text-stone-500">
                  Confidence {Math.round(item.aiMetadata.confidence * 100)}%
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">
                Type: {item.aiMetadata.item_type} · Primary Color: {item.aiMetadata.primary_color} ·
                Features: {item.aiMetadata.visual_features.join(', ')}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* OpenStreetMap Approximate Pin */}
          <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              <MapPin className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
              <span>Approximate Zone Map</span>
            </div>
            <LeafletMap
              centerLat={item.latitude ?? 47.6205}
              centerLng={item.longitude ?? -122.3209}
              zoom={14}
              markers={[
                {
                  id: item.id,
                  label: `${item.location} (${item.city})`,
                  latitude: item.latitude ?? 47.6205,
                  longitude: item.longitude ?? -122.3209,
                  kind: item.itemType,
                },
              ]}
            />
          </div>

          {/* Privacy Guardrail Section */}
          <div className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
              <Lock className="w-4 h-4 text-[#8A6623] dark:text-[#E5C98B]" />
              <span>Private Custody &amp; Verification Data</span>
            </div>

            {canViewSecrets && secret ? (
              <dl className="space-y-2 text-xs text-stone-700 dark:text-stone-300">
                <div>
                  <dt className="text-stone-500">Custody Status</dt>
                  <dd className="font-medium">{secret.custodyStatus || 'Not specified'}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">Exact Storage Location (Restricted)</dt>
                  <dd className="font-medium">{secret.exactStorageLocation || 'Not specified'}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">Private Identifying Marks</dt>
                  <dd className="font-medium">{secret.privateMarks || 'None'}</dd>
                </div>
                {secret.serialNumber && (
                  <div>
                    <dt className="text-stone-500">Serial Number</dt>
                    <dd className="font-mono">{secret.serialNumber}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                Serial numbers, document numbers, wallet contents, private identifying marks, and exact storage locations are hidden to protect rightful owners and prevent fraudulent claims.
              </p>
            )}

            <div className="pt-2 flex flex-col gap-2">
              {relatedMatches.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) enterDemoWorkspace('demo-claimant');
                      navigate('verification', { matchId: relatedMatches[0].id });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Verify Ownership ({relatedMatches[0].overallScore}% Match)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) enterDemoWorkspace('demo-claimant');
                      const convId = startOrOpenConversation(relatedMatches[0].id);
                      navigate('messages', { conversationId: convId });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#111114] dark:text-[#F5F2EB] border border-[#E7E2D8] dark:border-[#272522] rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22] cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Message Matched Party
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) enterDemoWorkspace(item.itemType === 'found' ? 'demo-claimant' : 'demo-finder');
                    navigate(item.itemType === 'found' ? 'report-lost' : 'report-found');
                  }}
                  className="w-full px-4 py-2.5 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg cursor-pointer"
                >
                  {item.itemType === 'found'
                    ? 'Submit Matching Lost Report to Claim'
                    : 'Report If You Found This Item'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
