/** Convertit des lignes SQLite (objets sans prototype) en objets simples, requis pour les props des composants client. */
export function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
