export default function EmptyState({ message }: { message: string }) {
  return <div className="card text-center text-slate-500 py-10">{message}</div>;
}