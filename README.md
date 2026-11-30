# Inventario Tracker — Historial de estados de inventario

Mini-aplicación web para llevar el control de productos y su estado (disponible, agotado, etc.) sin hojas de cálculo: importa listas de inventario en texto —incluso pegadas desde WhatsApp—, actualiza los estados y conserva un historial de cambios por producto y por empresa.

## El problema

En una tienda, el inventario real se mueve por mensajes: «esto se agotó», «llegaron 5 de…». Ese texto suelto se pierde y nadie tiene una foto clara del stock. Inventario Tracker convierte esas listas en datos ordenados: pega el texto, la app lo interpreta y actualiza el estado de cada producto, dejando registro histórico.

## Funcionalidad

- **Dashboard** con estadísticas rápidas (disponibles, agotados, total).
- **Productos**: listado con estado actual por empresa (multi-empresa).
- **Historial**: registro de cambios de estado en el tiempo.
- **Importar datos**: parser propio (`js/parser.js`) que interpreta texto plano con formato de inventario, como los mensajes de WhatsApp.
- **Exportar**: descarga de los datos registrados.
- **Persistencia en el navegador** con `localStorage` (`js/storage.js`): no necesita servidor ni base de datos.

## Stack

HTML + CSS + JavaScript vanilla. Sin dependencias, sin build, sin frameworks.

## Cómo correrlo

```bash
# Opción 1: abrir index.html directamente en el navegador
# Opción 2: servir la carpeta con cualquier servidor estático
python3 -m http.server 8000
# Abrir http://localhost:8000
```

## Estructura

```
inventario-tracker/
├── index.html        # Interfaz (dashboard, productos, historial, importar/exportar)
├── css/
│   └── styles.css    # Estilos
└── js/
    ├── app.js        # Lógica principal y vistas
    ├── parser.js     # Parser de listas de inventario en texto (formato WhatsApp)
    └── storage.js    # Persistencia en localStorage
```

## Autor

Lucas Matías Guanin Chusin — **Lucmatek** (Quito, Ecuador) · https://lucmatek.com

Proyecto creado para la operación diaria de Tegnamax.

## Licencia

MIT — ver [LICENSE](LICENSE).
