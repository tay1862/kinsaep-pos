'use client';

import { forwardRef } from 'react';

export interface ReceiptItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  product?: { name: string; nameLo?: string };
}

export interface ReceiptPayment {
  method: string;
  amount: number;
  receivedAmount?: number;
  changeAmount?: number;
}

export interface ReceiptData {
  orderNumber: string;
  createdAt: string;
  subtotal: number;
  discountType?: string;
  discountValue: number;
  discountAmount: number;
  taxAmount: number;
  tipAmount: number;
  total: number;
  items: ReceiptItem[];
  payments: ReceiptPayment[];
  employee?: { fullName: string };
  customer?: { name: string; phone?: string };
  store?: { name: string; address?: string; phone?: string };
}

interface ReceiptProps {
  data: ReceiptData;
}

const paymentMethodLabel: Record<string, string> = {
  cash: 'ເງິນສົດ',
  qr: 'QR Code',
  card: 'ບັດ',
  bank_transfer: 'ໂອນເງິນ',
};

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(({ data }, ref) => {
  const formatLAK = (amount: number) =>
    `₭${Math.round(amount).toLocaleString()}`;

  return (
    <div ref={ref} className="receipt-print w-[80mm] mx-auto bg-white p-4 font-mono text-xs">
      {/* Store Header */}
      <div className="text-center mb-3">
        <h1 className="text-sm font-bold">{data.store?.name || 'KINSAEP POS'}</h1>
        {data.store?.address && (
          <p className="text-[10px] text-gray-600">{data.store.address}</p>
        )}
        {data.store?.phone && (
          <p className="text-[10px] text-gray-600">ໂທ: {data.store.phone}</p>
        )}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Order Info */}
      <div className="mb-2">
        <div className="flex justify-between">
          <span>ເລກທີ:</span>
          <span className="font-bold">#{data.orderNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>ວັນທີ:</span>
          <span>{new Date(data.createdAt).toLocaleString('lo-LA')}</span>
        </div>
        {data.employee && (
          <div className="flex justify-between">
            <span>ພະນັກງານ:</span>
            <span>{data.employee.fullName}</span>
          </div>
        )}
        {data.customer && (
          <div className="flex justify-between">
            <span>ລູກຄ້າ:</span>
            <span>{data.customer.name}</span>
          </div>
        )}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Items */}
      <div className="mb-2">
        {data.items.map((item) => (
          <div key={item.id} className="mb-1">
            <div className="flex justify-between">
              <span className="flex-1 truncate">
                {item.product?.nameLo || item.product?.name || item.productName}
              </span>
            </div>
            <div className="flex justify-between text-gray-600 pl-2">
              <span>
                {item.quantity} x {formatLAK(item.unitPrice)}
              </span>
              <span>{formatLAK(item.total)}</span>
            </div>
            {item.discountAmount > 0 && (
              <div className="flex justify-between text-red-500 pl-2">
                <span>ສ່ວນຫຼຸດ</span>
                <span>-{formatLAK(item.discountAmount)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Totals */}
      <div className="space-y-0.5">
        <div className="flex justify-between">
          <span>ລວມ</span>
          <span>{formatLAK(data.subtotal)}</span>
        </div>
        {data.discountAmount > 0 && (
          <div className="flex justify-between text-red-500">
            <span>
              ສ່ວນຫຼຸດ
              {data.discountType === 'percentage' ? ` (${data.discountValue}%)` : ''}
            </span>
            <span>-{formatLAK(data.discountAmount)}</span>
          </div>
        )}
        {data.taxAmount > 0 && (
          <div className="flex justify-between">
            <span>ພາສີ</span>
            <span>{formatLAK(data.taxAmount)}</span>
          </div>
        )}
        {data.tipAmount > 0 && (
          <div className="flex justify-between">
            <span>ທິບ</span>
            <span>{formatLAK(data.tipAmount)}</span>
          </div>
        )}
        <div className="border-t border-gray-400 my-1" />
        <div className="flex justify-between font-bold text-sm">
          <span>ຍອດລວມ</span>
          <span>{formatLAK(data.total)}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Payments */}
      <div className="mb-2">
        {data.payments.map((p, i) => (
          <div key={i}>
            <div className="flex justify-between">
              <span>{paymentMethodLabel[p.method] || p.method}</span>
              <span>{formatLAK(p.amount)}</span>
            </div>
            {p.receivedAmount && p.receivedAmount > p.amount && (
              <>
                <div className="flex justify-between text-gray-600 pl-2">
                  <span>ຮັບມາ</span>
                  <span>{formatLAK(p.receivedAmount)}</span>
                </div>
                <div className="flex justify-between font-bold pl-2">
                  <span>ເງິນທອນ</span>
                  <span>{formatLAK(p.changeAmount || 0)}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Footer */}
      <div className="text-center text-[10px] text-gray-500">
        <p>ຂອບໃຈທີ່ໃຊ້ບໍລິການ</p>
        <p className="mt-1">Powered by KINSAEP POS</p>
      </div>
    </div>
  );
});

Receipt.displayName = 'Receipt';
