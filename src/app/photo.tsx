/** One photo in a grid: the small copy, opening the bigger one. `ready` is false while the photo folder can't be reached. */
export function PhotoLink({ photo, ready }: { photo: { id: string; name: string }; ready: boolean }) {
  if (!ready) {
    return <span className="flex aspect-square items-center justify-center bg-white p-3 text-center text-sm text-muted">Photo unavailable</span>;
  }
  return (
    <a href={`/api/photos/${photo.id}/display`} target="_blank" rel="noopener" aria-label={`Open ${photo.name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small, and next/image can't send the login cookie */}
      <img src={`/api/photos/${photo.id}/thumb`} alt={photo.name} loading="lazy" className="aspect-square w-full bg-white object-cover text-sm break-words text-muted" />
    </a>
  );
}
