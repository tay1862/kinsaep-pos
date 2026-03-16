'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6 dark:bg-gray-900">
          <div className="w-full max-w-md rounded-xl border bg-white p-8 text-center shadow-sm dark:bg-gray-800">
            <p className="text-sm font-semibold text-red-600">500</p>
            <h1 className="mt-2 text-2xl font-bold">ເກີດຂໍ້ຜິດພາດ</h1>
            <p className="mt-2 text-sm text-muted-foreground">ລະບົບພົບ error ບາງຢ່າງ. ກະລຸນາລອງອີກຄັ້ງ.</p>
            <button
              onClick={() => reset()}
              className="mt-5 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              ລອງໃໝ່
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
