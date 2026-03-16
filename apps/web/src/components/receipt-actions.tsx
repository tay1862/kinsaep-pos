'use client';

import { Download, Printer, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';

import { Receipt, type ReceiptData } from './receipt';

export type ReceiptShareResult = 'shared' | 'downloaded' | 'cancelled' | 'failed';

interface ReceiptActionsProps {
  orderId: string;
  compact?: boolean;
  className?: string;
}

function toReceiptData(raw: ReceiptData): ReceiptData {
  return {
    orderNumber: raw.orderNumber,
    createdAt: raw.createdAt,
    subtotal: raw.subtotal || raw.total,
    discountType: raw.discountType,
    discountValue: raw.discountValue || 0,
    discountAmount: raw.discountAmount || 0,
    taxAmount: raw.taxAmount || 0,
    tipAmount: raw.tipAmount || 0,
    total: raw.total,
    items: raw.items.map((item) => ({
      id: item.id,
      productName: item.productName || item.product?.name || '',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount || 0,
      taxAmount: item.taxAmount || 0,
      total: item.total || item.unitPrice * item.quantity,
      product: item.product,
    })),
    payments: raw.payments || [],
    employee: raw.employee,
    customer: raw.customer,
    store: raw.store,
  };
}

export function ReceiptActions({ orderId, compact = false, className = '' }: ReceiptActionsProps) {
  const [loading, setLoading] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [hasWebShare, setHasWebShare] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clearAfterPrint = () => setReceiptData(null);
    window.addEventListener('afterprint', clearAfterPrint);
    setHasWebShare(typeof navigator !== 'undefined' && !!navigator.share);
    return () => window.removeEventListener('afterprint', clearAfterPrint);
  }, []);

  const loadReceipt = async () => {
    const response = await api.get(`/orders/${orderId}/receipt`);
    const payload = unwrapData<ReceiptData>(response);
    const normalized = toReceiptData(payload);
    setReceiptData(normalized);
    return normalized;
  };

  const handlePrint = async () => {
    setLoading(true);
    try {
      await loadReceipt();
      setTimeout(() => window.print(), 300);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດໃບບິນໄດ້');
    } finally {
      setLoading(false);
    }
  };

  const generatePdfBlob = async (): Promise<{ blob: Blob; fileName: string }> => {
    const data = receiptData ?? (await loadReceipt());

    await new Promise((resolve) => setTimeout(resolve, 150));

    if (!receiptRef.current) {
      throw new Error('receipt-render-missing');
    }

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const canvas = await html2canvas(receiptRef.current, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
    });

    const pdfWidth = 80;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, Math.max(120, pdfHeight + 4)],
    });

    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 2, pdfWidth, pdfHeight);
    const blob = pdf.output('blob');
    return {
      blob,
      fileName: `receipt-${data.orderNumber}.pdf`,
    };
  };

  const downloadBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleSharePdf = async () => {
    setLoading(true);
    try {
      const { blob, fileName } = await generatePdfBlob();
      const file = new File([blob], fileName, { type: 'application/pdf' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      let result: ReceiptShareResult = 'downloaded';

      if (navigator.share) {
        try {
          if (nav.canShare?.({ files: [file] })) {
            await navigator.share({
              title: `Receipt ${fileName}`,
              files: [file],
            });
            result = 'shared';
          } else {
            downloadBlob(blob, fileName);
          }
        } catch (error) {
          const isAbort = (error as Error)?.name === 'AbortError';
          if (isAbort) {
            result = 'cancelled';
          } else {
            downloadBlob(blob, fileName);
          }
        }
      } else {
        downloadBlob(blob, fileName);
      }

      if (result === 'shared') toast.success('ແບ່ງປັນ PDF ສຳເລັດ');
      if (result === 'downloaded') toast.success('ດາວໂຫລດ PDF ແລ້ວ');
      if (result === 'cancelled') toast.message('ຍົກເລີກການແບ່ງປັນ');
    } catch {
      toast.error('ບໍ່ສາມາດສ້າງ PDF ໄດ້');
    } finally {
      setLoading(false);
    }
  };

  const buttonBase = compact
    ? 'inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium hover:bg-accent'
    : 'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium hover:bg-accent';

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <button
          onClick={() => void handlePrint()}
          disabled={loading}
          className={`${buttonBase} ${loading ? 'opacity-60' : ''}`}
        >
          <Printer className="h-4 w-4" />
          ພິມໃບບິນ
        </button>
        <button
          onClick={() => void handleSharePdf()}
          disabled={loading}
          className={`${buttonBase} ${loading ? 'opacity-60' : ''}`}
        >
          {hasWebShare ? <Share2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          ແຊ/ບັນທຶກ PDF
        </button>
      </div>

      {receiptData && (
        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0" aria-hidden="true">
          <div ref={receiptRef}>
            <Receipt data={receiptData} />
          </div>
        </div>
      )}
    </>
  );
}
