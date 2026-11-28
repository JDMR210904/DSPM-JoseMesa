import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';

// ── d. Fotos con marca de agua guardadas en el dispositivo ──
export interface FotoMeta {
  archivo: string;
  t: number;
  lat: number;
  lng: number;
  direccion: string;
}

const DIR = 'trazo/fotos';
const INDICE = `${DIR}/indice.json`;

async function leerIndice(): Promise<FotoMeta[]> {
  try {
    const r = await Filesystem.readFile({ path: INDICE, directory: Directory.Data, encoding: Encoding.UTF8 });
    const txt = typeof r.data === 'string' ? r.data : await (r.data as Blob).text();
    return JSON.parse(txt);
  } catch {
    return [];
  }
}

export async function guardarFoto(dataUrl: string, meta: Omit<FotoMeta, 'archivo'>) {
  const archivo = `foto_${meta.t}.jpg`;
  await Filesystem.writeFile({ path: `${DIR}/${archivo}`, directory: Directory.Data, data: dataUrl.split(',')[1], recursive: true });
  const indice = await leerIndice();
  indice.unshift({ ...meta, archivo });
  await Filesystem.writeFile({ path: INDICE, directory: Directory.Data, encoding: Encoding.UTF8, data: JSON.stringify(indice), recursive: true });
  return archivo;
}

export async function listarFotos(): Promise<(FotoMeta & { src: string })[]> {
  const indice = await leerIndice();
  const out: (FotoMeta & { src: string })[] = [];
  for (const f of indice.slice(0, 30)) {
    try {
      const r = await Filesystem.readFile({ path: `${DIR}/${f.archivo}`, directory: Directory.Data });
      const data = typeof r.data === 'string' ? r.data : '';
      out.push({ ...f, src: data.startsWith('data:') ? data : `data:image/jpeg;base64,${data}` });
    } catch {
      /* foto borrada */
    }
  }
  return out;
}

export async function borrarFoto(archivo: string) {
  try {
    await Filesystem.deleteFile({ path: `${DIR}/${archivo}`, directory: Directory.Data });
  } catch {
    /* ya no existía */
  }
  const indice = (await leerIndice()).filter((f) => f.archivo !== archivo);
  await Filesystem.writeFile({ path: INDICE, directory: Directory.Data, encoding: Encoding.UTF8, data: JSON.stringify(indice), recursive: true });
}
