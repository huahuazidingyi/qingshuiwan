import type {
  BannerArticle,
  CommunityActivity,
  CommunityFeedback,
  CommunityPost,
  CommunityReward,
  CommunityService,
  CommunityState,
  CommunityTopic,
  CommunityTransaction,
  InteractionRules,
  RewardOrder,
  ServiceNeed,
  ServiceRecord,
} from "./community-data";

export interface AdminPrincipal {
  id: string;
  username: string;
  displayName: string;
  role: {
    code: string;
    name: string;
    permissions: string[];
  };
  sessionId: string;
}

export type Operator = {
  name: string;
  roleName: string;
};

export interface AdminResident {
  id: string;
  name: string;
  nickname: string;
  phone: string;
  status: "ACTIVE" | "DISABLED" | string;
  role: string;
  points: number;
  totalEarned: number;
  totalSpent?: number;
  joinedAt: string;
  enrollmentCount?: number;
  orderCount?: number;
  postCount?: number;
}

export interface ActivitySignupRecord {
  id: string;
  activityId: string;
  residentId: string;
  residentName: string;
  residentPhone: string;
  note: string;
  date: string;
}

export interface AdminNotice {
  id: string;
  title: string;
  content: string;
  status: string;
  type: string;
  date: string;
  publishedAt: string | null;
  createdAt: string;
}

export interface SystemSettings {
  communityName: string;
  hotline: string;
  reviewPost: string;
  pointsEnabled: string;
  dataDays: string;
  announcement: string;
}

export interface AdminSettings {
  system: SystemSettings;
  interactionRules: InteractionRules;
}

export interface AdminSnapshot {
  apiBacked: boolean;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  interactionRules: InteractionRules;
  interactionProgress: CommunityState["interactionProgress"];
  serviceRecords: ServiceRecord[];
  catalogServices: CommunityService[];
  catalogRewards: CommunityReward[];
  catalogTopics: CommunityTopic[];
  catalogActivities: CommunityActivity[];
  customServices: CommunityService[];
  customRewards: CommunityReward[];
  customTopics: CommunityTopic[];
  customActivities: CommunityActivity[];
  orders: RewardOrder[];
  votes: [];
  feedbacks: CommunityFeedback[];
  transactions: CommunityTransaction[];
  posts: CommunityPost[];
  needs: ServiceNeed[];
  activitySignups: string[];
  activitySignupRecords: ActivitySignupRecord[];
  activitySignupNotes: Record<string, string>;
  activityArticles: Record<string, string>;
  cashRequests: [];
  programs: import("./community-data").ProgramSubmission[];
  bannerArticles: BannerArticle[];
  notices: AdminNotice[];
  residents: AdminResident[];
  settings: SystemSettings;
  serverDate: string;
}

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  displayName: string;
  phone: string;
  status: "ACTIVE" | "DISABLED" | string;
  role: string;
  roleCode: string;
  roleId: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminRole {
  id: string;
  code: string;
  name: string;
  permissions: string[];
  userCount: number;
}

export interface AuditLogItem {
  id: string;
  actorType: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: unknown;
  requestId: string;
  createdAt: string;
  date: string;
}

export interface AuditLogPage {
  items: AuditLogItem[];
  page: number;
  pageSize: number;
  total: number;
}