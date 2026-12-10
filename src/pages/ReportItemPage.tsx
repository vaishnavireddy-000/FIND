import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Sparkles, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ITEM_CATEGORIES,
  type AiItemMetadata,
  type ItemCategory,
  type ItemType,
} from '../types';
import { LeafletMap } from '../components/LeafletMap';

const DRAFT_KEY_PREFIX = 'findit_ai_draft_';

export function ReportItemPage({ itemType }: { itemType: ItemType }) {
  const { submitItemReport, navigate, geminiConfigured, showToast } = useApp();
  const draftKey = `${DRAFT_KEY_PREFIX}${itemType}`;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('Seattle');
  const [stateRegion, setStateRegion] = useState('WA');
  const [country, setCountry] = useState('USA');
  const [latitude, setLatitude] = useState<number>(47.6205);
  const [longitude, setLongitude] = useState<number>(-122.3209);
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [distinctiveFeatures, setDistinctiveFeatures] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Confidential / Found-specific isolated fields
  const [serialNumber, setSerialNumber] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [walletContents, setWalletContents] = useState('');
  const [privateMarks, setPrivateMarks] = useState('');
  const [custodyStatus, setCustodyStatus] = useState('Held by Finder until verified');
  const [exactStorageLocation, setExactStorageLocation] = useState('');
  const [contactPreference, setContactPreference] = useState<'in_app' | 'email'>('in_app');

  const [aiMetadata, setAiMetadata] = useState<AiItemMetadata | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Restore saved draft if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.title) setTitle(d.title);
        if (d.category) setCategory(d.category);
        if (d.description) setDescription(d.description);
        if (d.location) setLocation(d.location);
        if (d.city) setCity(d.city);
        if (d.color) setColor(d.color);
        if (d.brand) setBrand(d.brand);
        if (d.distinctiveFeatures) setDistinctiveFeatures(d.distinctiveFeatures);
      }
    } catch {
      // ignore invalid draft
    }
  }, [draftKey]);

  function handleSaveDraft() {
    localStorage.setItem(
      draftKey,
      JSON.stringify({
        title,
        category,
        description,
        location,
        city,
        color,
        brand,
        distinctiveFeatures,
      })
    );
    showToast('Draft saved locally. You can resume anytime.', 'info');
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setFormError('');
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (images.length + files.length > 4) {
      setFormError('You can attach up to 4 item photos.');
      return;
    }

    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setFormError('Unsupported image format. Please upload JPEG, PNG, or WebP files.');
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        setFormError(`"${file.name}" exceeds the 4 MB upload limit.`);
        return;
      }
    }

    setUploadProgress(25);
    let completed = 0;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string]);
        }
        completed += 1;
        setUploadProgress(Math.round((completed / files.length) * 100));
        if (completed === files.length) {
          setTimeout(() => setUploadProgress(0), 600);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAnalyzePhoto() {
    if (images.length === 0) {
      setAiError('Upload at least one image first to run Gemini multimodal analysis.');
      return;
    }
    setAiError('');
    setAnalyzingAi(true);
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: images[0],
          context: `${title} ${description}`.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gemini image analysis failed.');
      }
      const meta = data.metadata as AiItemMetadata;
      setAiMetadata(meta);
      if (!title.trim() && meta.item_type) setTitle(meta.item_type);
      if (!color.trim() && meta.primary_color) setColor(meta.primary_color);
      if (!brand.trim() && meta.brand && meta.brand !== 'Unknown') setBrand(meta.brand);
      if (!distinctiveFeatures.trim() && meta.visual_features?.length) {
        setDistinctiveFeatures(meta.visual_features.join(', '));
      }
      const matchedCat = ITEM_CATEGORIES.find(
        (c) => c.toLowerCase() === meta.category?.toLowerCase()
      );
      if (matchedCat) setCategory(matchedCat);
      showToast('AI extracted visual metadata. Review or edit any field before submitting.', 'success');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to analyze photo.');
    } finally {
      setAnalyzingAi(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 2) {
      setFormError('Item name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setFormError('Please provide a detailed description (at least 5 characters).');
      return;
    }
    if (location.trim().length < 2) {
      setFormError('Please specify the lost or found location.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitItemReport(
        {
          itemType,
          title: title.trim(),
          description: description.trim(),
          category,
          color: color.trim() || 'Unspecified',
          brand: brand.trim() || 'Unknown',
          distinctiveFeatures: distinctiveFeatures.trim(),
          images,
          location: location.trim(),
          city: city.trim(),
          state: stateRegion.trim(),
          country: country.trim(),
          latitude,
          longitude,
          eventDate,
          eventTime,
          aiMetadata,
          publicListing: true,
        },
        itemType === 'found' || serialNumber || privateMarks || documentNumber || walletContents
          ? {
              serialNumber: serialNumber.trim(),
              documentNumber: documentNumber.trim(),
              walletContents: walletContents.trim(),
              privateMarks: privateMarks.trim(),
              custodyStatus: custodyStatus.trim(),
              exactStorageLocation: exactStorageLocation.trim(),
              contactPreference,
            }
          : undefined
      );

      localStorage.removeItem(draftKey);
      if (result.duplicates.length > 0) {
        showToast(
          `Heads up: ${result.duplicates.length} similar report(s) already exist in ${category}.`,
          'warning'
        );
      }
      navigate(result.newMatches.length > 0 ? 'matches' : 'dashboard');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
          {itemType === 'lost' ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
          {itemType === 'lost'
            ? 'Provide accurate details and photos. Our AI Matching Agent immediately compares your report against found inventory.'
            : 'Log a found item safely. Confidential serial numbers, wallet contents, and storage addresses stay hidden from public view.'}
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image Upload & Gemini Multimodal Recognition */}
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Item Photos &amp; AI Visual Extraction
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Upload up to 4 JPEG, PNG, or WebP photos (max 4 MB each).
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyzePhoto}
              disabled={analyzingAi || images.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#8A6623] dark:text-[#E5C98B] bg-[#FAF8F5] dark:bg-[#1A1A20] border border-[#8A6623]/40 dark:border-[#D4AF6A]/45 hover:bg-[#F4F1EA] dark:hover:bg-[#23232B] rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzingAi ? 'Analyzing with Gemini...' : 'Analyze Photo with AI'}
            </button>
          </div>

          {!geminiConfigured && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Note: Server GEMINI_API_KEY is not configured yet—you can still upload photos and fill metadata manually, or set GEMINI_API_KEY in Settings &gt; Secrets to enable live Gemini image analysis.
            </p>
          )}

          {aiError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              {aiError}
            </div>
          )}

          <label
            htmlFor="item-photo-upload"
            className="flex flex-col items-center justify-center border-2 border-dashed border-[#DDD6C8] dark:border-[#2E2C28] rounded-xl p-6 cursor-pointer hover:border-[#8A6623] dark:hover:border-[#D4AF6A] transition-colors"
          >
            <Upload className="w-6 h-6 text-stone-400 mb-2" />
            <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
              Click to select item photos
            </span>
            <input
              id="item-photo-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageSelect}
              className="sr-only"
            />
          </label>

          {uploadProgress > 0 && (
            <div className="w-full bg-[#EFECE5] dark:bg-[#24242A] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#141418] dark:bg-[#D4AF6A] h-full transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((src, idx) => (
                <div key={idx} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#E7E2D8] dark:border-[#272522]">
                  <img src={src} alt={`Uploaded preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[#0A0A0C]/80 text-[#F5F2EB] hover:bg-red-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {aiMetadata && (
            <div className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522] text-xs space-y-2">
              <div className="flex items-center justify-between font-semibold text-[#111114] dark:text-[#F5F2EB]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                  Structured AI Visual Metadata (Editable Below)
                </span>
                <span className="font-mono tabular-nums text-[#8A6623] dark:text-[#E5C98B]">
                  Confidence: {Math.round((aiMetadata.confidence || 0.85) * 100)}%
                </span>
              </div>
              <pre className="overflow-x-auto text-[11px] font-mono text-stone-600 dark:text-stone-300">
                {JSON.stringify(aiMetadata, null, 2)}
              </pre>
            </div>
          )}
        </section>

        {/* Core Public Item Details */}
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
            Public Listing Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-title" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Item Name *
              </label>
              <input
                id="item-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Matte Black Wireless Headphones"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-category" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Category *
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-color" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Primary Color
              </label>
              <input
                id="item-color"
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g., Black, Cognac Brown, Silver"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-brand" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Brand (if known)
              </label>
              <input
                id="item-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Apple, Fujifilm, Aether"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-description" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Detailed Description *
            </label>
            <textarea
              id="item-description"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                itemType === 'found'
                  ? 'Describe general appearance without revealing serial numbers, wallet contents, or secret marks.'
                  : 'Describe appearance, condition, and context of where you last saw the item.'
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
            />
          </div>

          <div>
            <label htmlFor="item-features" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Visible Distinctive Features
            </label>
            <input
              id="item-features"
              type="text"
              value={distinctiveFeatures}
              onChange={(e) => setDistinctiveFeatures(e.target.value)}
              placeholder="e.g., Foldable hinge, brushed silver accent, braided strap"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
            />
          </div>
        </section>

        {/* Date, Time & OpenStreetMap Location */}
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
            Date, Time &amp; Approximate Location
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="item-date" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                {itemType === 'lost' ? 'Date Lost *' : 'Date Found *'}
              </label>
              <input
                id="item-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm font-mono text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-time" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Approximate Time
              </label>
              <input
                id="item-time"
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm font-mono text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-location" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                {itemType === 'lost' ? 'Last Known Area / Venue *' : 'Found Area / Venue *'}
              </label>
              <input
                id="item-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Central Library 2nd Floor / Terminal B Lounge"
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-city" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                City
              </label>
              <input
                id="item-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-state" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                State / Province
              </label>
              <input
                id="item-state"
                type="text"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="item-country" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Country
              </label>
              <input
                id="item-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Selected GPS
              </span>
              <div className="px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#18181D] border border-[#E7E2D8] dark:border-[#272522] text-xs font-mono tabular-nums text-stone-700 dark:text-stone-300">
                {latitude.toFixed(4)}, {longitude.toFixed(4)}
              </div>
            </div>
          </div>

          <LeafletMap
            centerLat={latitude}
            centerLng={longitude}
            interactivePick
            onPickLocation={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            markers={[
              {
                id: 'picked',
                label: location || 'Selected Location',
                latitude,
                longitude,
                kind: itemType,
              },
            ]}
          />
        </section>

        {/* Confidential / Verification-Only Details */}
        <section className="bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#8A6623] dark:text-[#E5C98B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-[#111114] dark:text-[#F5F2EB]">
                {itemType === 'found'
                  ? 'Confidential Verification & Custody Record (Private)'
                  : 'Additional Identifying Information (Private)'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Stored separately from public listings. Never shown to the public or claimants/finders without administrator verification.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="secret-serial" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Serial / IMEI Number (Optional)
              </label>
              <input
                id="secret-serial"
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="Never published publicly"
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm font-mono text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div>
              <label htmlFor="secret-doc" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Document / ID Last 4 Digits (Optional)
              </label>
              <input
                id="secret-doc"
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm font-mono text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="secret-marks" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Hidden Identifying Marks / Stickers / Wallpaper
              </label>
              <input
                id="secret-marks"
                type="text"
                value={privateMarks}
                onChange={(e) => setPrivateMarks(e.target.value)}
                placeholder="Used exclusively to verify true ownership"
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              />
            </div>

            {itemType === 'found' && (
              <>
                <div className="sm:col-span-2">
                  <label htmlFor="secret-wallet" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Wallet / Bag Contents (Private)
                  </label>
                  <input
                    id="secret-wallet"
                    type="text"
                    value={walletContents}
                    onChange={(e) => setWalletContents(e.target.value)}
                    placeholder="Cards, keys, or notes inside (kept private)"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
                  />
                </div>

                <div>
                  <label htmlFor="secret-custody" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Current Custody Status
                  </label>
                  <select
                    id="secret-custody"
                    value={custodyStatus}
                    onChange={(e) => setCustodyStatus(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
                  >
                    <option>Held by Finder until verified</option>
                    <option>Turned in to Venue Lost &amp; Found Desk</option>
                    <option>Held by Transit / Campus Security</option>
                    <option>Logged with Local Police Desk</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="secret-storage" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Exact Storage Location (Private)
                  </label>
                  <input
                    id="secret-storage"
                    type="text"
                    value={exactStorageLocation}
                    onChange={(e) => setExactStorageLocation(e.target.value)}
                    placeholder="e.g., Locker #14B / Security Safe"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="contact-pref" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Contact Preference
              </label>
              <select
                id="contact-pref"
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value as 'in_app' | 'email')}
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD6C8] dark:border-[#2E2C28] bg-white dark:bg-[#18181D] text-sm text-[#111114] dark:text-[#F5F2EB]"
              >
                <option value="in_app">In-App Encrypted Messaging (Recommended)</option>
                <option value="email">Verified Email Relay Only</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-stone-200 bg-white dark:bg-[#18181D] border border-[#DDD6C8] dark:border-[#2E2C28] rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#22222A] cursor-pointer transition-colors"
          >
            Save Draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-[#E5C98B] bg-[#141418] hover:bg-[#232329] dark:text-[#0A0A0C] dark:bg-[#D4AF6A] dark:hover:bg-[#E2C282] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Submitting & Running Matching Agent...'
              : itemType === 'lost'
                ? 'Submit Lost Report'
                : 'Submit Found Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
