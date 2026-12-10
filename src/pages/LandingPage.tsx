import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, Lock, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_IMAGE_PATH } from '../data/demoSeed';
import { ItemCard } from '../components/ItemCard';

const FAQS = [
  {
    q: 'How does AI matching work without exposing private item details?',
    a: 'Gemini analyzes visual structure, color, material, and public descriptions to rank potential pairs. Sensitive details like serial numbers, wallet contents, and exact storage locations are isolated in private records and never shown on public listings.',
  },
  {
    q: 'Does a 90%+ match score automatically confirm ownership?',
    a: 'No. High similarity triggers a confidential ownership verification step where the claimant answers private questions checked by our Verification Agent and reviewed by a human administrator or custodian.',
  },
  {
    q: 'Which venues and organizations can use FINDIT AI?',
    a: 'Universities, airports, rail hubs, shopping centers, corporate campuses, events, and city communities can run centralized intake and safe handover workflows.',
  },
  {
    q: 'How do finders and owners coordinate a safe return?',
    a: 'Communication stays inside encrypted in-app messaging with contact-redaction safeguards, and Recovery Coordination suggests staffed public handover desks like transit security or campus reception.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      'Lost my wireless headphones in the main library before finals. FINDIT AI matched the campus desk report in 15 minutes and verified my hidden engraving without revealing anything publicly.',
    name: 'Maya Chen',
    role: 'Graduate Student · Sample User Case',
  },
  {
    quote:
      'Turning in a found wallet used to mean posting risky details online. Here I logged the custody locker privately, and the platform handled verification before we arranged pickup at the transit booth.',
    name: 'Liam Patel',
    role: 'Transit Commuter · Sample User Case',
  },
];

export function LandingPage() {
  const { items, matches, recoveryCases, navigate, currentUser, enterDemoWorkspace } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const lostItems = items.filter((i) => i.itemType === 'lost').slice(0, 3);
  const foundItems = items.filter((i) => i.itemType === 'found').slice(0, 3);

  const recoveredCount = items.filter((i) => i.status === 'recovered').length + recoveryCases.filter((c) => c.recoveryStatus === 'case_closed').length;

  return (
    <div className="bg-[#FAF8F5] dark:bg-[#0A0A0C]">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-sm font-semibold text-[#8A6623] dark:text-[#E5C98B] mb-3">
              Centralized Lost &amp; Found Intelligence
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#111114] dark:text-[#F5F2EB] leading-[1.1] text-balance">
              Lost Something? Let AI Find It.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
              An intelligent Lost &amp; Found platform that connects lost belongings with their
              rightful owners through AI-powered image recognition and smart matching.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) enterDemoWorkspace('demo-claimant');
                  navigate('report-lost');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Report Lost Item
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) enterDemoWorkspace('demo-finder');
                  navigate('report-found');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] hover:border-[#8A6623] dark:hover:border-[#D4AF6A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Report Found Item
              </button>
              <button
                type="button"
                onClick={() => navigate('browse-found')}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Find My Item
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            className="lg:col-span-6"
          >
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#E7E2D8] dark:border-[#272522] bg-[#F4F1EA] dark:bg-[#141418]">
              <img
                src={HERO_IMAGE_PATH}
                alt="Centralized university and transit lost and found reception desk with recovered laptop, wallet, keys, and headphones"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>

        {/* Full-Width Quantitative Platform Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6">
          <div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Active Reports Indexed
            </div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111114] dark:text-[#F5F2EB]">
              {items.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              AI Matches Evaluated
            </div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#8A6623] dark:text-[#E5C98B]">
              {matches.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Verified &amp; Active Cases
            </div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#111114] dark:text-[#D4AF6A]">
              {recoveryCases.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Items Recovered
            </div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-green-600 dark:text-green-400">
              {Math.max(1, recoveredCount)}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works & Multi-Signal AI Matching */}
      <section className="border-t border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0D0D10] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111114] dark:text-[#F5F2EB] text-balance">
              How FINDIT AI Reconnects Belongings Safely
            </h2>
            <p className="mt-2 text-stone-600 dark:text-stone-300">
              Every report passes through a six-agent pipeline combining multimodal image
              understanding, weighted similarity scoring, and private ownership verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-[#FAF8F5] dark:bg-[#121216]">
              <div className="flex items-center gap-2 text-[#8A6623] dark:text-[#E5C98B] font-semibold text-sm mb-3">
                <Sparkles className="w-4 h-4" />
                <span>01. Multimodal Analysis</span>
              </div>
              <h3 className="text-lg font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Structured Visual Extraction
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Upload photos to extract category, colors, material, shape, and visible marks into
                editable metadata without inventing unseen claims.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-[#FAF8F5] dark:bg-[#121216]">
              <div className="flex items-center gap-2 text-[#8A6623] dark:text-[#E5C98B] font-semibold text-sm mb-3">
                <MapPin className="w-4 h-4" />
                <span>02. Weighted AI Matching</span>
              </div>
              <h3 className="text-lg font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Transparent Signal Breakdown
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Matches combine image similarity (30%), description semantics (20%), features (15%),
                category (10%), color (10%), location proximity (10%), and time proximity (5%).
              </p>
            </div>

            <div className="p-6 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-[#FAF8F5] dark:bg-[#121216]">
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 font-semibold text-sm mb-3">
                <Lock className="w-4 h-4" />
                <span>03. Private Verification &amp; Handover</span>
              </div>
              <h3 className="text-lg font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Zero-Leak Proof &amp; Safe Exchange
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Serial numbers and hidden marks remain isolated from public view. Both parties
                confirm recovery at staffed public pickup points.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Lost & Found Catalogs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-14">
        <div>
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
                Recent Lost Reports
              </h2>
              <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                Public summaries actively monitored by the Matching Agent.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('browse-lost')}
              className="text-sm font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse All Lost
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {lostItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onSelect={(id) => navigate('item-detail', { itemId: id })}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
                Recently Found Items
              </h2>
              <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                Confidential marks and exact custody locations stay hidden until verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('browse-found')}
              className="text-sm font-semibold text-[#8A6623] dark:text-[#E5C98B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse All Found
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {foundItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onSelect={(id) => navigate('item-detail', { itemId: id })}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials & FAQ */}
      <section className="border-t border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0D0D10] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB]">
                Sample Recovery Stories
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                Illustrative sample testimonials demonstrating the end-to-end verification flow.
              </p>
            </div>

            {SAMPLE_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.name}
                className="p-5 rounded-xl border border-[#E7E2D8] dark:border-[#272522] bg-[#FAF8F5] dark:bg-[#121216]"
              >
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="mt-3 text-xs font-semibold text-[#111114] dark:text-[#E5C98B]">
                  {t.name}{' '}
                  <span className="font-normal text-stone-500 dark:text-stone-400">
                    · {t.role}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-[#111114] dark:text-[#F5F2EB] mb-6">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#E7E2D8] dark:divide-[#272522] border border-[#E7E2D8] dark:border-[#272522] rounded-xl bg-[#FAF8F5] dark:bg-[#121216]">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="p-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base text-[#111114] dark:text-[#F5F2EB] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#8A6623] dark:text-[#E5C98B] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 p-5 rounded-xl border border-[#E7E2D8] dark:border-[#D4AF6A]/30 bg-[#141418]/5 dark:bg-[#141418] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#8A6623] dark:text-[#E5C98B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
                    Ready to explore the live platform?
                  </div>
                  <div className="text-xs text-stone-600 dark:text-stone-300">
                    Sign in with Google or launch the interactive Demo Workspace with Claimant, Finder, and Admin roles.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => enterDemoWorkspace('demo-claimant')}
                className="px-4 py-2 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Launch Demo Workspace
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
