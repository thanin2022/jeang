'use client';

import { MockDataProvider } from '@/contexts/mock-data-context';
import { ContractMaster } from '@/components/configure/contract-master';

export default function ContractsPage() {
  return (
    <MockDataProvider>
      <ContractMaster />
    </MockDataProvider>
  );
}
