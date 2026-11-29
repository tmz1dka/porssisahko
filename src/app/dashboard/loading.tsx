// Näytetään koontinäkymän paikalla, kun laitteita ja hintoja haetaan.
export default function KoontinakymaLatautuu() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">Koontinäkymä</h1>
      <p className="mt-4 text-sm opacity-70">
        Haetaan laitteita ja hintoja…
      </p>
    </main>
  );
}
