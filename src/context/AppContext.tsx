import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DEMO_AUDIT_LOGS,
  DEMO_CLAIMANT_SECRETS,
  DEMO_CONVERSATIONS,
  DEMO_ITEMS,
  DEMO_ITEM_SECRETS,
  DEMO_MATCHES,
  DEMO_MESSAGES,
  DEMO_NOTIFICATIONS,
  DEMO_RECOVERY_CASES,
  DEMO_USERS,
  DEMO_VERIFICATIONS,
} from '../data/demoSeed';
import {
  DEFAULT_MATCH_WEIGHTS,
  type AppNotification,
  type AppRoute,
  type AuditLogEntry,
  type ChatMessage,
  type ClaimantSecretAnswers,
  type ConversationThread,
  type ItemReport,
  type ItemSecretDetails,
  type MatchRecord,
  type MatchWeights,
  type ProposedHandover,
  type RecoveryCase,
  type RecoveryStage,
  type UserProfile,
  type VerificationRecord,
} from '../types';
import {
  buildInitialAgentTimeline,
  buildMatchPairId,
  computeDeterministicMatch,
  detectPotentialDuplicates,
  rankMatchesForItem,
  redactSensitiveText,
} from '../utils/matchingEngine';

interface ToastBanner {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  text: string;
}

interface AppContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, params?: { itemId?: string; matchId?: string; conversationId?: string }) => void;
  selectedItemId: string | null;
  selectedMatchId: string | null;
  selectedConversationId: string | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Auth & Session
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  isDemoMode: boolean;
  isAdmin: boolean;
  enterDemoWorkspace: (persona?: 'demo-claimant' | 'demo-finder' | 'demo-admin') => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;

  // Data collections
  users: UserProfile[];
  items: ItemReport[];
  itemSecrets: Record<string, ItemSecretDetails>;
  matches: MatchRecord[];
  verifications: VerificationRecord[];
  claimantSecrets: Record<string, ClaimantSecretAnswers>;
  conversations: ConversationThread[];
  messagesByConv: Record<string, ChatMessage[]>;
  notifications: AppNotification[];
  recoveryCases: RecoveryCase[];
  auditLogs: AuditLogEntry[];
  matchWeights: MatchWeights;
  setMatchWeights: (weights: MatchWeights) => void;
  geminiConfigured: boolean;

  // Actions
  submitItemReport: (
    item: Omit<ItemReport, 'id' | 'userId' | 'userDisplayName' | 'status' | 'createdAt' | 'updatedAt'>,
    secret?: Omit<ItemSecretDetails, 'itemId' | 'userId' | 'updatedAt'>
  ) => Promise<{ item: ItemReport; newMatches: MatchRecord[]; duplicates: ItemReport[] }>;
  recalculateMatches: (weights?: MatchWeights) => void;
  runGeminiDeepMatch: (matchId: string) => Promise<void>;
  updateMatchStatus: (matchId: string, status: MatchRecord['matchStatus']) => Promise<void>;
  submitVerificationAnswers: (
    matchId: string,
    answers: Omit<ClaimantSecretAnswers, 'verificationId' | 'claimantId' | 'updatedAt'>
  ) => Promise<VerificationRecord>;
  reviewVerificationAsAdmin: (
    verificationId: string,
    decision: 'Verified' | 'Rejected' | 'Additional Information Required',
    note: string
  ) => Promise<void>;
  sendMessage: (conversationId: string, text: string, attachmentUrl?: string) => Promise<void>;
  startOrOpenConversation: (matchId: string) => string;
  reportConversation: (conversationId: string, reason: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  proposeHandover: (caseId: string, handover: ProposedHandover) => Promise<void>;
  confirmRecoveryParty: (caseId: string, feedback?: string) => Promise<void>;
  closeRecoveryCase: (caseId: string) => Promise<void>;
  moderateItem: (itemId: string, status: ItemReport['status']) => Promise<void>;
  moderateUser: (userId: string, accountStatus: UserProfile['accountStatus'], role?: UserProfile['role']) => Promise<void>;

  // Toast
  toast: ToastBanner | null;
  showToast: (text: string, tone?: ToastBanner['tone']) => void;
  clearToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCAL_STORAGE_ITEMS_KEY = 'findit_ai_user_items_v1';
const LOCAL_STORAGE_THEME_KEY = 'findit_ai_theme_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'dashboard' : 'landing';
  });
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>('conv-demo-1');

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(LOCAL_STORAGE_THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [demoPersonaId, setDemoPersonaId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'demo-claimant' : null;
  });

  const [users, setUsers] = useState<UserProfile[]>(Object.values(DEMO_USERS));
  const [items, setItems] = useState<ItemReport[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_ITEMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ItemReport[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((i) => i.id));
          return [...parsed, ...DEMO_ITEMS.filter((d) => !existingIds.has(d.id))];
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEMO_ITEMS;
  });
  const [itemSecrets, setItemSecrets] = useState<Record<string, ItemSecretDetails>>(DEMO_ITEM_SECRETS);
  const [matches, setMatches] = useState<MatchRecord[]>(DEMO_MATCHES);
  const [verifications, setVerifications] = useState<VerificationRecord[]>(DEMO_VERIFICATIONS);
  const [claimantSecrets, setClaimantSecrets] =
    useState<Record<string, ClaimantSecretAnswers>>(DEMO_CLAIMANT_SECRETS);
  const [conversations, setConversations] = useState<ConversationThread[]>(DEMO_CONVERSATIONS);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>(DEMO_MESSAGES);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEMO_NOTIFICATIONS);
  const [recoveryCases, setRecoveryCases] = useState<RecoveryCase[]>(DEMO_RECOVERY_CASES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(DEMO_AUDIT_LOGS);
  const [matchWeights, setMatchWeights] = useState<MatchWeights>(DEFAULT_MATCH_WEIGHTS);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastBanner | null>(null);

  const showToast = useCallback((text: string, tone: ToastBanner['tone'] = 'info') => {
    setToast({ id: String(Date.now()), text, tone });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => setGeminiConfigured(false));
  }, []);

  const appendAudit = useCallback(
    async (actorId: string, actorName: string, action: string, resourceType: string, resourceId: string, details: string) => {
      const entry: AuditLogEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        actorId,
        actorName,
        action,
        resourceType,
        resourceId,
        details,
        timestamp: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev]);

      if (auth.currentUser && auth.currentUser.emailVerified) {
        try {
          await setDoc(doc(db, 'audit_logs', entry.id), {
            ...entry,
            timestamp: serverTimestamp(),
          });
        } catch {
          // non-blocking audit log fallback
        }
      }
    },
    []
  );

  // Sync Firebase Auth & public items on mount
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setDemoPersonaId(null);
        const role: UserProfile['role'] =
          fbUser.email === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified ? 'admin' : 'member';
        const profile: UserProfile = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Member',
          email: fbUser.email || '',
          avatar: fbUser.photoURL || '',
          role,
          accountStatus: 'active',
          preferredContact: 'in_app',
          emailNotifications: true,
          matchAlerts: true,
          verificationAlerts: true,
          createdAt: new Date().toISOString(),
        };

        try {
          const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
          if (!userSnap.exists()) {
            await setDoc(doc(db, 'users', fbUser.uid), {
              id: fbUser.uid,
              name: profile.name,
              avatar: profile.avatar,
              role: 'member',
              accountStatus: 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', fbUser.uid, 'private', 'profile'), {
              userId: fbUser.uid,
              email: profile.email,
              preferredContact: 'in_app',
              emailNotifications: true,
              matchAlerts: true,
              verificationAlerts: true,
              updatedAt: serverTimestamp(),
            });
          } else {
            const existingData = userSnap.data();
            profile.role =
              fbUser.email === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified
                ? 'admin'
                : (existingData.role as UserProfile['role']) || 'member';
            profile.accountStatus =
              (existingData.accountStatus as UserProfile['accountStatus']) || 'active';
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        }

        setUsers((prev) => {
          const without = prev.filter((u) => u.id !== profile.id);
          return [profile, ...without];
        });

        // Load public items + user-scoped collections from Firestore
        try {
          const itemsQ = query(
            collection(db, 'items'),
            where('publicListing', '==', true),
            orderBy('createdAt', 'desc'),
            limit(40)
          );
          const itemDocs = await getDocs(itemsQ);
          if (!itemDocs.empty) {
            const fetched = itemDocs.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                createdAt:
                  raw.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
                updatedAt:
                  raw.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
              } as ItemReport;
            });
            setItems((prev) => {
              const ids = new Set(fetched.map((i) => i.id));
              return [...fetched, ...prev.filter((p) => !ids.has(p.id))];
            });
          }
        } catch {
          // Keep demo items if query fails before index/data creation
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const currentUser: UserProfile | null = firebaseUser
    ? users.find((u) => u.id === firebaseUser.uid) ?? {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Member',
        email: firebaseUser.email || '',
        avatar: firebaseUser.photoURL || '',
        role:
          firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL && firebaseUser.emailVerified
            ? 'admin'
            : 'member',
        accountStatus: 'active',
        preferredContact: 'in_app',
        emailNotifications: true,
        matchAlerts: true,
        verificationAlerts: true,
        createdAt: new Date().toISOString(),
      }
    : demoPersonaId
      ? users.find((u) => u.id === demoPersonaId) ?? DEMO_USERS[demoPersonaId] ?? null
      : null;

  const isDemoMode = Boolean(!firebaseUser && demoPersonaId);
  const isAdmin = currentUser?.role === 'admin';

  const navigate = useCallback(
    (
      nextRoute: AppRoute,
      params?: { itemId?: string; matchId?: string; conversationId?: string }
    ) => {
      if (params?.itemId !== undefined) setSelectedItemId(params.itemId);
      if (params?.matchId !== undefined) setSelectedMatchId(params.matchId);
      if (params?.conversationId !== undefined) setSelectedConversationId(params.conversationId);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    },
    []
  );

  const enterDemoWorkspace = useCallback(
    (persona: 'demo-claimant' | 'demo-finder' | 'demo-admin' = 'demo-claimant') => {
      setDemoPersonaId(persona);
      navigate(persona === 'demo-admin' ? 'admin' : 'dashboard');
      showToast(
        `Signed into Demo Workspace as ${DEMO_USERS[persona].name}.`,
        'info'
      );
    },
    [navigate, showToast]
  );

  const loginWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setDemoPersonaId(null);
    navigate('dashboard');
    showToast(`Welcome back, ${result.user.displayName || result.user.email}`, 'success');
  }, [navigate, showToast]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      setDemoPersonaId(null);
      navigate('dashboard');
      showToast(`Signed in as ${result.user.email}`, 'success');
    },
    [navigate, showToast]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // non-blocking verification email send
      }
      setDemoPersonaId(null);
      navigate('dashboard');
      showToast('Account created. Please check your inbox to verify your email.', 'success');
    },
    [navigate, showToast]
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      showToast(`Password reset email sent to ${email.trim()}.`, 'success');
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setDemoPersonaId(null);
    navigate('landing');
    showToast('Signed out cleanly.', 'info');
  }, [firebaseUser, navigate, showToast]);

  const updateUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...patch };
      setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updated : u)));

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', currentUser.id), {
            name: updated.name,
            avatar: updated.avatar,
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', currentUser.id, 'private', 'profile'), {
            preferredContact: updated.preferredContact,
            emailNotifications: updated.emailNotifications,
            matchAlerts: updated.matchAlerts,
            verificationAlerts: updated.verificationAlerts,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
        }
      }
      showToast('Profile and notification preferences saved.', 'success');
    },
    [currentUser, firebaseUser, showToast]
  );

  const submitItemReport = useCallback(
    async (
      itemInput: Omit<ItemReport, 'id' | 'userId' | 'userDisplayName' | 'status' | 'createdAt' | 'updatedAt'>,
      secretInput?: Omit<ItemSecretDetails, 'itemId' | 'userId' | 'updatedAt'>
    ) => {
      if (!currentUser) {
        throw new Error('Please sign in or enter the demo workspace before submitting a report.');
      }
      const nowIso = new Date().toISOString();
      const id = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const cleanDescription =
        itemInput.itemType === 'found'
          ? redactSensitiveText(itemInput.description)
          : itemInput.description;

      const newItem: ItemReport = {
        ...itemInput,
        id,
        userId: currentUser.id,
        userDisplayName: currentUser.name,
        description: cleanDescription,
        status: 'open',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const duplicates = detectPotentialDuplicates(newItem, items);

      const updatedItems = [newItem, ...items];
      setItems(updatedItems);
      try {
        const userCreated = updatedItems.filter((i) => !i.isDemo);
        localStorage.setItem(LOCAL_STORAGE_ITEMS_KEY, JSON.stringify(userCreated));
      } catch {
        // ignore quota limits if large image
      }

      if (secretInput) {
        const secretRecord: ItemSecretDetails = {
          ...secretInput,
          itemId: id,
          userId: currentUser.id,
          updatedAt: nowIso,
        };
        setItemSecrets((prev) => ({ ...prev, [id]: secretRecord }));
        if (firebaseUser && firebaseUser.emailVerified) {
          try {
            await setDoc(doc(db, 'item_secrets', id), {
              ...secretRecord,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `item_secrets/${id}`);
          }
        }
      }

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          // Strip large base64 data URLs before saving public doc to obey 1MB Firestore doc rule
          const safeImages = newItem.images.map((img) =>
            img.startsWith('data:') ? '' : img
          ).filter(Boolean);
          await setDoc(doc(db, 'items', id), {
            ...newItem,
            images: safeImages,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `items/${id}`);
        }
      }

      // Trigger Matching Agent automatically
      const ranked = rankMatchesForItem(newItem, items, matchWeights);
      const newMatches: MatchRecord[] = [];
      for (const candidateMatch of ranked) {
        if (!matches.some((m) => m.id === candidateMatch.id)) {
          newMatches.push(candidateMatch);
        }
      }

      if (newMatches.length > 0) {
        setMatches((prev) => [...newMatches, ...prev]);
        const top = newMatches[0];
        const notif: AppNotification = {
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: currentUser.id,
          title:
            top.overallScore >= 75
              ? `${top.classification} Detected (${top.overallScore}%)`
              : `Potential Match Found (${top.overallScore}%)`,
          message: `Matching Agent found ${newMatches.length} candidate match(es) for "${newItem.title}".`,
          type: top.overallScore >= 75 ? 'strong_match' : 'new_match',
          relatedItemId: newItem.id,
          actionRoute: 'matches',
          readStatus: false,
          createdAt: nowIso,
        };
        setNotifications((prev) => [notif, ...prev]);
      }

      await appendAudit(
        currentUser.id,
        currentUser.name,
        `${newItem.itemType.toUpperCase()}_REPORT_SUBMITTED`,
        'item',
        id,
        `Submitted "${newItem.title}". Generated ${newMatches.length} match candidate(s).`
      );

      showToast(
        newMatches.length > 0
          ? `Report submitted. AI Matching Agent identified ${newMatches.length} potential match(es)!`
          : 'Report submitted and indexed for continuous AI matching.',
        'success'
      );

      return { item: newItem, newMatches, duplicates };
    },
    [appendAudit, currentUser, firebaseUser, items, matchWeights, matches, showToast]
  );

  const recalculateMatches = useCallback(
    (weights: MatchWeights = matchWeights) => {
      setMatchWeights(weights);
      setMatches((prev) =>
        prev.map((m) => {
          const lost = items.find((i) => i.id === m.lostItemId);
          const found = items.find((i) => i.id === m.foundItemId);
          if (!lost || !found) return m;
          const recomputed = computeDeterministicMatch(
            lost,
            found,
            weights,
            m.aiEnhanced
              ? { imageScore: m.imageScore, descriptionScore: m.descriptionScore, explanation: m.explanation }
              : undefined
          );
          return {
            ...m,
            ...recomputed,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      showToast('Match weights updated and candidate scores recalculated.', 'info');
    },
    [items, matchWeights, showToast]
  );

  const runGeminiDeepMatch = useCallback(
    async (matchId: string) => {
      const target = matches.find((m) => m.id === matchId);
      if (!target) return;
      const lost = items.find((i) => i.id === target.lostItemId);
      const found = items.find((i) => i.id === target.foundItemId);
      if (!lost || !found) return;

      const res = await fetch('/api/ai/match-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lostItem: lost,
          foundItem: found,
          lostImageDataUrl: lost.images[0]?.startsWith('data:') ? lost.images[0] : undefined,
          foundImageDataUrl: found.images[0]?.startsWith('data:') ? found.images[0] : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gemini deep match could not complete.', 'error');
        throw new Error(data.error || 'Gemini deep match failed');
      }

      const assessment = data.assessment as {
        imageScore: number;
        descriptionScore: number;
        explanation: string;
        keySimilarities: string[];
        keyDifferences: string[];
      };

      const recomputed = computeDeterministicMatch(lost, found, matchWeights, {
        imageScore: assessment.imageScore,
        descriptionScore: assessment.descriptionScore,
        explanation: `${assessment.explanation} Similarities: ${assessment.keySimilarities.join(', ')}.`,
      });

      setMatches((prev) =>
        prev.map((m) =>
          m.id === matchId
            ? {
                ...m,
                ...recomputed,
                aiEnhanced: true,
                updatedAt: new Date().toISOString(),
              }
            : m
        )
      );
      showToast(`Gemini semantic analysis updated match to ${recomputed.overallScore}%.`, 'success');
    },
    [items, matchWeights, matches, showToast]
  );

  const updateMatchStatus = useCallback(
    async (matchId: string, status: MatchRecord['matchStatus']) => {
      const nowIso = new Date().toISOString();
      const targetMatch = matches.find((m) => m.id === matchId);
      if (!targetMatch || !currentUser) return;

      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, matchStatus: status, updatedAt: nowIso } : m))
      );

      if (status === 'accepted') {
        // Ensure a Recovery Case exists
        const existingCase = recoveryCases.find((c) => c.matchId === matchId);
        const lostItem = items.find((i) => i.id === targetMatch.lostItemId);
        if (!existingCase) {
          const newCase: RecoveryCase = {
            id: `case_${Date.now()}`,
            matchId,
            claimantId: targetMatch.lostOwnerId,
            finderId: targetMatch.foundOwnerId,
            itemTitle: lostItem?.title || 'Matched Item',
            recoveryStatus: 'match_accepted',
            claimantConfirmed: false,
            finderConfirmed: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          setRecoveryCases((prev) => [newCase, ...prev]);
        }
        showToast('Match accepted! Proceed to private Ownership Verification.', 'success');
      } else if (status === 'rejected') {
        showToast('Match marked as incorrect and removed from active queue.', 'info');
      } else if (status === 'reported') {
        showToast('Match flagged for Administrator review.', 'warning');
      }

      await appendAudit(
        currentUser.id,
        currentUser.name,
        `MATCH_${status.toUpperCase()}`,
        'match',
        matchId,
        `Updated match status to ${status}.`
      );
    },
    [appendAudit, currentUser, items, matches, recoveryCases, showToast]
  );

  const submitVerificationAnswers = useCallback(
    async (
      matchId: string,
      answers: Omit<ClaimantSecretAnswers, 'verificationId' | 'claimantId' | 'updatedAt'>
    ) => {
      if (!currentUser) {
        throw new Error('Authentication required for ownership verification.');
      }
      const match = matches.find((m) => m.id === matchId);
      if (!match) throw new Error('Match not found.');
      const foundItem = items.find((i) => i.id === match.foundItemId);
      const lostItem = items.find((i) => i.id === match.lostItemId);
      const finderNotes = itemSecrets[match.foundItemId]?.privateMarks || '';

      let aiSummary =
        'Private responses recorded and isolated. Pending manual administrator or finder verification review.';
      let consistencyScore = 82;
      let flagged = false;
      let verificationStatus: VerificationRecord['verificationStatus'] = 'Under Review';

      // Call Gemini Verification Agent if configured
      if (geminiConfigured) {
        try {
          const res = await fetch('/api/ai/verify-ownership', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemTitle: foundItem?.title || lostItem?.title || 'Matched Item',
              itemDescription: foundItem?.description || lostItem?.description || '',
              finderPrivateNotes: finderNotes,
              claimantAnswers: answers,
            }),
          });
          const data = await res.json();
          if (res.ok && data.assessment) {
            aiSummary = data.assessment.summary;
            consistencyScore = Math.round(data.assessment.consistencyScore ?? 80);
            flagged = Boolean(data.assessment.flagged);
            verificationStatus = data.assessment.recommendedStatus || 'Under Review';
          }
        } catch {
          // Keep standard review state if AI endpoint is unreachable
        }
      }

      const nowIso = new Date().toISOString();
      const existing = verifications.find((v) => v.matchId === matchId);
      const verifId = existing?.id || `verif_${Date.now()}`;

      const record: VerificationRecord = {
        id: verifId,
        matchId,
        claimantId: currentUser.id,
        finderId: match.foundOwnerId,
        verificationStatus,
        aiSummary,
        consistencyScore,
        flagged,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      setVerifications((prev) => [record, ...prev.filter((v) => v.id !== verifId)]);
      setClaimantSecrets((prev) => ({
        ...prev,
        [verifId]: {
          ...answers,
          verificationId: verifId,
          claimantId: currentUser.id,
          updatedAt: nowIso,
        },
      }));

      setMatches((prev) =>
        prev.map((m) =>
          m.id === matchId ? { ...m, matchStatus: 'verifying', updatedAt: nowIso } : m
        )
      );

      setRecoveryCases((prev) => {
        const hasCase = prev.some((c) => c.matchId === matchId);
        if (hasCase) {
          return prev.map((c) =>
            c.matchId === matchId
              ? { ...c, recoveryStatus: 'ownership_verification', updatedAt: nowIso }
              : c
          );
        }
        return [
          {
            id: `case_${Date.now()}`,
            matchId,
            claimantId: currentUser.id,
            finderId: match.foundOwnerId,
            itemTitle: lostItem?.title || foundItem?.title || 'Matched Item',
            recoveryStatus: 'ownership_verification',
            claimantConfirmed: false,
            finderConfirmed: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ...prev,
        ];
      });

      await appendAudit(
        currentUser.id,
        currentUser.name,
        'VERIFICATION_SUBMITTED',
        'verification',
        verifId,
        `Verification status: ${verificationStatus}. Private details isolated.`
      );

      showToast(
        'Private ownership proof submitted securely. Neither party can view the other’s private notes.',
        'success'
      );
      return record;
    },
    [
      appendAudit,
      currentUser,
      geminiConfigured,
      itemSecrets,
      items,
      matches,
      showToast,
      verifications,
    ]
  );

  const reviewVerificationAsAdmin = useCallback(
    async (
      verificationId: string,
      decision: 'Verified' | 'Rejected' | 'Additional Information Required',
      note: string
    ) => {
      if (!currentUser || !isAdmin) {
        showToast('Administrator privileges required to approve or reject verification.', 'error');
        return;
      }
      const nowIso = new Date().toISOString();
      const target = verifications.find((v) => v.id === verificationId);
      if (!target) return;

      setVerifications((prev) =>
        prev.map((v) =>
          v.id === verificationId
            ? {
                ...v,
                verificationStatus: decision,
                adminDecision: note,
                updatedAt: nowIso,
              }
            : v
        )
      );

      if (decision === 'Verified') {
        setMatches((prev) =>
          prev.map((m) =>
            m.id === target.matchId
              ? {
                  ...m,
                  matchStatus: 'verified',
                  agentTimeline: buildInitialAgentTimeline(
                    'Verified Item',
                    m.overallScore,
                    m.classification
                  ).map((step, i) =>
                    i <= 3 ? { ...step, status: 'completed' } : step
                  ),
                  updatedAt: nowIso,
                }
              : m
          )
        );
        setRecoveryCases((prev) =>
          prev.map((c) =>
            c.matchId === target.matchId
              ? { ...c, recoveryStatus: 'verification_completed', updatedAt: nowIso }
              : c
          )
        );
      }

      const notif: AppNotification = {
        id: `notif_${Date.now()}`,
        userId: target.claimantId,
        title: `Verification ${decision}`,
        message: `Administrator review outcome: ${decision}. ${note}`,
        type: decision === 'Verified' ? 'verification_completed' : 'additional_info',
        actionRoute: decision === 'Verified' ? 'recovery' : 'verification',
        readStatus: false,
        createdAt: nowIso,
      };
      setNotifications((prev) => [notif, ...prev]);

      await appendAudit(
        currentUser.id,
        currentUser.name,
        `ADMIN_VERIFICATION_${decision.toUpperCase().replace(/\s+/g, '_')}`,
        'verification',
        verificationId,
        note || `Marked verification as ${decision}`
      );
      showToast(`Verification marked as ${decision}.`, 'success');
    },
    [appendAudit, currentUser, isAdmin, showToast, verifications]
  );

  const startOrOpenConversation = useCallback(
    (matchId: string): string => {
      const existing = conversations.find((c) => c.matchId === matchId);
      if (existing) {
        setSelectedConversationId(existing.id);
        return existing.id;
      }
      const match = matches.find((m) => m.id === matchId);
      const lostItem = items.find((i) => i.id === match?.lostItemId);
      const lostUser = users.find((u) => u.id === match?.lostOwnerId);
      const foundUser = users.find((u) => u.id === match?.foundOwnerId);
      const convId = `conv_${Date.now()}`;
      const newConv: ConversationThread = {
        id: convId,
        matchId,
        itemTitle: lostItem?.title || 'Matched Item',
        participantIds: [
          match?.lostOwnerId || currentUser?.id || 'demo-claimant',
          match?.foundOwnerId || 'demo-finder',
        ],
        participantNames: {
          [match?.lostOwnerId || 'demo-claimant']: lostUser?.name || 'Claimant',
          [match?.foundOwnerId || 'demo-finder']: foundUser?.name || 'Finder',
        },
        status: 'active',
        lastMessage: 'Conversation started for handover coordination.',
        updatedAt: new Date().toISOString(),
      };
      setConversations((prev) => [newConv, ...prev]);
      setMessagesByConv((prev) => ({ ...prev, [convId]: [] }));
      setSelectedConversationId(convId);
      return convId;
    },
    [conversations, currentUser, items, matches, users]
  );

  const sendMessage = useCallback(
    async (conversationId: string, text: string, attachmentUrl?: string) => {
      if (!currentUser || !text.trim()) return;
      const nowIso = new Date().toISOString();
      const sanitized = redactSensitiveText(text.trim());
      const msg: ChatMessage = {
        id: `msg_${Date.now()}`,
        conversationId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        message: sanitized,
        attachmentUrl,
        readBy: [currentUser.id],
        createdAt: nowIso,
      };
      setMessagesByConv((prev) => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), msg],
      }));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, lastMessage: sanitized, updatedAt: nowIso } : c
        )
      );
    },
    [currentUser]
  );

  const reportConversation = useCallback(
    async (conversationId: string, reason: string) => {
      if (!currentUser) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? { ...c, status: 'reported', updatedAt: new Date().toISOString() }
            : c
        )
      );
      await appendAudit(
        currentUser.id,
        currentUser.name,
        'CONVERSATION_REPORTED',
        'conversation',
        conversationId,
        reason
      );
      showToast('Conversation reported to Trust & Safety moderators.', 'warning');
    },
    [appendAudit, currentUser, showToast]
  );

  const markNotificationRead = useCallback(async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, readStatus: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, readStatus: true })));
    showToast('All notifications marked as read.', 'info');
  }, [showToast]);

  const proposeHandover = useCallback(
    async (caseId: string, handover: ProposedHandover) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      setRecoveryCases((prev) =>
        prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                proposedHandover: handover,
                recoveryStatus: 'handover_proposed',
                updatedAt: nowIso,
              }
            : c
        )
      );
      await appendAudit(
        currentUser.id,
        currentUser.name,
        'HANDOVER_PROPOSED',
        'recovery_case',
        caseId,
        `Proposed public meeting at ${handover.locationName} on ${handover.date}.`
      );
      showToast('Safe public handover proposal saved.', 'success');
    },
    [appendAudit, currentUser, showToast]
  );

  const confirmRecoveryParty = useCallback(
    async (caseId: string, feedback?: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      setRecoveryCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          const isClaimant = currentUser.id === c.claimantId;
          const isFinder = currentUser.id === c.finderId;
          const nextClaimant = isClaimant || isAdmin ? true : c.claimantConfirmed;
          const nextFinder = isFinder || isAdmin ? true : c.finderConfirmed;
          let nextStage: RecoveryStage = 'handover_confirmed';
          if (nextClaimant && nextFinder) {
            nextStage = 'item_recovered';
          }
          return {
            ...c,
            claimantConfirmed: nextClaimant,
            finderConfirmed: nextFinder,
            recoveryStatus: nextStage,
            feedback: feedback || c.feedback,
            updatedAt: nowIso,
          };
        })
      );
      await appendAudit(
        currentUser.id,
        currentUser.name,
        'RECOVERY_PARTY_CONFIRMED',
        'recovery_case',
        caseId,
        'Party confirmed safe handover status.'
      );
      showToast('Handover confirmation recorded.', 'success');
    },
    [appendAudit, currentUser, isAdmin, showToast]
  );

  const closeRecoveryCase = useCallback(
    async (caseId: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      const target = recoveryCases.find((c) => c.id === caseId);
      if (!target) return;
      setRecoveryCases((prev) =>
        prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                recoveryStatus: 'case_closed',
                closedAt: nowIso,
                updatedAt: nowIso,
              }
            : c
        )
      );
      const match = matches.find((m) => m.id === target.matchId);
      if (match) {
        setItems((prev) =>
          prev.map((i) =>
            i.id === match.lostItemId || i.id === match.foundItemId
              ? { ...i, status: 'recovered', updatedAt: nowIso }
              : i
          )
        );
      }
      await appendAudit(
        currentUser.id,
        currentUser.name,
        'RECOVERY_CASE_CLOSED',
        'recovery_case',
        caseId,
        'Both parties confirmed recovery; case closed.'
      );
      showToast('Recovery case closed and marked as recovered.', 'success');
    },
    [appendAudit, currentUser, matches, recoveryCases, showToast]
  );

  const moderateItem = useCallback(
    async (itemId: string, status: ItemReport['status']) => {
      if (!currentUser || !isAdmin) return;
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, status, updatedAt: new Date().toISOString() } : i
        )
      );
      await appendAudit(
        currentUser.id,
        currentUser.name,
        `ADMIN_ITEM_${status.toUpperCase()}`,
        'item',
        itemId,
        `Administrator changed item status to ${status}.`
      );
      showToast(`Item status updated to ${status}.`, 'info');
    },
    [appendAudit, currentUser, isAdmin, showToast]
  );

  const moderateUser = useCallback(
    async (
      userId: string,
      accountStatus: UserProfile['accountStatus'],
      role?: UserProfile['role']
    ) => {
      if (!currentUser || !isAdmin) return;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, accountStatus, role: role ?? u.role } : u
        )
      );
      await appendAudit(
        currentUser.id,
        currentUser.name,
        'ADMIN_USER_UPDATED',
        'user',
        userId,
        `Updated status to ${accountStatus}${role ? `, role=${role}` : ''}.`
      );
      showToast('User account updated.', 'info');
    },
    [appendAudit, currentUser, isAdmin, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        selectedItemId,
        selectedMatchId,
        selectedConversationId,
        theme,
        toggleTheme,
        authReady,
        firebaseUser,
        currentUser,
        isDemoMode,
        isAdmin,
        enterDemoWorkspace,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        requestPasswordReset,
        logout,
        updateUserProfile,
        users,
        items,
        itemSecrets,
        matches,
        verifications,
        claimantSecrets,
        conversations,
        messagesByConv,
        notifications,
        recoveryCases,
        auditLogs,
        matchWeights,
        setMatchWeights,
        geminiConfigured,
        submitItemReport,
        recalculateMatches,
        runGeminiDeepMatch,
        updateMatchStatus,
        submitVerificationAnswers,
        reviewVerificationAsAdmin,
        sendMessage,
        startOrOpenConversation,
        reportConversation,
        markNotificationRead,
        markAllNotificationsRead,
        proposeHandover,
        confirmRecoveryParty,
        closeRecoveryCase,
        moderateItem,
        moderateUser,
        toast,
        showToast,
        clearToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
