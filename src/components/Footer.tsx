export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-white border border-slate-200 rounded-lg shadow-sm text-slate-500 text-xs print:hidden">
      <div className="px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-brand-600 text-white flex items-center justify-center font-bold text-[10px]">
            H
          </div>
          <span className="font-semibold text-slate-700">Mtaa wa Kwembe</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-400">Hazina ya Kanisa Mahalia</span>
        </div>

        <div className="flex items-center gap-3 text-slate-400">
          <span className="hidden md:inline">Toleo 1.0</span>
          <span className="hidden md:inline text-slate-300">|</span>
          <span>© {year} Haki zote zimehifadhiwa</span>
        </div>
      </div>
    </footer>
  );
}