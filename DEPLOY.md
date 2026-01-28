# DEPLOY GUIDE - Recordatorios PWA

## 🚀 Opciones de Deploy

Esta app está optimizada para ser desplegada en servicios gratuitos de hosting estático.

---

## 1️⃣ Vercel (Recomendado)

### Via GitHub

1. Sube el proyecto a GitHub
2. Ve a [vercel.com](https://vercel.com)
3. Click "Import Project"
4. Selecciona tu repositorio
5. Deploy settings:
   - **Framework Preset**: Other
   - **Build Command**: (dejar vacío)
   - **Output Directory**: `.`

6. Click "Deploy"
7. Tu app estará en: `https://tu-proyecto.vercel.app`

### Via CLI

```bash
# Instalar Vercel CLI
npm i -g vercel

# Deploy
cd Recordatorio
vercel

# Seguir las instrucciones
```

---

## 2️⃣ Netlify

### Via Drag & Drop

1. Ve a [netlify.com](https://netlify.com)
2. Arrastra la carpeta `Recordatorio` a "Deploy manually"
3. ¡Listo! URL: `https://random-name.netlify.app`

### Via CLI

```bash
# Instalar Netlify CLI
npm i -g netlify-cli

# Deploy
cd Recordatorio
netlify deploy --prod

# Seguir las instrucciones
```

---

## 3️⃣ GitHub Pages

1. Sube el proyecto a GitHub
2. Ve a Settings > Pages
3. Source: Deploy from branch
4. Branch: `main` / `/(root)`
5. Save

URL: `https://tu-usuario.github.io/recordatorio`

**Nota**: Actualiza rutas en `manifest.json` y `sw.js` si usas subfolder.

---

## 4️⃣ Firebase Hosting

```bash
# Instalar Firebase CLI
npm i -g firebase-tools

# Login
firebase login

# Inicializar
firebase init hosting

# Configuración:
# - Public directory: .
# - Single-page app: No
# - Overwrite index.html: No

# Deploy
firebase deploy --only hosting
```

---

## 📝 Checklist Pre-Deploy

- [ ] Todos los archivos CSS/JS importados correctamente
- [ ] Iconos PWA en carpeta `/icons/`
- [ ] `manifest.json` configurado
- [ ] Service Worker testeado localmente
- [ ] URLs absolutas funcionan en producción
- [ ] HTTPS habilitado (automático en Vercel/Netlify)

---

## 🔧 Post-Deploy

### 1. Verificar PWA

Abre DevTools > Lighthouse:

- Run audit
- Verifica score PWA = 100

### 2. Test en iPhone

- Abre Safari
- Navega a tu URL de producción
- Añadir a pantalla de inicio
- Probar notificaciones

### 3. Configurar dominio personalizado (opcional)

#### Vercel

Settings > Domains > Add domain

#### Netlify

Site settings > Domain management > Add custom domain

---

## 🌍 Variables de Entorno (si añades backend futuro)

En Vercel/Netlify, puedes añadir variables:

```env
DATABASE_URL=tu-conexion-db
API_KEY=tu-api-key
```

---

## 🔄 Actualizar en Producción

### Vercel/Netlify (auto-deploy)

Simplemente haz `git push` a tu rama principal.

### Manual

Repite el proceso de deploy (drag & drop o CLI).

---

## 📊 Analytics (Opcional)

### Google Analytics

Añade a `index.html` antes de `</head>`:

```html
<!-- Google Analytics -->
<script
  async
  src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"
></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    dataLayer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", "G-XXXXXXXXXX");
</script>
```

---

## 🐛 Troubleshooting Deploy

### Service Worker no funciona en producción

- Verifica que esté en raíz del dominio `/sw.js`
- HTTPS es obligatorio (excepto localhost)
- Limpia caché: DevTools > Application > Clear storage

### Rutas rotas

- Verifica que todas las rutas sean relativas o absolutas correctas
- En GitHub Pages con subfolder, actualiza `<base href="/recordatorio/">`

### Iconos no se ven

- Verifica que `/icons/` exista y sea accesible
- Comprueba rutas en `manifest.json`

---

## 🎉 ¡Listo!

Tu app está en producción. Comparte el link y empieza a usarla.

**URL de ejemplo**: `https://recordatorios.vercel.app`
