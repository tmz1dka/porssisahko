// Näytetään hintasivun paikalla niin kauan kuin hintoja haetaan rajapinnasta.
// Ilman tätä selain näyttäisi tyhjää sivua eikä käyttäjä tietäisi, tapahtuuko
// mitään.
export default function HinnatLatautuu() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-bold">Sähkön hinnat</h1>
      <p className="mt-4 text-sm opacity-70">Haetaan hintoja…</p>
    </main>
  );
}
