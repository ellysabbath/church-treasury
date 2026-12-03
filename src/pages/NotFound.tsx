import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <div className="text-center py-20">
      <div className="text-5xl font-bold">404</div>
      <p className="text-slate-600 mt-2">Ukurasa haujapatikana</p>
      <Link to="/" className="btn-primary inline-block mt-4">Rudi Dashboard</Link>
    </div>
  );
}