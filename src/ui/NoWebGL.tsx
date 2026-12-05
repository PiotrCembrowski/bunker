/** Shown when the browser can't create a WebGL2 context. */
export function NoWebGL() {
  return (
    <main className="flex h-full items-center justify-center p-6 text-center">
      <div className="max-w-sm">
        <h1 className="font-display text-3xl font-black">Last Shelter needs 3D</h1>
        <p className="mt-3 text-base">
          Your browser couldn&rsquo;t start WebGL 2. Try turning on hardware acceleration, or open the game in a current
          version of Chrome, Edge, Firefox or Safari.
        </p>
      </div>
    </main>
  );
}
