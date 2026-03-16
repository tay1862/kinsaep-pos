'use client';

import Link from 'next/link';

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold">Offline</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          ອຸປະກອນຂອງທ່ານບໍ່ມີອິນເຕີເນັດ. ກະລຸນາເຊື່ອມຕໍ່ແລ້ວລອງອີກຄັ້ງ.
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
          >
            Reload
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            ກັບໄປ Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
