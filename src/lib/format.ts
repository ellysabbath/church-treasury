export const money = (n: number) =>
  new Intl.NumberFormat("sw-TZ", {
    style: "currency",
    currency: "TZS",
    maximumFractionDigits: 0,
  }).format(n || 0);

export const dateFmt = (iso: string) => new Date(iso).toLocaleDateString("sw-TZ");
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const currentMonth = () => new Date().toISOString().slice(0, 7);