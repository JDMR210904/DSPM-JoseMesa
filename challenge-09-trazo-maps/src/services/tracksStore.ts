import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { dayKey } from '../utils/geo';

// ── c. Recorridos guardados como archivos JSON, uno por día ──
// Ruta: Data/trazo/recorridos/2026-11-28.json
export interface Punto {
  lat: number;
  lng: number;
  t: number;
  acc: number;
  kmh: number | null;
}

export interface Recorrido {
  id: string;
  inicio: number;
  fin: number;
  distanciaM: number;
  velMaxKmh: number;
  motivoInicio: string;
  motivoFin: string;
  puntos: Punto[];
}

export interface ArchivoDia {
  dia: string;
  recorridos: Recorrido[];
}

const DIR = 'trazo/recorridos';
const ruta = (dia: string) => `${DIR}/${dia}.json`;

export async function leerDia(dia: string): Promise<ArchivoDia> {
  try {
    const r = await Filesystem.readFile({ path: ruta(dia), directory: Directory.Data, encoding: Encoding.UTF8 });
    const txt = typeof r.data === 'string' ? r.data : await (r.data as Blob).text();
    const json = JSON.parse(txt) as ArchivoDia;
    return { dia, recorridos: Array.isArray(json.recorridos) ? json.recorridos : [] };
  } catch {
    return { dia, recorridos: [] }; // el archivo aún no existe
  }
}

async function escribirDia(archivo: ArchivoDia) {
  await Filesystem.writeFile({
    path: ruta(archivo.dia),
    directory: Directory.Data,
    encoding: Encoding.UTF8,
    data: JSON.stringify(archivo, null, 2),
    recursive: true,
  });
}

export async function guardarRecorrido(rec: Recorrido) {
  const dia = dayKey(rec.inicio);
  const archivo = await leerDia(dia);
  archivo.recorridos = [rec, ...archivo.recorridos.filter((r) => r.id !== rec.id)];
  await escribirDia(archivo);
  return dia;
}

export async function eliminarRecorrido(dia: string, id: string) {
  const archivo = await leerDia(dia);
  archivo.recorridos = archivo.recorridos.filter((r) => r.id !== id);
  await escribirDia(archivo);
}

// Días con recorridos, del más reciente al más antiguo
export async function listarDias(): Promise<string[]> {
  try {
    const r = await Filesystem.readdir({ path: DIR, directory: Directory.Data });
    return r.files
      .map((f) => (typeof f === 'string' ? f : f.name))
      .filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n))
      .map((n) => n.replace('.json', ''))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export async function textoArchivo(dia: string) {
  return JSON.stringify(await leerDia(dia), null, 2);
}
