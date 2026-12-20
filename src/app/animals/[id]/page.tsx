import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdoptionForm, DonationForm } from "@/components/animal-forms";
import { getAnimalReport } from "@/lib/data";

function money(amount: number, currency = "BYN") {
  return new Intl.NumberFormat("ru-BY", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function ageLabel(months: number | null) {
  if (months === null) return "Возраст неизвестен";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years) return `${rest} ${rest === 1 ? "месяц" : "месяцев"}`;
  if (!rest) return `${years} ${years === 1 ? "год" : "лет"}`;
  return `${years} ${years === 1 ? "год" : "лет"} ${rest} мес.`;
}

async function AnimalContent({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const report = await getAnimalReport(id);
  if (!report) notFound();
  const { animal } = report;

  const fundraisers = animal.fundraisers.filter((item) => item.isActive);
  const firstFundraiser = fundraisers[0];
  const progress = firstFundraiser
    ? Math.min((firstFundraiser.collected / firstFundraiser.goal) * 100, 100)
    : 0;

  return (
      <main className="page-main detail-page">
        <Link className="back-link" href="/#catalog"><span aria-hidden="true">←</span> Все питомцы</Link>
        <div className="detail-layout">
          <div className="detail-visual">
            <div
              aria-label={animal.cover ? `Фото питомца ${animal.name}` : "Фото пока нет"}
              className={`detail-photo${animal.cover ? "" : " detail-photo-empty"}`}
              role="img"
              style={animal.cover ? { backgroundImage: `url("${animal.cover}")` } : undefined}
            >
              {!animal.cover && <span aria-hidden="true">🐾</span>}
              <span className="photo-badge">{animal.species}</span>
            </div>
            {animal.photos.length > 1 && (
              <div aria-label="Фотографии питомца" className="photo-strip">
                {animal.photos.slice(1).map((photo, index) => (
                  <a
                    aria-label={`Открыть фото ${index + 2}`}
                    href={photo}
                    key={`${photo}-${index}`}
                    rel="noreferrer"
                    target="_blank"
                    style={{ backgroundImage: `url("${photo}")` }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="detail-copy">
            <p className="eyebrow">{animal.status}</p>
            <h1>{animal.name}</h1>
            <p className="detail-lead">
              {animal.description || `${animal.name} ищет дом, где его будут любить.`}
            </p>
            <div className="detail-facts">
              <div><span>Возраст</span><strong>{ageLabel(animal.ageMonths)}</strong></div>
              <div><span>Пол</span><strong>{animal.sex === "м" ? "Мальчик" : animal.sex === "ж" ? "Девочка" : "Неизвестен"}</strong></div>
              <div><span>Город</span><strong>{animal.location || "Не указан"}</strong></div>
              <div><span>Приют</span><strong>{animal.shelter || "Волонтёры"}</strong></div>
              <div><span>Стерилизация</span><strong>{animal.isSterilized === null ? "Не указано" : animal.isSterilized ? "Да" : "Нет"}</strong></div>
            </div>
            <div className="detail-actions">
              <a className="button button-yellow" href="#adopt">Забрать в семью <span aria-hidden="true">↗</span></a>
              <a className="text-link" href="#donate">Помочь сбору <span aria-hidden="true">↓</span></a>
            </div>
            <a className="pdf-link" href={`/api/animals/${animal.id}/report.pdf`}>
              <span aria-hidden="true">↓</span> Скачать отчёт о пожертвованиях (PDF)
            </a>
          </div>
        </div>

        <section className="detail-lower">
          <div className="detail-main-column">
            <section className="content-card" id="donate">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Поддержать сейчас</p>
                  <h2>Помогите {animal.name}</h2>
                </div>
                <span aria-hidden="true" className="round-icon">✳</span>
              </div>
              {firstFundraiser ? (
                <>
                  <div className="fundraiser-large">
                    <div className="fundraiser-numbers">
                      <strong>{money(firstFundraiser.collected, firstFundraiser.currency)}</strong>
                      <span>из {money(firstFundraiser.goal, firstFundraiser.currency)}</span>
                    </div>
                    <div
                      aria-label={`Собрано ${Math.round(progress)} процентов`}
                      className="progress-track progress-track-large"
                      role="progressbar"
                      aria-valuenow={Math.round(progress)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span style={{ width: `${progress}%` }} />
                    </div>
                    <p className="fundraiser-title">{firstFundraiser.title}</p>
                  </div>
                  <DonationForm animalId={animal.id} fundraisers={fundraisers} />
                </>
              ) : (
                <div className="empty-fundraiser">
                  <p>Для этого питомца пока нет активного сбора.</p>
                  <Link href="/report">Посмотреть, как устроена отчётность</Link>
                </div>
              )}
            </section>
            <section className="content-card adoption-card" id="adopt">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Новая глава начинается здесь</p>
                  <h2>Забрать в семью</h2>
                </div>
                <span aria-hidden="true" className="round-icon">♡</span>
              </div>
              <p className="form-intro">Оставьте контакты — волонтёры расскажут о знакомстве и следующих шагах.</p>
              <AdoptionForm animalId={animal.id} />
            </section>
          </div>
          <aside className="report-aside">
            <p className="eyebrow">Честная помощь</p>
            <h2>Каждый вклад виден</h2>
            <p>Все пожертвования и расходы собираются в прозрачный отчёт.</p>
            <dl className="aside-totals">
              <div><dt>Собрано</dt><dd>{money(report.collected)}</dd></div>
              <div><dt>На корм</dt><dd>{money(report.spentOnFeed)}</dd></div>
              <div><dt>На лечение</dt><dd>{money(report.spentOnTreatment)}</dd></div>
            </dl>
            <Link className="aside-link" href="/report">Вся отчётность <span aria-hidden="true">↗</span></Link>
          </aside>
        </section>
      </main>
  );
}

export default function AnimalPage(props: PageProps<"/animals/[id]">) {
  return (
    <Suspense fallback={<main className="page-main"><div className="loading-panel">Загружаем карточку…</div></main>}>
      <AnimalContent params={props.params} />
    </Suspense>
  );
}
