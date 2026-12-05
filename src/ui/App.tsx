/**
 * Placeholder shell until the dig site lands in milestone 2. For now it links to
 * the model gallery.
 */
const VIEWS = ['yard', 'tiles', 'rooms', 'room', 'items', 'characters', 'hero', 'sirens'];

export function App() {
  return (
    <main className="flex h-full items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="font-display text-5xl font-black">Last Shelter</h1>
        <p className="mt-3">Milestone 1: engine, render settings and the ported 3D models.</p>
        <nav className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Gallery views">
          {VIEWS.map((v) => (
            <a key={v} href={`?gallery=${v}`} className="rounded-full bg-white/70 px-4 py-2 font-semibold shadow">
              {v}
            </a>
          ))}
        </nav>
      </div>
    </main>
  );
}
