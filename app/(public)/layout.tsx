export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="m">
      <header className="m-top">
        <span className="brand-bar" aria-hidden="true" />
        <span>
          <span className="brand-name">Powrót do Warty</span>
          <span className="brand-sub">Cementownia Warta · Trębaczew</span>
        </span>
      </header>
      <main className="m-main">{children}</main>
    </div>
  );
}
