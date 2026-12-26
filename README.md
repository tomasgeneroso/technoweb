# TECHNOWEB

Plataforma editorial estática de cultura electrónica underground. Inspiración visual en equipos analógicos de DJ, cromo 3D, cyberpunk y gradientes térmicos; identidad propia.

## Desarrollo

Abrir `index.html` desde la raíz del repositorio (o `dist/index.html` en el workspace local). Es un sitio estático, sin servidor ni claves API. Los datos ficticios están en `app.js` y la imagen de portada en `event-art.png`.

- Una perilla TRIM tridimensional permanece en un punto fijo de la portada y gira 270° sobre su eje local según el scroll. El valor de TRIM refleja el giro; sin desplazamiento orbital ni animación autónoma. Fondos cromados, térmicos y cyberpunk.
- Fondos de metal líquido procedurales WebGL con reflejos térmicos originales; variante azul para sets, magenta/naranja para fechas y mezcla cromática en portada. Renderizado Canvas 2D cuando WebGL no está disponible; pausa fuera de vista y con movimiento reducido.
- Los eventos tienen horarios locales, DJs, flyers y exportación iCalendar (.ics), con las zonas horarias convertidas a UTC.
- La conexión con Facebook es asistida: copiar datos, descargar flyer y abrir Facebook Events. La publicación se realiza manualmente. Una web alojada también puede compartir enlaces a fechas.
- Todo el contenido es demostrativo; no hay venta de entradas ni audio disponible.
- Los textos visibles están en inglés; las fechas usan el formato `en-GB`.

## Tipografía, accesibilidad y vista previa

- `fonts.css` define la tipografía: Archivo variable (textos, y títulos en su ancho máximo) y Martian Mono (datos técnicos). Los archivos están en `fonts/`, con sus licencias OFL.
- La perilla TRIM se controla con un `<input type="range">` oculto a la vista: flechas (5 %), Re Pág/Av Pág, Inicio y Fin. El lienzo 3D es decorativo para los lectores de pantalla.
- La vista previa al compartir usa `social-preview.jpg` (1200 × 630). `og:image` necesita una URL absoluta: si cambia el dominio, actualizarla en `index.html`.

## Repositorio y despliegue

El código de producción está en la raíz del repositorio público `tomasgeneroso/technoweb`. Para publicarlo como sitio estático, configurar GitHub Pages desde la rama principal, carpeta raíz. El repositorio por sí solo no activa un sitio. No subir credenciales, archivos locales de ChatGPT ni contenido personal.

## Gráficos y animación
- GSAP 3.13.0 + ScrollTrigger: entrada de tarjetas, parallax interactivo y animaciones al desplazarse.
- Three.js r180: material físico y reflejos del modelo TRIM.
- Las librerías se cargan desde jsDelivr en versiones fijas; si no pueden cargarse, el sitio usa su renderizado original WebGL/Canvas y las animaciones CSS.
- En un hosting estático, servir la raíz del repositorio.
