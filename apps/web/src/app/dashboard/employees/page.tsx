'use client';

import { Plus, Pencil, Trash2, Users, X, Shield } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';

interface Employee {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  _count?: { orders: number; shifts: number };
}

const ROLES = [
  { value: 'owner', label: 'ເຈົ້າຂອງ' },
  { value: 'manager', label: 'ຜູ້ຈັດການ' },
  { value: 'cashier', label: 'ພະນັກງານຂາຍ' },
];

const roleColor: Record<string, string> = {
  owner: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  manager: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  cashier: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    role: 'cashier',
    pin: '',
    password: '',
  });

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(unwrapData<Employee[]>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນພະນັກງານໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditing(null);
    setForm({ fullName: '', phone: '', email: '', role: 'cashier', pin: '', password: '' });
    setShowModal(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      fullName: emp.fullName,
      phone: emp.phone || '',
      email: emp.email || '',
      role: emp.role,
      pin: '',
      password: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.fullName.trim()) {
      toast.error('ກະລຸນາໃສ່ຊື່ພະນັກງານ');
      return;
    }
    setSaving(true);
    try {
      const data: Record<string, unknown> = {
        fullName: form.fullName,
        phone: form.phone || undefined,
        email: form.email || undefined,
        role: form.role,
      };
      if (form.pin) data.pin = form.pin;
      if (!editing && form.password) data.password = form.password;

      if (editing) {
        await api.patch(`/employees/${editing.id}`, data);
        toast.success('ແກ້ໄຂສຳເລັດ');
      } else {
        await api.post('/employees', data);
        toast.success('ເພີ່ມພະນັກງານສຳເລັດ');
      }
      setShowModal(false);
      fetchEmployees();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (emp: Employee) => {
    try {
      await api.patch(`/employees/${emp.id}`, { isActive: !emp.isActive });
      fetchEmployees();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບ?')) return;
    try {
      await api.delete(`/employees/${id}`);
      toast.success('ລຶບສຳເລັດ');
      fetchEmployees();
    } catch {
      toast.error('ບໍ່ສາມາດລຶບໄດ້');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ພະນັກງານ</h1>
          <p className="text-sm text-muted-foreground">{employees.length} ຄົນ</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" /> ເພີ່ມພະນັກງານ
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : employees.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Users className="mx-auto h-10 w-10 mb-2 opacity-40" />
          <p>ຍັງບໍ່ມີພະນັກງານ</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ຊື່</th>
                <th className="px-4 py-3 text-left font-medium">ເບີໂທ</th>
                <th className="px-4 py-3 text-center font-medium">ບົດບາດ</th>
                <th className="px-4 py-3 text-center font-medium">ອໍເດີ</th>
                <th className="px-4 py-3 text-center font-medium">ກະ</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-medium">{emp.fullName}</p>
                    {emp.email && <p className="text-xs text-muted-foreground">{emp.email}</p>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{emp.phone || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${roleColor[emp.role] || roleColor.cashier}`}>
                      <Shield className="h-3 w-3" />
                      {ROLES.find((r) => r.value === emp.role)?.label || emp.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{emp._count?.orders ?? 0}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{emp._count?.shifts ?? 0}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(emp)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        emp.isActive
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {emp.isActive ? 'ໃຊ້ງານ' : 'ປິດ'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(emp)} className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1">
                      <Pencil className="h-3.5 w-3.5" /> ແກ້ໄຂ
                    </button>
                    <button onClick={() => handleDelete(emp.id)} className="text-red-600 hover:underline text-xs inline-flex items-center gap-1">
                      <Trash2 className="h-3.5 w-3.5" /> ລຶບ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editing ? 'ແກ້ໄຂພະນັກງານ' : 'ເພີ່ມພະນັກງານ'}</h2>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">ຊື່ເຕັມ *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">ເບີໂທ</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">ອີເມວ</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">ບົດບາດ</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">PIN (4 ຕົວເລກ)</label>
                <input
                  type="password"
                  maxLength={4}
                  value={form.pin}
                  onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                  placeholder={editing ? 'ປ່ອຍວ່າງຖ້າບໍ່ປ່ຽນ' : '1234'}
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              {!editing && (
                <div>
                  <label className="text-sm font-medium">ລະຫັດຜ່ານ Login (optional)</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder=">= 8 ຕົວ (ຖ້າຕ້ອງການໃຫ້ login)"
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
                ຍົກເລີກ
              </button>
              <button
                onClick={handleSubmit}
                disabled={saving}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
