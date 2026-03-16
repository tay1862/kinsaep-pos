'use client';

import { User, Globe, Percent, LogOut, AlertTriangle, Save, Store } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

interface StoreSettingsResponse {
  name: string;
  address?: string;
  phone?: string;
  businessType?: string;
  currency?: string;
  locale?: string;
  timezone?: string;
  settings?: {
    receipt?: {
      headerText?: string;
      footerText?: string;
      showLogo?: boolean;
      showAddress?: boolean;
      showPhone?: boolean;
      paperSize?: string;
    };
    tax?: {
      taxInclusive?: boolean;
      defaultTaxRate?: number;
    };
  };
}

export default function SettingsPage() {
  const { user, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    phone: '',
    currency: 'LAK',
    locale: 'lo',
    timezone: 'Asia/Vientiane',
    receiptHeaderText: '',
    receiptFooterText: '',
    taxInclusive: false,
    defaultTaxRate: '10',
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/stores/settings');
      const data = unwrapData<StoreSettingsResponse>(res);
      setForm({
        name: data.name || '',
        address: data.address || '',
        phone: data.phone || '',
        currency: data.currency || 'LAK',
        locale: data.locale || 'lo',
        timezone: data.timezone || 'Asia/Vientiane',
        receiptHeaderText: data.settings?.receipt?.headerText || '',
        receiptFooterText: data.settings?.receipt?.footerText || '',
        taxInclusive: !!data.settings?.tax?.taxInclusive,
        defaultTaxRate: String(data.settings?.tax?.defaultTaxRate ?? 10),
      });
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດ settings ໄດ້');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch('/stores/settings', {
        name: form.name,
        address: form.address || undefined,
        phone: form.phone || undefined,
        currency: form.currency,
        locale: form.locale,
        timezone: form.timezone,
        receipt: {
          headerText: form.receiptHeaderText || undefined,
          footerText: form.receiptFooterText || undefined,
        },
        tax: {
          taxInclusive: form.taxInclusive,
          defaultTaxRate: Number(form.defaultTaxRate) || 0,
        },
      });
      toast.success('ບັນທຶກ settings ສຳເລັດ');
      fetchSettings();
    } catch {
      toast.error('ບໍ່ສາມາດບັນທຶກ settings ໄດ້');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ຕັ້ງຄ່າ</h1>
          <p className="text-sm text-muted-foreground">ຈັດການບັນຊີ ແລະ ການຕັ້ງຄ່າລະບົບ</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການຕັ້ງຄ່າ'}
        </button>
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><User className="h-5 w-5 text-muted-foreground" /> ຂໍ້ມູນບັນຊີ</h2>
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

      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Store className="h-5 w-5 text-muted-foreground" /> ຂໍ້ມູນຮ້ານ</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">ຊື່ຮ້ານ</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">ເບີໂທຮ້ານ</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium">ທີ່ຢູ່</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Globe className="h-5 w-5 text-muted-foreground" /> ການຕັ້ງຄ່າແອັບ</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium">ພາສາ</label>
            <select value={form.locale} onChange={(e) => setForm({ ...form, locale: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm">
              <option value="lo">ລາວ</option>
              <option value="th">ไทย</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">ສະກຸນເງິນ</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm">
              <option value="LAK">₭ LAK</option>
              <option value="THB">฿ THB</option>
              <option value="USD">$ USD</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Timezone</label>
            <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Percent className="h-5 w-5 text-muted-foreground" /> Receipt ແລະ Tax</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Receipt Header</label>
            <input value={form.receiptHeaderText} onChange={(e) => setForm({ ...form, receiptHeaderText: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Receipt Footer</label>
            <input value={form.receiptFooterText} onChange={(e) => setForm({ ...form, receiptFooterText: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Default Tax Rate (%)</label>
            <input type="number" value={form.defaultTaxRate} onChange={(e) => setForm({ ...form, defaultTaxRate: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <label className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.taxInclusive}
              onChange={(e) => setForm({ ...form, taxInclusive: e.target.checked })}
              className="h-4 w-4 rounded border"
            />
            ລາຄາລວມພາສີ (Tax Inclusive)
          </label>
        </div>
        <div className="mt-4">
          <Link href="/dashboard/settings/tax" className="text-sm font-medium text-orange-600 hover:underline">
            ໄປຈັດການ tax rates ແບບລາຍການ
          </Link>
        </div>
      </div>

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
