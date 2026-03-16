'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { useAuthStore } from '@/stores/auth.store';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(phone, password);
      const currentUser = useAuthStore.getState().user;
      toast.success('ເຂົ້າສູ່ລະບົບສຳເລັດ');
      const params = new URLSearchParams(window.location.search);
      let redirect = params.get('redirect') || (currentUser?.role === 'superadmin' ? '/admin' : '/dashboard');
      // Prevent open redirect — only allow relative paths starting with /
      if (!redirect.startsWith('/') || redirect.startsWith('//')) {
        redirect = currentUser?.role === 'superadmin' ? '/admin' : '/dashboard';
      }
      window.location.href = redirect;
    } catch {
      toast.error('ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-600">KINSAEP</h1>
          <p className="mt-2 text-sm text-gray-500">ລະບົບ POS ສຳລັບທຸລະກິດລາວ</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              ຊື່ຜູ້ໃຊ້ / ເບີໂທ
            </label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-3 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              placeholder="Username"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              ລະຫັດຜ່ານ
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-3 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              placeholder="••••••••"
              required
            />
            <div className="mt-2 text-right">
              <Link href="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
                ລືມລະຫັດຜ່ານ?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500/50 disabled:opacity-50"
          >
            {loading ? 'ກຳລັງເຂົ້າສູ່ລະບົບ...' : 'ເຂົ້າສູ່ລະບົບ'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500">
          ຍັງບໍ່ມີບັນຊີ?{' '}
          <Link href="/register" className="text-brand-600 font-medium hover:underline">
            ລົງທະບຽນ
          </Link>
        </p>

        <p className="text-center text-xs text-gray-400">
          KINSAEP POS &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
