"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page-main">
      <div className="error-panel" role="alert">
        <strong>Не удалось загрузить страницу.</strong>
        <p>Проверьте подключение к Supabase. Если ошибка повторится, обратитесь к администратору.</p>
        <button className="button button-dark" onClick={reset} type="button">
          Попробовать ещё раз
        </button>
      </div>
    </main>
  );
}
