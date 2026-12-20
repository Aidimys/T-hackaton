import Link from "next/link";

type Props = {
  species?: string;
  ageMin?: string;
  ageMax?: string;
  location?: string;
};

export function AnimalFilters({ species, ageMin, ageMax, location }: Props) {
  return (
    <form action="/" className="filter-form" method="get">
      <label>
        Кто ищет дом?
        <select defaultValue={species ?? ""} name="species">
          <option value="">Все питомцы</option>
          <option value="собака">Собаки</option>
          <option value="кошка">Кошки</option>
          <option value="другое">Другие</option>
        </select>
      </label>
      <label>
        От, лет
        <input min="0" max="100" name="ageMin" type="number" defaultValue={ageMin} />
      </label>
      <label>
        До, лет
        <input min="0" max="100" name="ageMax" type="number" defaultValue={ageMax} />
      </label>
      <label>
        Город
        <input
          autoComplete="address-level2"
          maxLength={100}
          name="location"
          placeholder="Например, Минск"
          type="search"
          defaultValue={location}
        />
      </label>
      <button className="button button-dark filter-submit" type="submit">Показать</button>
      {(species || ageMin || ageMax || location) && (
        <Link className="filter-reset" href="/#catalog">Сбросить</Link>
      )}
    </form>
  );
}
