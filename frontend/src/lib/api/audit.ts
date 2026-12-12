import { request } from './client';
import type { AuditLogResponse, Paginated, QueryAuditLogsParams } from './types';

export function getAuditLogs(
  params: QueryAuditLogsParams = {},
  signal?: AbortSignal,
): Promise<Paginated<AuditLogResponse>> {
  return request<Paginated<AuditLogResponse>>('/audit-logs', {
    query: {
      entityType: params.entityType,
      entityId: params.entityId,
      actorId: params.actorId,
      action: params.action,
      page: params.page,
      limit: params.limit,
    },
    signal,
  });
}
