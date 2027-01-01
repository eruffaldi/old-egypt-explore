// Titoli controllati con l'API di Wikipedia il 1/1/2027: esistono e non sono disambigue.
import { PLACES } from './data';
export const WIKI: Record<string, string> = {
  menfi: 'Menfi (Egitto)', giza: 'Necropoli di Giza', saqqara: 'Saqqara', eliopoli: 'Eliopoli', lahun: 'El-Lahun', amarna: 'Amarna', antinoe: 'Antinopoli', assiut: 'Asyūṭ', abido: 'Abido (Egitto)', copto: 'Copto (Egitto)', hammamat: 'Uadi Hammamat', tebe: 'Tebe (Egitto)', gebelein: 'Gebelein', hierakon: 'Ieracompoli', elefantina: 'Elefantina', ellesiya: 'en:Temple of Ellesyia', abusimbel: 'Abu Simbel', kerma: 'Kerma (Nubia)', napata: 'Napata', avaris: 'Avaris', tanis: 'Tani (Egitto)', sais: 'Sais', naucrati: 'Naucrati', alessandria: "Alessandria d'Egitto", serabit: 'Sarabit al-Khadim',
  malta: 'Gigantia', otzi: 'Mummia del Similaun', newgrange: 'Newgrange', millares: 'Los Millares', stonehenge: 'Stonehenge', keros: 'Keros', cnosso: 'Cnosso', thera: 'Akrotiri (Santorini)', micene: 'Micene', pilo: 'Palazzo di Nestore', nebra: 'Disco di Nebra', barumini: 'Su Nuraxi', terramare: 'Terramare', olby: 'en:Ølby', uluburun: 'Relitto di Uluburun', tollense: 'en:Tollense valley battlefield', olimpia: 'Olimpia', atene: 'Atene', pitecusa: 'Pithecusa', tarquinia: 'Tarquinia', roma: 'Roma', massalia: 'Massalia', vix: 'Tomba di Vix', azio: 'Battaglia di Azio', pompei: 'Scavi archeologici di Pompei', palestrina: 'Palestrina', milano: 'Milano', costantinopoli: 'Costantinopoli',
  uruk: 'Uruk', ur: 'Ur', babilonia: 'Babilonia (città antica)', akkad: 'en:Akkad (city)', ninive: 'Ninive', ebla: 'Ebla', biblo: 'Biblo', hattusa: 'Ḫattuša', troia: 'Troia', ugarit: 'Ugarit', kadesh: 'Qadeš', megiddo: 'Megiddo', cartagine: 'Cartagine',
};
export interface Sub { n: string; w: string; lat: number; lon: number }
export const SUBS: Record<string, Sub[]> = {
  tebe: [{ n: 'Karnak', w: 'Complesso templare di Karnak', lat: 25.7183, lon: 32.6583 }, { n: 'Deir el-Medina', w: 'Deir el-Medina', lat: 25.7283, lon: 32.6014 }, { n: 'Valle dei Re', w: 'Valle dei Re', lat: 25.7403, lon: 32.6024 }, { n: 'Valle delle Regine', w: 'Valle delle Regine', lat: 25.7275, lon: 32.5931 }, { n: 'Luxor', w: 'Luxor', lat: 25.6833, lon: 32.65 }],
  elefantina: [{ n: 'File', w: 'Templi di File', lat: 24.0258, lon: 32.8842 }], avaris: [{ n: 'Pi-Ramesse', w: 'Pi-Ramses', lat: 30.7994, lon: 31.8342 }], alessandria: [{ n: 'Faro', w: 'Faro di Alessandria', lat: 31.2139, lon: 29.8856 }],
};
/** Luogo preciso di un reperto dentro un sito più grande. */
export const OBJSUB: Record<string, string> = { kha: 'Deir el-Medina', maia: 'Deir el-Medina', ballerina: 'Deir el-Medina', sciopero: 'Deir el-Medina', nefertari: 'Valle delle Regine', ramesse: 'Karnak', seti: 'Karnak' };
export const APPROX = new Set(['akkad', 'ellesiya', 'terramare', 'otzi', 'tollense']);
export const wikiUrl = (w: string): string => { const en = w.startsWith('en:'); return `https://${en ? 'en' : 'it'}.wikipedia.org/wiki/${encodeURIComponent((en ? w.slice(3) : w).replaceAll(' ', '_'))}`; };
export const mapsUrl = (lat: number, lon: number): string => `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lon}`;
export const placeLinks = (id: string): { n: string; wiki: string; maps: string; en: boolean }[] => [{ n: PLACES[id].n, w: WIKI[id], lat: PLACES[id].lat, lon: PLACES[id].lon }, ...(SUBS[id] ?? [])].map(s => ({ n: s.n, wiki: wikiUrl(s.w), maps: mapsUrl(s.lat, s.lon), en: s.w.startsWith('en:') }));
/** Altezza della mappa in px: lascia sempre visibili comandi e schede. */
export const clampMap = (px: number, total: number, rest: number): number => Math.round(Math.max(120, Math.min(px, Math.max(120, total - rest))));
