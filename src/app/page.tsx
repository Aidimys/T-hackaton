import { Suspense } from "react";
import Link from "next/link";
import { AddAnimalForm } from "@/components/animal-forms";
import { AnimalCard } from "@/components/animal-card";
import { AnimalFilters } from "@/components/animal-filters";
import { getAnimals, getShelters } from "@/lib/data";
import type { AnimalFilters as Filters } from "@/lib/data";
import type { Animal } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseAge(value: string | undefined) {
  if (!value || !/^\d{1,3}$/.test(value)) return undefined;
  const age = Number(value);
  return age <= 100 ? age : undefined;
}

function LoadingCatalog() {
  return <div aria-label="Загрузка каталога" className="loading-panel">Открываем каталог питомцев…</div>;
}

function DataError() {
  return (
    <div className="error-panel" role="status">
      <strong>Не удалось загрузить данные.</strong>
      <p>Проверьте переменные Supabase и примените SQL-миграцию проекта.</p>
    </div>
  );
}

async function loadCatalog(filters: Filters) {
  try {
    const [animals, shelters] = await Promise.all([getAnimals(filters), getShelters()]);
    return { animals, shelters };
  } catch (error) {
    console.error("Unable to load catalog:", error);
    return null;
  }
}

async function HomeContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const speciesValue = first(params.species);
  const species = ["собака", "кошка", "другое"].includes(speciesValue ?? "")
    ? (speciesValue as Animal["species"])
    : undefined;
  const ageMin = parseAge(first(params.ageMin));
  const ageMax = parseAge(first(params.ageMax));
  const location = first(params.location)?.trim().slice(0, 100) || undefined;
  const filters: Filters = {
    species,
    ...(ageMin !== undefined ? { ageMin: ageMin * 12 } : {}),
    ...(ageMax !== undefined ? { ageMax: ageMax * 12 + 11 } : {}),
    location,
  };

  const catalog = await loadCatalog(filters);
  if (!catalog) return <DataError />;
  const { animals, shelters } = catalog;

  return (
      <>
        <section className="catalog-section" id="catalog">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Знакомьтесь, они ждут</p>
              <h2>Питомцы ищут дом</h2>
            </div>
            <p className="section-aside">{animals.length} историй — и каждая может стать счастливой</p>
          </div>
          <AnimalFilters
            ageMin={first(params.ageMin)}
            ageMax={first(params.ageMax)}
            location={location}
            species={species}
          />
          {animals.length ? (
            <div className="animal-grid">
              {animals.map((animal) => <AnimalCard animal={animal} key={animal.id} />)}
            </div>
          ) : (
            <div className="empty-panel">
              <span aria-hidden="true" className="empty-paw">🐾</span>
              <h3>По этим условиям пока никого нет</h3>
              <p>Измените фильтры или загляните позже — новые питомцы появляются здесь.</p>
              <Link className="button button-outline" href="/#catalog">Показать всех</Link>
            </div>
          )}
        </section>
        <section className="add-animal-section" id="add-animal">
          <div className="add-animal-intro">
            <p className="eyebrow">Для волонтёров и приютов</p>
            <h2>Добавьте питомца</h2>
            <p>Заполните карточку и, если нужно, откройте сбор. Данные сохраняются в Supabase.</p>
          </div>
          <div className="form-card">
            <AddAnimalForm shelters={shelters} />
          </div>
        </section>
      </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">Тепло начинается с тебя</p>
          <h1>У каждого хвостика должен быть <span>свой человек.</span></h1>
          <p className="hero-copy">
            Помогаем животным из приютов найти дом и собираем поддержку для тех,
            кому она нужна прямо сейчас.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/#catalog">
              Найти друга <span aria-hidden="true">↗</span>
            </Link>
            <Link className="text-link" href="/report">
              Посмотреть отчётность <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="hero-note">
            <span aria-hidden="true" className="note-icon">✳</span>
            <span>Забота — это маленькие шаги, которые меняют чью-то жизнь.</span>
          </div>
        </div>
        <div aria-hidden="true" className="hero-art">
          <div className="art-sun" />
          <div className="art-card art-card-back">
            <span className="art-card-eyebrow">Ищу дом</span>
            <span className="art-card-name">Будь моим<br />человеком</span>
          </div>
          <div className="art-card art-card-front">
            <span className="art-paw">🐕</span>
            <span className="art-stamp">НОВЫЙ<br />ДРУГ</span>
          </div>
          <span className="art-spark art-spark-one">✳</span>
          <span className="art-spark art-spark-two">✦</span>
          <span className="art-caption">дружба<br />без условий</span>
        </div>
        <div className="hero-bottom">
          <span>Животные, которым нужна семья</span>
          <span aria-hidden="true">↓</span>
        </div>
      </section>
      <main className="page-main">
        <Suspense fallback={<LoadingCatalog />}>
          <HomeContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
