export type ItemType = 'lost' | 'found';

export type ItemCategory =
  | 'Electronics'
  | 'Mobile phones'
  | 'Laptops'
  | 'Wallets'
  | 'Bags'
  | 'Documents'
  | 'Jewelry'
  | 'Clothing'
  | 'Keys'
  | 'Books'
  | 'Accessories'
  | 'Vehicles'
  | 'Pets'
  | 'Other';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Mobile phones',
  'Laptops',
  'Wallets',
  'Bags',
  'Documents',
  'Jewelry',
  'Clothing',
  'Keys',
  'Books',
  'Accessories',
  'Vehicles',
  'Pets',
  'Other',
];

export type ItemStatus = 'open' | 'matched' | 'verifying' | 'recovered' | 'closed' | 'flagged';

export interface AiItemMetadata {
  category: string;
  item_type: string;
  primary_color: string;
  secondary_color: string;
  brand: string;
  shape?: string;
  material?: string;
  visible_characteristics?: string[];
  visual_features: string[];
  approximate_condition?: string;
  visible_text?: string;
  confidence: number;
}

export interface ItemReport {
  id: string;
  userId: string;
  userDisplayName: string;
  itemType: ItemType;
  title: string;
  description: string;
  category: ItemCategory;
  color: string;
  brand: string;
  distinctiveFeatures: string;
  images: string[];
  location: string;
  city: string;
  state: string;
  country: string;
  latitude?: number;
  longitude?: number;
  eventDate: string;
  eventTime: string;
  aiMetadata?: AiItemMetadata | null;
  status: ItemStatus;
  publicListing: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ItemSecretDetails {
  itemId: string;
  userId: string;
  serialNumber: string;
  documentNumber: string;
  walletContents: string;
  privateMarks: string;
  custodyStatus: string;
  exactStorageLocation: string;
  contactPreference: 'in_app' | 'email';
  updatedAt: string;
}

export interface MatchWeights {
  image: number;
  description: number;
  category: number;
  color: number;
  features: number;
  location: number;
  time: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  image: 0.30,
  description: 0.20,
  category: 0.10,
  color: 0.10,
  features: 0.15,
  location: 0.10,
  time: 0.05,
};

export type MatchClassification =
  | 'Very Strong Match'
  | 'Strong Match'
  | 'Possible Match'
  | 'Low Confidence';

export type MatchStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'verifying'
  | 'verified'
  | 'reported';

export interface AgentTimelineStep {
  agent: string;
  role: string;
  status: 'completed' | 'awaiting_human' | 'flagged' | 'pending';
  summary: string;
  timestamp: string;
}

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostOwnerId: string;
  foundOwnerId: string;
  imageScore: number;
  descriptionScore: number;
  categoryScore: number;
  colorScore: number;
  featureScore: number;
  locationScore: number;
  timeScore: number;
  overallScore: number;
  classification: MatchClassification;
  matchStatus: MatchStatus;
  explanation: string;
  aiEnhanced?: boolean;
  agentTimeline: AgentTimelineStep[];
  createdAt: string;
  updatedAt: string;
}

export type VerificationStatus =
  | 'Not Started'
  | 'Pending'
  | 'Additional Information Required'
  | 'Under Review'
  | 'Verified'
  | 'Rejected';

export interface VerificationRecord {
  id: string;
  matchId: string;
  claimantId: string;
  finderId: string;
  verificationStatus: VerificationStatus;
  aiSummary: string;
  consistencyScore: number;
  flagged: boolean;
  adminDecision?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimantSecretAnswers {
  verificationId: string;
  claimantId: string;
  hiddenMarkAnswer: string;
  distinctiveFeatureAnswer: string;
  proofOfPurchaseNote: string;
  privateDetailAnswer: string;
  updatedAt: string;
}

export interface ConversationThread {
  id: string;
  matchId: string;
  itemTitle: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  status: 'active' | 'reported' | 'blocked' | 'closed';
  lastMessage: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  message: string;
  attachmentUrl?: string;
  readBy: string[];
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | 'new_match'
    | 'strong_match'
    | 'verification_requested'
    | 'verification_completed'
    | 'additional_info'
    | 'new_message'
    | 'handover_proposed'
    | 'recovery_confirmed'
    | 'status_changed';
  relatedItemId?: string;
  actionRoute?: string;
  readStatus: boolean;
  createdAt: string;
}

export type RecoveryStage =
  | 'potential_match_found'
  | 'match_accepted'
  | 'ownership_verification'
  | 'verification_completed'
  | 'handover_proposed'
  | 'handover_confirmed'
  | 'item_recovered'
  | 'case_closed';

export interface ProposedHandover {
  locationName: string;
  addressHint: string;
  date: string;
  timeWindow: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface RecoveryCase {
  id: string;
  matchId: string;
  claimantId: string;
  finderId: string;
  itemTitle: string;
  recoveryStatus: RecoveryStage;
  proposedHandover?: ProposedHandover;
  claimantConfirmed: boolean;
  finderConfirmed: boolean;
  feedback?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  timestamp: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'member' | 'moderator' | 'admin';
  accountStatus: 'active' | 'suspended' | 'flagged';
  preferredContact: 'in_app' | 'email';
  emailNotifications: boolean;
  matchAlerts: boolean;
  verificationAlerts: boolean;
  createdAt: string;
}

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'browse-lost'
  | 'browse-found'
  | 'matches'
  | 'item-detail'
  | 'verification'
  | 'messages'
  | 'notifications'
  | 'recovery'
  | 'profile'
  | 'admin'
  | 'analytics'
  | 'settings'
  | 'help';
