import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6 dark:bg-gray-900">
      <div className="w-full max-w-md rounded-xl border bg-white p-8 text-center shadow-sm dark:bg-gray-800">
        <p className="text-sm font-semibold text-orange-600">404</p>
        <h1 className="mt-2 text-2xl font-bold">ບໍ່ພົບໜ້ານີ້</h1>
        <p className="mt-2 text-sm text-muted-foreground">URL ທີ່ທ່ານເຂົ້າອາດຈະຖືກລຶບ ຫຼື ພິມຜິດ</p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          ກັບໄປໜ້າຫຼັກ
        </Link>
      </div>
    </div>
  );
}
