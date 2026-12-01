import type { AdminModuleConfig } from '../../components/admin/AdminDataView';

export const auditLogsConfig: AdminModuleConfig = {
  id: 'audit-logs',
  title: 'Audit Logs',
  description: 'View chronological system changes and security events from MongoDB.',
  endpoint: '/system/health',
  dataSelector: 'auditLogs',
  canAdd: false,
  canEdit: false,
  canDelete: false,
  columns: [
    { key: 'createdAt', label: 'Date & Time', type: 'date' },
    { key: 'action', label: 'Action Taken' },
    { key: 'entity', label: 'Module' },
    { key: 'ipAddress', label: 'IP Address' },
  ],
};

export const bannersConfig: AdminModuleConfig = {
  id: 'banners',
  title: 'Festival & Announcements Feed',
  description: 'Active announcements and banners synced with MongoDB.',
  endpoint: '/system/notifications',
  canAdd: true,
  canEdit: false,
  canDelete: false,
  columns: [
    { key: 'title', label: 'Banner / Alert Title' },
    { key: 'message', label: 'Content' },
    { key: 'type', label: 'Type' },
    { key: 'createdAt', label: 'Created', type: 'date' },
  ],
};

export const announcementsConfig: AdminModuleConfig = {
  id: 'announcements',
  title: 'Announcements',
  description: 'Manage scrolling ticker text and push notifications in MongoDB.',
  endpoint: '/system/notifications',
  canAdd: true,
  canEdit: false,
  canDelete: false,
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'message', label: 'Message Content' },
    { key: 'targetRole', label: 'Audience' },
    { key: 'createdAt', label: 'Published', type: 'date' },
  ],
};

export const subscriptionsConfig: AdminModuleConfig = {
  id: 'subscriptions',
  title: 'Platform Subscriptions',
  description: 'Active temple subscriptions in MongoDB.',
  endpoint: '/subscriptions',
  canAdd: false,
  canEdit: false,
  canDelete: false,
  columns: [
    { key: 'templeName', label: 'Temple' },
    { key: 'planName', label: 'Plan' },
    { key: 'amount', label: 'Amount (₹)' },
    { key: 'status', label: 'Status' },
  ],
};
