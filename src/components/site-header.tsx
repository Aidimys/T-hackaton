import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link aria-label="Дай лапу — на главную" className="brand" href="/">
          <span aria-hidden="true" className="brand-mark">д</span>
          <span>Дай лапу</span>
        </Link>
        <nav aria-label="Главная навигация" className="main-nav">
          <Link href="/#catalog">Питомцы</Link>
          <Link href="/report">Отчётность</Link>
          <Link className="header-cta" href="/#add-animal">Добавить питомца <span aria-hidden="true">↗</span></Link>
        </nav>
      </div>
    </header>
  );
}
