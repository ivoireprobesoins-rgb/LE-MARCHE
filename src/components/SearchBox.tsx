export function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form action="/catalogue" method="get" role="search" className="order-3 flex w-full flex-1 md:max-w-md lg:order-none">
      <label htmlFor="q" className="sr-only">Rechercher un produit</label>
      <input id="q" name="q" defaultValue={defaultValue} placeholder="Rechercher : riz, huile, tomate…" className="w-full rounded-l-xl border border-cream-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-100" />
      <button className="rounded-r-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Chercher</button>
    </form>
  );
}
