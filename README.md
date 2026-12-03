# black hole code — sitio web

Sitio estático (HTML, CSS y JavaScript). No necesita instalar ni compilar nada.

## Verlo en tu computadora

```powershell
python -m http.server 8791
```

Abre http://localhost:8791

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a la rama `main` del repositorio.
2. En GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → main / (root)**.
3. En unos minutos queda en https://yaya2315.github.io/BlackHoleCode/

## Activar el envío por correo (una sola vez)

1. Con el sitio ya publicado, llena el cotizador y pulsa **Enviar por correo**.
2. FormSubmit enviará un correo de activación a `holecodeblack@gmail.com` (revisa spam). Pulsa el enlace.
3. Desde entonces cada pedido llega a tu bandeja.

Hasta activarlo, el sitio avisa que no se pudo enviar y ofrece abrir el correo del visitante.
WhatsApp funciona desde el primer día.

## Cuando compres el dominio .com

```powershell
node tools/cambiar-dominio.mjs tudominio.com
```

Sube los cambios y, en tu proveedor del dominio, crea estos registros DNS:

| Tipo  | Nombre | Valor                 |
|-------|--------|-----------------------|
| A     | @      | 185.199.108.153       |
| A     | @      | 185.199.109.153       |
| A     | @      | 185.199.110.153       |
| A     | @      | 185.199.111.153       |
| CNAME | www    | yaya2315.github.io    |

Luego en **Settings → Pages** escribe el dominio y marca **Enforce HTTPS**.

## Cambiar cosas

| Qué | Dónde |
|-----|-------|
| WhatsApp y correo | `js/config.js` y los enlaces `wa.me` / `mailto:` de `index.html` y `privacidad.html` |
| Instagram y Facebook | `js/config.js` → `redes` |
| Textos de "cómo se hizo" | Bloques `<dialog class="case">` en `index.html` |
| Agregar un proyecto | En `index.html`, copia una tarjeta `<li class="orb">` y su `<dialog class="case">`. Usa el mismo nombre corto (solo letras minúsculas) en `data-orb`, `data-case`, `id="trabajo-nombre"` y el enlace `#trabajo-nombre`, y ajusta el "Siguiente trabajo" |
| Cómo se porta la mascota | `js/viajero.js` → `FOLLOW` (cuánto sigue al cursor), `beside` (a qué distancia) y `peek` (cómo se asoma) |
| Por dónde pasa el logo | `js/viajero.js` → lista `stations`; el tamaño de cada sitio se ajusta en `css/styles.css` (`.perch`) |
| Preguntas frecuentes | Bloques `<details>` en `index.html` |
| Colores | Variables al inicio de `css/styles.css` |

Después de cambiar CSS o JS, sube el número `?v=` en los HTML para que no quede la versión vieja en caché.
