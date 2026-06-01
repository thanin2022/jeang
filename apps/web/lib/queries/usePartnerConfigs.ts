'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchPartnerConfigs,
  fetchPartnerConfig,
  updatePartnerConfig,
  createOverride,
  deleteOverride,
} from '@/lib/api/endpoints';
import type { PartnerPaymentConfig, CreateOverrideDto } from '@cashflow/shared-types';

export function usePartnerConfigs(type?: 'C' | 'V') {
  return useQuery({
    queryKey: ['configure', 'partner-configs', type],
    queryFn: () => fetchPartnerConfigs(type),
  });
}

export function usePartnerConfig(partnerNo: string | null) {
  return useQuery({
    queryKey: ['configure', 'partner-config', partnerNo],
    queryFn: () => fetchPartnerConfig(partnerNo!),
    enabled: !!partnerNo,
  });
}

export function useUpdatePartnerConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ partnerNo, dto }: { partnerNo: string; dto: Partial<PartnerPaymentConfig> }) =>
      updatePartnerConfig(partnerNo, dto),
    onSuccess: (_data, { partnerNo }) => {
      void qc.invalidateQueries({ queryKey: ['configure', 'partner-configs'] });
      void qc.invalidateQueries({ queryKey: ['configure', 'partner-config', partnerNo] });
    },
  });
}

export function useCreateOverride() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateOverrideDto) => createOverride(dto),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cashflow', 'documents'] });
      void qc.invalidateQueries({ queryKey: ['configure', 'overrides'] });
    },
  });
}

export function useDeleteOverride() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (overrideId: number) => deleteOverride(overrideId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cashflow', 'documents'] });
      void qc.invalidateQueries({ queryKey: ['configure', 'overrides'] });
    },
  });
}
