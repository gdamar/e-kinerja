import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useCutiList } from '@/hooks/useCutiList';
import { CutiCard, ModalApprovalCuti, type CutiApprovalAction } from '@/components/features/cuti';
import { ROUTES, STATUS_APPROVAL } from '@/lib/constants';
import type { Cuti } from '@/types';

export default function CutiApprovalPage() {
  const navigate = useNavigate();

  const { data: pendingCuti, isLoading } = useCutiList(STATUS_APPROVAL.MENUNGGU);
  const [selectedCuti, setSelectedCuti] = useState<Cuti | null>(null);
  const [approvalAction, setApprovalAction] = useState<CutiApprovalAction | null>(null);

  const openApprovalModal = (cuti: Cuti, action: CutiApprovalAction) => {
    setSelectedCuti(cuti);
    setApprovalAction(action);
  };

  const closeApprovalModal = () => {
    setSelectedCuti(null);
    setApprovalAction(null);
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate(ROUTES.CUTI)}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Kembali
      </Button>

      <PageHeader
        title="Persetujuan Cuti"
        description={`${pendingCuti?.length || 0} cuti menunggu persetujuan`}
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
        </div>
      ) : !pendingCuti?.length ? (
        <Card>
          <CardContent className="p-8">
            <EmptyState
              icon={Calendar}
              title="Tidak ada cuti"
              description="Semua pengajuan cuti sudah diproses"
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {pendingCuti.map((cuti) => (
            <CutiCard
              key={cuti.id}
              cuti={cuti}
              showPetugas
              onApprove={() => openApprovalModal(cuti, 'Disetujui')}
              onReject={() => openApprovalModal(cuti, 'Tidak Disetujui')}
              onClick={() => navigate(ROUTES.CUTI_DETAIL.replace(':id', cuti.id))}
            />
          ))}
        </div>
      )}

      <ModalApprovalCuti
        cuti={selectedCuti}
        action={approvalAction}
        isOpen={Boolean(selectedCuti && approvalAction)}
        onClose={closeApprovalModal}
      />
    </div>
  );
}
