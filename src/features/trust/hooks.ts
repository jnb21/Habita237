import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  adminCounts,
  adminOpenReports,
  adminPendingClaims,
  adminPendingVerifications,
  getLatestVerification,
  resolveReport,
  reviewClaim,
  reviewVerification,
  type ReportStatus,
} from './api';

export const trustKeys = {
  myVerification: (userId: string | undefined) => ['verification', userId] as const,
  admin: ['admin'] as const,
  counts: ['admin', 'counts'] as const,
  verifications: ['admin', 'verifications'] as const,
  reports: ['admin', 'reports'] as const,
  claims: ['admin', 'claims'] as const,
};

export function useLatestVerification(userId: string | undefined) {
  return useQuery({
    queryKey: trustKeys.myVerification(userId),
    queryFn: () => getLatestVerification(userId!),
    enabled: !!userId,
  });
}

export const useAdminCounts = () => useQuery({ queryKey: trustKeys.counts, queryFn: adminCounts });
export const useAdminVerifications = () =>
  useQuery({ queryKey: trustKeys.verifications, queryFn: adminPendingVerifications });
export const useAdminReports = () => useQuery({ queryKey: trustKeys.reports, queryFn: adminOpenReports });
export const useAdminClaims = () => useQuery({ queryKey: trustKeys.claims, queryFn: adminPendingClaims });

function useAdminMutation<T>(fn: (vars: T) => Promise<void>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: trustKeys.admin });
      qc.invalidateQueries({ queryKey: ['listings'] });
    },
  });
}

export const useReviewVerification = () =>
  useAdminMutation((v: { id: string; approve: boolean; note?: string }) =>
    reviewVerification(v.id, v.approve, v.note),
  );
export const useReviewClaim = () =>
  useAdminMutation((v: { id: string; approve: boolean; note?: string }) =>
    reviewClaim(v.id, v.approve, v.note),
  );
export const useResolveReport = () =>
  useAdminMutation((v: { id: string; status: Exclude<ReportStatus, 'open'>; archive?: boolean }) =>
    resolveReport(v.id, v.status, v.archive),
  );
