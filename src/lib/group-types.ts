export type Group = {
 id: string; kind: "pupp" | "vbe11" | "vbe12"; first_date: string; last_date: string;
 starts: string; ends: string; price: number; open: boolean; remaining?: number; confirmed?: number;
};
export type Registration = {
 id: string; group_id: string; student: string; email: string; phone: string;
 guardian: boolean; price: number; state: "pending" | "confirmed" | "waiting" | "cancelled"; created_at: string;
};
export function scheduleLabel(group: Group) {
 const date = new Date(group.first_date + "T12:00:00Z");
 const weekday = new Intl.DateTimeFormat("lt-LT",{weekday:"long",timeZone:"Europe/Vilnius"}).format(date);
 return `${weekday}, ${group.starts.slice(0,5)}–${group.ends.slice(0,5)} · Lietuvos laiku`;
}
