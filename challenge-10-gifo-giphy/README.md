# Gifo · Challenge GIPHY (Clase 11)

Buscador de GIFs en **Ionic + React** que consume la **API de GIPHY** con **Axios y Fetch** (se puede cambiar entre los dos en la app).

![Pantallas](docs/capturas.png)

## Requisitos del challenge

| # | Requisito | Dónde está |
|---|---|---|
| 1-2 | Cuenta y App en developers.giphy.com | Ver *Configuración* abajo |
| 3 | Buscar escribiendo en un input y mostrar los GIFs | `pages/SearchPage.tsx` (búsqueda con *debounce* de 450 ms, cuadrícula tipo mosaico) |
| 4 | API key en variables de entorno (`.env`) | `VITE_GIPHY_API_KEY`, leída en `services/http/axiosClient.ts` |
| 5 | Usar el endpoint *search* | `services/giphy.ts` → `GET /v1/gifs/search` (y `/v1/gifs/trending` cuando no hay búsqueda) |
| 6 | Implementar Fetch / Axios | **Los dos**: `services/http/axiosClient.ts` y `services/http/fetchClient.ts` |

## Conceptos de la clase aplicados

- **Axios**: instancia con `axios.create` (baseURL, timeout, headers), **interceptor de request** (agrega `api_key` y marca el tiempo) e **interceptor de response** (mide los ms y unifica los errores).
- **Fetch**: cliente reutilizable que revisa `res.ok` (fetch no lanza error con 4xx/5xx), **timeout** de 10 s y cancelación con **AbortController**.
- **useFetch / useGifs**: el hook encapsula estado, paginación, cancelación y errores; si cambia la búsqueda, **la solicitud anterior se cancela**.
- **Status codes**: 401, 403, 429 y 5xx se traducen a mensajes claros con botón **Reintentar**.
- Extras: tendencias, *Cargar más* / scroll infinito, filtro de rating (G, PG, PG-13, R), idioma, detalle con copiar/compartir y **Favoritos** guardados en el dispositivo.

## Configuración

1. Entra a **https://developers.giphy.com** → *Create an Account*.
2. **Create an App** → elige **API** (no SDK) → nombre y descripción → copia la **API key**.
3. Copia `.env.example` como `.env`:
   ```
   VITE_GIPHY_API_KEY=tu_api_key
   ```
4. ```bash
   npm install
   npm run dev
   ```

La API key de GIPHY queda dentro del código del navegador (es una app solo frontend). Por eso usa una **key de desarrollo** y no la publiques en sitios de terceros.
