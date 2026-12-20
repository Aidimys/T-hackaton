import Link from "next/link";
import type { Animal } from "@/lib/types";

function ageLabel(months: number | null) {
  if (months === null) return "Возраст неизвестен";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} ${rest === 1 ? "месяц" : "месяцев"}`;
  if (rest === 0) return `${years} ${years === 1 ? "год" : "лет"}`;
  return `${years} ${years === 1 ? "год" : "лет"} ${rest} мес.`;
}

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("ru-BY", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AnimalCard({ animal }: { animal: Animal }) {
  const fundraiser = animal.fundraisers.find((item) => item.isActive);
  const progress = fundraiser
    ? Math.min((fundraiser.collected / fundraiser.goal) * 100, 100)
    : 0;

  return (
    <article className="animal-card">
      <Link
        aria-label={`Подробнее о питомце ${animal.name}`}
        className="animal-card-photo"
        href={`/animals/${animal.id}`}
        style={animal.cover ? { backgroundImage: `url("${animal.cover}")` } : undefined}
      >
        {!animal.cover && <span aria-hidden="true" className="photo-placeholder">🐾</span>}
        <span className="photo-badge">{animal.species}</span>
      </Link>
      <div className="animal-card-body">
        <div className="animal-card-topline">
          <div>
            <p className="animal-card-meta">{ageLabel(animal.ageMonths)}</p>
            <h3><Link href={`/animals/${animal.id}`}>{animal.name}</Link></h3>
          </div>
          <span aria-label={animal.sex} className="sex-mark">
            {animal.sex === "м" ? "♂" : animal.sex === "ж" ? "♀" : "·"}
          </span>
        </div>
        <p className="animal-card-description">
          {animal.description || "Этот питомец ждёт встречи со своей семьёй."}
        </p>
        <p className="animal-card-location">
          <span aria-hidden="true">⌖</span> {animal.location || animal.shelter || "Ищет дом"}
        </p>
        {fundraiser ? (
          <div className="card-fundraiser">
            <div className="fundraiser-numbers">
              <span>{money(fundraiser.collected, fundraiser.currency)}</span>
              <span>из {money(fundraiser.goal, fundraiser.currency)}</span>
            </div>
            <div
              aria-label={`Собрано ${Math.round(progress)} процентов`}
              className="progress-track"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <p className="no-fundraiser">Сбор пока не открыт</p>
        )}
        <Link className="card-link" href={`/animals/${animal.id}`}>
          Познакомиться <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
