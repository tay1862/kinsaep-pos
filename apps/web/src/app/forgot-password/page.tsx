'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';

interface ForgotPasswordResponse {
  message: string;
  resetToken?: string;
  expiresAt?: string;
}

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;

    setLoading(true);
    setDevToken(null);
    setExpiresAt(null);
    try {
      const payload = identifier.includes('@')
        ? { email: identifier.trim() }
        : { phone: identifier.trim() };
      const res = await api.post('/auth/forgot-password', payload);
      const result = unwrapData<ForgotPasswordResponse>(res);
      toast.success('ສົ່ງຄຳຂໍສຳເລັດ');
      if (result.resetToken) {
        setDevToken(result.resetToken);
        setExpiresAt(result.expiresAt || null);
      }
    } catch {
      toast.error('ບໍ່ສາມາດດຳເນີນການໄດ້');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100 p-4 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-gray-900">
        <h1 className="text-2xl font-bold">ລືມລະຫັດຜ່ານ</h1>
        <p className="mt-2 text-sm text-muted-foreground">ປ້ອນເບີໂທ ຫຼື Email ເພື່ອຮັບ reset token</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="020xxxxxxxx ຫຼື user@email.com"
            className="w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-600 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? 'ກຳລັງດຳເນີນການ...' : 'ຂໍ reset password'}
          </button>
        </form>

        {devToken && (
          <div className="mt-5 rounded-lg border border-orange-300 bg-orange-50 p-3 text-xs dark:border-orange-800 dark:bg-orange-950">
            <p className="font-semibold text-orange-700 dark:text-orange-300">DEV reset token</p>
            <p className="mt-1 break-all text-orange-700/90 dark:text-orange-300/90">{devToken}</p>
            {expiresAt && (
              <p className="mt-1 text-orange-700/80 dark:text-orange-300/80">หมดอายุ: {new Date(expiresAt).toLocaleString('lo-LA')}</p>
            )}
            <Link
              href={`/reset-password?token=${encodeURIComponent(devToken)}`}
              className="mt-2 inline-block font-medium text-orange-700 underline dark:text-orange-300"
            >
              ໄປຫນ້າ reset password
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-brand-600 hover:underline">ກັບໄປ Login</Link>
        </p>
      </div>
    </div>
  );
}
