const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const IconGrid = () => (<svg viewBox="0 0 24 24" {...P}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>);
export const IconInbox = () => (<svg viewBox="0 0 24 24" {...P}><path d="M4 13l2.5-7h11L20 13" /><path d="M4 13v5a2 2 0 002 2h12a2 2 0 002-2v-5h-5a3 3 0 01-6 0H4z" /></svg>);
export const IconUsers = () => (<svg viewBox="0 0 24 24" {...P}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c1.8.7 3 2.5 3.5 5.2" /></svg>);
export const IconCoins = () => (<svg viewBox="0 0 24 24" {...P}><ellipse cx="9" cy="7" rx="6" ry="3" /><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7" /><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3" /></svg>);
export const IconPhone = () => (<svg viewBox="0 0 24 24" {...P}><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>);
export const IconStar = () => (<svg viewBox="0 0 24 24" {...P}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>);
export const IconSchool = () => (<svg viewBox="0 0 24 24" {...P}><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c2 2 10 2 12 0v-5" /></svg>);
export const IconQr = () => (<svg viewBox="0 0 24 24" {...P}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" /></svg>);
export const IconBadge = () => (<svg viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2.2" /><path d="M5.8 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M15 10h3M15 13.5h3" /></svg>);
export const IconSliders = () => (<svg viewBox="0 0 24 24" {...P}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>);
export const IconMegaphone = () => (<svg viewBox="0 0 24 24" {...P}><path d="M4 10v4h3l7 4V6L7 10z" /><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5M7 14l1.5 5h2.5l-1-4.5" /></svg>);
export const IconMap = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" /><path d="M9 4v14M15 6v14" /></svg>);

/* Ikony etapów i zasad programu */
const Q = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const IcProject = () => <svg {...Q}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1V16h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z" /></svg>;
export const IcPractice = () => <svg {...Q}><path d="M3 17.5h18" /><path d="M5 17.5V15a7 7 0 0 1 14 0v2.5" /><path d="M10 8.4V5h4v3.4" /><path d="M8.5 11v3M15.5 11v3" /></svg>;
export const IcScholar = () => <svg {...Q}><path d="M2 9.5 12 5l10 4.5L12 14z" /><path d="M6 11.5v4.5c3.5 2.4 8.5 2.4 12 0v-4.5" /><path d="M22 9.5v5" /></svg>;
export const IcJob = () => <svg {...Q}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5.2c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2V7M3 13h18" /></svg>;
export const IcUni = () => <svg {...Q}><path d="M3 9 12 4l9 5" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" /></svg>;
export const IcMove = () => <svg {...Q}><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /><path d="M10 20v-5h4v5" /></svg>;

export const IcCal = () => <svg {...Q}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
export const IcUser = () => <svg {...Q}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" /></svg>;
export const IcCoin = () => <svg {...Q}><circle cx="12" cy="12" r="8.5" /><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.3 0-2.4-.5-2.9-1.5M12 6v1.8M12 16.3V18" /></svg>;
export const IcBed = () => <svg {...Q}><path d="M3 18V7M3 14h18v4M21 14v-2.5a2.5 2.5 0 0 0-2.5-2.5H11v5" /><circle cx="7" cy="11" r="1.8" /></svg>;
export const IcDoc = () => <svg {...Q}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></svg>;
export const IcFlag = () => <svg {...Q}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>;
export const IcCheck = () => <svg {...Q}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
export const IcGift = () => <svg {...Q}><rect x="3.5" y="9" width="17" height="11" rx="1.5" /><path d="M3.5 13h17M12 9v11M12 9c-1.5-3.5-5-4-5-1.5S10 9 12 9zm0 0c1.5-3.5 5-4 5-1.5S14 9 12 9z" /></svg>;
export const IcPlus = () => <svg {...Q}><path d="M12 5v14M5 12h14" /></svg>;
export const IcX = () => <svg {...Q}><path d="M6 6l12 12M18 6 6 18" /></svg>;
export const IcSwap = () => <svg {...Q}><path d="M4 8h14l-3-3M20 16H6l3 3" /></svg>;

export const STAGE_ICON = { projekt: IcProject, praktyka: IcPractice, stypendium: IcScholar, etat: IcJob } as const;
export const IcPin = () => <svg {...Q}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>;
