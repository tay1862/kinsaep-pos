'use client';

import Link from 'next/link';
import { User, Globe, Percent, ChevronRight, LogOut, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';

export default function SettingsPage() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ຕັ້ງຄ່າ</h1>
        <p className="text-sm text-muted-foreground">ຈັດການບັນຊີ ແລະ ການຕັ້ງຄ່າລະບົບ</p>
      </div>

      {/* Profile */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><User className="h-5 w-5 text-muted-foreground" /> ຂໍ້ມູນບັນຊີ</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground">ຊື່ເຕັມ</label>
              <p className="mt-1 font-medium">{user?.fullName || '—'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground">ເບີໂທ</label>
              <p className="mt-1 font-medium">{user?.phone || '—'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground">ບົດບາດ</label>
              <p className="mt-1">
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700 capitalize dark:bg-orange-900 dark:text-orange-300">
                  {user?.role || '—'}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Store Settings Links */}
      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Percent className="h-5 w-5 text-muted-foreground" /> ການຕັ້ງຄ່າຮ້ານ</h2>
        <div className="space-y-1">
          <Link
            href="/dashboard/settings/tax"
            className="flex items-center justify-between rounded-lg px-3 py-3 hover:bg-accent transition-colors"
          >
            <div>
              <p className="font-medium">ພາສີ</p>
              <p className="text-sm text-muted-foreground">ຈັດການອັດຕາພາສີ (VAT, ພາສີບໍລິການ)</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* App Settings */}
      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Globe className="h-5 w-5 text-muted-foreground" /> ການຕັ້ງຄ່າແອັບ</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">ພາສາ</p>
              <p className="text-sm text-muted-foreground">ເລືອກພາສາສຳລັບລະບົບ</p>
            </div>
            <select className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              <option value="lo">ລາວ</option>
              <option value="th">ไทย</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">ສະກຸນເງິນ</p>
              <p className="text-sm text-muted-foreground">ສະກຸນເງິນຫຼັກຂອງລະບົບ</p>
            </div>
            <select className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              <option value="LAK">₭ LAK</option>
              <option value="THB">฿ THB</option>
              <option value="USD">$ USD</option>
            </select>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="mt-6 rounded-xl border border-red-200 bg-card p-6 shadow-sm dark:border-red-900">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-red-600"><AlertTriangle className="h-5 w-5" /> ໂຊນອັນຕະລາຍ</h2>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          <LogOut className="h-4 w-4" />
          ອອກຈາກລະບົບ
        </button>
      </div>
    </div>
  );
}
