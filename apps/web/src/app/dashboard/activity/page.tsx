'use client';

import { Activity, Filter } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapEnvelope } from '@/lib/api';

interface ActivityLogItem {
  id: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function TenantActivityPage() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/activity-logs', {
        params: {
          page,
          limit: 50,
          action: action || undefined,
          entityType: entityType || undefined,
        },
      });
      const envelope = unwrapEnvelope<ActivityLogItem[]>(res);
      setLogs(envelope.data || []);
      setMeta((envelope.meta || null) as PaginationMeta | null);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດ activity logs ໄດ້');
      setLogs([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs();
  }, [page, action, entityType]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Activity Log</h1>
          <p className="text-sm text-muted-foreground">ປະຫວັດການໃຊ້ງານໃນ tenant ນີ້</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Action</label>
          <input
            value={action}
            onChange={(e) => {
              setPage(1);
              setAction(e.target.value);
            }}
            placeholder="order.create"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Entity Type</label>
          <input
            value={entityType}
            onChange={(e) => {
              setPage(1);
              setEntityType(e.target.value);
            }}
            placeholder="Order"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={() => {
              setPage(1);
              setAction('');
              setEntityType('');
            }}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"
          >
            <Filter className="h-4 w-4" />
            Clear filters
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Activity className="mx-auto mb-2 h-8 w-8 opacity-40" />
          ບໍ່ພົບຂໍ້ມູນ activity
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Action</th>
                <th className="px-4 py-3 text-left font-medium">Entity</th>
                <th className="px-4 py-3 text-left font-medium">Details</th>
                <th className="px-4 py-3 text-left font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{log.action}</td>
                  <td className="px-4 py-3">
                    <p>{log.entityType || '—'}</p>
                    <p className="text-xs text-muted-foreground">{log.entityId || '—'}</p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                    <div className="line-clamp-2">{log.details ? JSON.stringify(log.details) : '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString('lo-LA')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <p className="text-muted-foreground">{meta.total} ລາຍການ</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <span>Page {page} / {meta.totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page >= meta.totalPages}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
