import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getReports } from "@/lib/data";

function money(amount: number) {
  return new Intl.NumberFormat("ru-BY", {
    style: "currency",
    currency: "BYN",
    maximumFractionDigits: 2,
  }).format(amount);
}

async function loadReports() {
  try {
    return await getReports();
  } catch (error) {
    console.error("Unable to load reports:", error);
    return null;
  }
}

async function ReportContent() {
  await connection();
  const reports = await loadReports();
  if (!reports) {
    return (
      <main className="page-main">
        <div className="error-panel" role="status">
          <strong>Не удалось загрузить отчёт.</strong>
          <p>Убедитесь, что настроены переменные Supabase и выполнена миграция расходов.</p>
        </div>
      </main>
    );
  }

  const totals = reports.reduce(
    (sum, report) => ({
      collected: sum.collected + report.collected,
      feed: sum.feed + report.spentOnFeed,
      treatment: sum.treatment + report.spentOnTreatment,
    }),
    { collected: 0, feed: 0, treatment: 0 },
  );

  return (
      <main className="page-main report-page">
        <section className="report-hero">
          <p className="eyebrow">Открыто и понятно</p>
          <h1>Помощь, которой можно доверять.</h1>
          <p>Показываем, сколько пожертвовали и на что направили средства. Расходы добавляются волонтёрами по мере оплаты.</p>
        </section>
        <section aria-label="Итоги по всем питомцам" className="report-summary">
          <div><span>Собрано всего</span><strong>{money(totals.collected)}</strong></div>
          <div><span>Потрачено на корм</span><strong>{money(totals.feed)}</strong></div>
          <div><span>Потрачено на лечение</span><strong>{money(totals.treatment)}</strong></div>
        </section>
        <section className="report-list">
          <div className="section-heading">
            <div><p className="eyebrow">По каждому хвостику</p><h2>История помощи</h2></div>
          </div>
          {reports.length ? (
            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr><th>Питомец</th><th>Собрано</th><th>Корм</th><th>Лечение</th><th>Остаток*</th></tr>
                </thead>
                <tbody>
                  {reports.map(({ animal, collected, spentOnFeed, spentOnTreatment }) => (
                    <tr key={animal.id}>
                      <th scope="row"><Link href={`/animals/${animal.id}`}>{animal.name}</Link></th>
                      <td>{money(collected)}</td>
                      <td>{money(spentOnFeed)}</td>
                      <td>{money(spentOnTreatment)}</td>
                      <td>{money(collected - spentOnFeed - spentOnTreatment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="report-footnote">* Остаток — собранные средства за вычетом расходов, внесённых в систему. Это не банковский баланс.</p>
            </div>
          ) : (
            <div className="empty-panel">
              <h3>Отчётов пока нет</h3>
              <p>Когда в каталоге появятся питомцы, здесь будут их сборы и расходы.</p>
            </div>
          )}
        </section>
      </main>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<main className="page-main"><div className="loading-panel">Собираем отчёт…</div></main>}>
      <ReportContent />
    </Suspense>
  );
}
