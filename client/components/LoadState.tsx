// What a page shows while its data is loading, or if loading failed
export default function LoadState({ error, retry }: { error?: string; retry: () => void }) {
  if (!error) return <p role="status">Loading… The first load can take a minute.</p>;
  return (
    <div role="alert">
      <p className="error">{error}</p>
      <button type="button" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
