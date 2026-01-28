# Recordatorios - Quick Start

## 🚀 Inicio Rápido

### Método 1: Servidor Python (Recomendado)

```powershell
# Abrir PowerShell en esta carpeta
python -m http.server 8000
```

Luego abre: **http://localhost:8000**

### Método 2: Live Server (VS Code)

1. Instala la extensión "Live Server" en VS Code
2. Click derecho en `index.html`
3. Selecciona "Open with Live Server"

### Método 3: npx serve

```powershell
npx serve .
```

---

## 📱 Probar en iPhone

### Via WiFi local:

1. Encuentra tu IP local:

   ```powershell
   ipconfig
   # Busca "IPv4 Address" (ej: 192.168.1.100)
   ```

2. En el servidor, usa:

   ```powershell
   python -m http.server 8000 --bind 0.0.0.0
   ```

3. En Safari de iPhone, navega a:

   ```
   http://TU-IP-LOCAL:8000
   # Ejemplo: http://192.168.1.100:8000
   ```

4. Instala como PWA:
   - Toca botón "Compartir"
   - "Añadir a pantalla de inicio"

---

## ✅ Checklist Primera Vez

- [ ] Servidor corriendo
- [ ] App abierta en navegador
- [ ] Permisos de notificaciones concedidos
- [ ] Primer recordatorio creado
- [ ] Notificación de prueba recibida

---

## 🔥 Comandos Útiles

### Ver recordatorios en consola

```javascript
await db.getAllReminders();
```

### Limpiar todos los datos

```javascript
await db.clearAll();
```

### Probar notificación

```javascript
await notifications.test();
```

### Forzar refrescar scheduler

```javascript
await scheduler.rescheduleAll();
```

---

## ⚠️ Troubleshooting

### Las notificaciones no funcionan

1. Verifica permisos en navegador
2. La app debe estar abierta o en segundo plano reciente (iOS)
3. Prueba con `await notifications.test()`

### Los datos no se guardan

1. Verifica que IndexedDB esté habilitado
2. Abre DevTools > Application > IndexedDB
3. Busca "reminders-db"

### Service Worker no se registra

1. HTTPS es requerido (excepto localhost)
2. Limpia caché del navegador
3. Verifica consola de errores

---

## 🎯 Próximos Pasos

1. Personaliza colores en `css/tokens.css`
2. Añade tus propias categorías
3. Ajusta tiempos de reintento en `scheduler.js`
4. Deploy a producción (Netlify, Vercel, GitHub Pages)

---

**¡Listo! Ya puedes empezar a usarla** 🎉
