'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { api } from '@/lib/api';

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    businessName: '',
    storeName: '',
    businessType: 'retail',
    currency: 'LAK',
    locale: 'lo',
  });

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.password || !form.businessName || !form.storeName) {
      toast.error('ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບ');
      return;
    }
    if (form.password.length < 8) {
      toast.error('ລະຫັດຜ່ານຕ້ອງຢ່າງໜ້ອຍ 8 ຕົວ');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', form);
      setSuccess(true);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'ບໍ່ສາມາດລົງທະບຽນໄດ້';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100 dark:from-gray-900 dark:to-gray-800">
        <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-xl dark:bg-gray-900 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold">ລົງທະບຽນສຳເລັດ!</h1>
          <p className="text-sm text-gray-500">
            ການລົງທະບຽນຂອງທ່ານກຳລັງລໍຖ້າການອະນຸມັດ.<br />
            ພວກເຮົາຈະແຈ້ງໃຫ້ທ່ານຊາບເມື່ອບັນຊີຖືກເປີດໃຊ້ງານ.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
          >
            ກັບໄປໜ້າ Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 py-8">
      <div className="w-full max-w-lg space-y-6 rounded-2xl bg-white p-8 shadow-xl dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-600">KINSAEP</h1>
          <p className="mt-2 text-sm text-gray-500">ລົງທະບຽນທຸລະກິດໃໝ່</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">ຂໍ້ມູນທຸລະກິດ</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ຊື່ທຸລະກິດ *</label>
                <input type="text" value={form.businessName} onChange={(e) => update('businessName', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  placeholder="KINSAEP Coffee" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ຊື່ຮ້ານ *</label>
                <input type="text" value={form.storeName} onChange={(e) => update('storeName', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  placeholder="ສາຂາ 1" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ປະເພດທຸລະກິດ</label>
                <select value={form.businessType} onChange={(e) => update('businessType', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                  <option value="retail">ຂາຍຍ່ອຍ</option>
                  <option value="restaurant">ຮ້ານອາຫານ</option>
                  <option value="cafe">ກາເຟ</option>
                  <option value="warehouse">ສາງ</option>
                  <option value="other">ອື່ນໆ</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ສະກຸນເງິນ</label>
                <select value={form.currency} onChange={(e) => update('currency', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                  <option value="LAK">LAK (₭)</option>
                  <option value="THB">THB (฿)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">ຂໍ້ມູນເຈົ້າຂອງ</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ຊື່ເຕັມ *</label>
              <input type="text" value={form.fullName} onChange={(e) => update('fullName', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                placeholder="ຊື່ ແລະ ນາມສະກຸນ" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ເບີໂທ *</label>
                <input type="text" value={form.phone} onChange={(e) => update('phone', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  placeholder="020XXXXXXXX" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  placeholder="email@example.com" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ລະຫັດຜ່ານ *</label>
              <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                placeholder="ຢ່າງໜ້ອຍ 8 ຕົວ" required />
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full rounded-lg bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50">
            {loading ? 'ກຳລັງລົງທະບຽນ...' : 'ລົງທະບຽນ'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500">
          ມີບັນຊີແລ້ວ?{' '}
          <Link href="/login" className="text-brand-600 font-medium hover:underline">
            ເຂົ້າສູ່ລະບົບ
          </Link>
        </p>
      </div>
    </div>
  );
}
