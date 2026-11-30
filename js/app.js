/**
 * APP.JS
 * Lógica principal de la aplicación Inventario Tracker
 */

// Estado de la aplicación
const App = {
    currentView: 'dashboard',

    /**
     * Inicializar aplicación
     */
    init() {
        this.setupEventListeners();
        this.cargarEmpresas();
        this.actualizarFecha();
        this.refresh();
    },

    /**
     * Configurar event listeners
     */
    setupEventListeners() {
        // Navegación
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const view = item.dataset.view;
                this.cambiarVista(view);
            });
        });

        // Selector de empresa
        document.getElementById('empresaSelect').addEventListener('change', (e) => {
            Storage.setEmpresaActiva(e.target.value);
            this.refresh();
            this.toast('Empresa cambiada', 'info');
        });

        // Botón agregar empresa
        document.getElementById('btnAddEmpresa').addEventListener('click', () => {
            this.abrirModal('modalEmpresa');
        });

        // Formulario nueva empresa
        document.getElementById('formEmpresa').addEventListener('submit', (e) => {
            e.preventDefault();
            const nombre = document.getElementById('nuevaEmpresaNombre').value;
            const id = document.getElementById('nuevaEmpresaId').value;

            const resultado = Storage.crearEmpresa(id, nombre);
            if (resultado.success) {
                this.cerrarModal('modalEmpresa');
                this.cargarEmpresas();
                Storage.setEmpresaActiva(id);
                this.refresh();
                this.toast('Empresa creada correctamente', 'success');
                e.target.reset();
            } else {
                this.toast(resultado.message, 'error');
            }
        });

        // Búsqueda
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.buscarProductos(e.target.value);
        });

        // Tabs de importación
        document.querySelectorAll('.import-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.cambiarTabImport(tab.dataset.tab);
            });
        });

        // Procesar texto WhatsApp
        document.getElementById('btnProcesarTexto').addEventListener('click', () => {
            this.procesarTextoWhatsApp();
        });

        document.getElementById('btnLimpiarTexto').addEventListener('click', () => {
            document.getElementById('textoImport').value = '';
        });

        // Importar CSV
        const dropZone = document.getElementById('dropZone');
        const csvFile = document.getElementById('csvFile');

        dropZone.addEventListener('click', () => csvFile.click());
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file) this.cargarCSV(file);
        });

        csvFile.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) this.cargarCSV(file);
        });

        document.getElementById('btnImportarCSV').addEventListener('click', () => {
            this.importarCSV();
        });

        // Formulario manual
        document.getElementById('formManual').addEventListener('submit', (e) => {
            e.preventDefault();
            this.agregarProductoManual();
        });

        // Historial
        document.getElementById('btnBuscarHistorial').addEventListener('click', () => {
            const codigo = document.getElementById('historialSearch').value;
            this.mostrarHistorialProducto(codigo);
        });

        document.getElementById('historialSearch').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.mostrarHistorialProducto(e.target.value);
            }
        });

        // Exportar
        document.getElementById('btnExportProductos').addEventListener('click', () => {
            this.descargarArchivo(Storage.exportarProductosCSV(), 'productos.csv', 'text/csv');
            this.toast('Productos exportados', 'success');
        });

        document.getElementById('btnExportHistorial').addEventListener('click', () => {
            this.descargarArchivo(Storage.exportarHistorialCSV(), 'historial.csv', 'text/csv');
            this.toast('Historial exportado', 'success');
        });

        document.getElementById('btnExportBackup').addEventListener('click', () => {
            const empresa = Storage.getEmpresaActiva();
            this.descargarArchivo(Storage.exportarBackup(), `backup_${empresa.id}_${new Date().toISOString().split('T')[0]}.json`, 'application/json');
            this.toast('Backup descargado', 'success');
        });

        // Restaurar backup
        const backupFile = document.getElementById('backupFile');
        document.getElementById('btnRestoreBackup').addEventListener('click', () => {
            backupFile.click();
        });

        backupFile.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const resultado = Storage.restaurarBackup(event.target.result);
                    if (resultado.success) {
                        this.cargarEmpresas();
                        this.refresh();
                        this.toast(resultado.message, 'success');
                    } else {
                        this.toast(resultado.message, 'error');
                    }
                };
                reader.readAsText(file);
            }
        });

        // Cerrar modales
        document.querySelectorAll('.modal-close, .modal-close-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.modal').forEach(modal => {
                    modal.classList.remove('active');
                });
            });
        });

        // Cerrar modal con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(modal => {
                    modal.classList.remove('active');
                });
            }
        });

        // Filtros de productos
        document.getElementById('filterEstado').addEventListener('change', () => this.renderizarProductos());
        document.getElementById('filterFecha').addEventListener('change', () => this.renderizarProductos());
    },

    /**
     * Refrescar toda la interfaz
     */
    refresh() {
        this.actualizarEstadisticas();
        this.renderizarDashboard();
        this.renderizarProductos();
    },

    /**
     * Cambiar vista activa
     */
    cambiarVista(view) {
        this.currentView = view;

        // Actualizar navegación
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === view);
        });

        // Mostrar vista
        document.querySelectorAll('.view').forEach(v => {
            v.classList.toggle('active', v.id === `view-${view}`);
        });

        // Actualizar título
        const titulos = {
            dashboard: 'Dashboard',
            productos: 'Productos',
            historial: 'Historial',
            importar: 'Importar Datos',
            exportar: 'Exportar'
        };
        document.getElementById('viewTitle').textContent = titulos[view] || view;
    },

    /**
     * Cargar empresas en el selector
     */
    cargarEmpresas() {
        const select = document.getElementById('empresaSelect');
        const empresas = Storage.getEmpresas();
        const activa = Storage.getEmpresaActivaId();

        select.innerHTML = empresas.map(e =>
            `<option value="${e.id}" ${e.id === activa ? 'selected' : ''}>${e.nombre}</option>`
        ).join('');
    },

    /**
     * Actualizar fecha en header
     */
    actualizarFecha() {
        const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('fechaHoy').textContent =
            new Date().toLocaleDateString('es-EC', opciones);
    },

    /**
     * Actualizar estadísticas
     */
    actualizarEstadisticas() {
        const stats = Storage.getEstadisticas();

        // Sidebar
        document.getElementById('statDisponibles').textContent = stats.disponibles;
        document.getElementById('statAgotados').textContent = stats.agotados;
        document.getElementById('statPendientes').textContent = stats.pendientes;

        // Dashboard
        document.getElementById('dashDisponibles').textContent = stats.disponibles;
        document.getElementById('dashAgotados').textContent = stats.agotados;
        document.getElementById('dashPendientes').textContent = stats.pendientes;
        document.getElementById('dashTotal').textContent = stats.total;
    },

    /**
     * Renderizar dashboard
     */
    renderizarDashboard() {
        // Alertas
        const alertas = Storage.getAlertas();
        const alertasContainer = document.getElementById('alertsList');

        if (alertas.length === 0) {
            alertasContainer.innerHTML = '<p class="no-alerts">No hay alertas pendientes</p>';
        } else {
            alertasContainer.innerHTML = alertas.slice(0, 5).map(a => `
                <div class="alert-item">
                    <span class="alert-icon">⚠️</span>
                    <div class="alert-content">
                        <strong>${a.codigo}</strong> - Agotado hace ${a.diasAgotado} días
                        <small>${a.descripcion || ''}</small>
                    </div>
                </div>
            `).join('');
        }

        // Últimos cambios
        const cambios = Storage.getUltimosCambios(8);
        const cambiosContainer = document.getElementById('recentChanges');

        if (cambios.length === 0) {
            cambiosContainer.innerHTML = '<p class="no-data">No hay cambios registrados</p>';
        } else {
            cambiosContainer.innerHTML = cambios.map(c => `
                <div class="change-item">
                    <div class="change-info">
                        <span class="change-code">${c.codigo}</span>
                        <span class="change-status ${c.estadoNuevo.toLowerCase()}">${c.estadoNuevo}</span>
                    </div>
                    <span class="change-date">${this.formatearFecha(c.fecha)}</span>
                </div>
            `).join('');
        }
    },

    /**
     * Renderizar tabla de productos
     */
    renderizarProductos() {
        const productos = Object.values(Storage.getProductos());
        const filtroEstado = document.getElementById('filterEstado').value;
        const filtroFecha = document.getElementById('filterFecha').value;
        const busqueda = document.getElementById('searchInput').value.toLowerCase();

        // Filtrar
        let filtrados = productos.filter(p => {
            if (filtroEstado !== 'todos' && p.estadoActual !== filtroEstado) return false;
            if (busqueda && !p.codigo.toLowerCase().includes(busqueda) &&
                !p.descripcion?.toLowerCase().includes(busqueda)) return false;

            if (filtroFecha !== 'todos') {
                const fecha = new Date(p.ultimaActualizacion);
                const hoy = new Date();

                if (filtroFecha === 'hoy' && fecha.toDateString() !== hoy.toDateString()) return false;
                if (filtroFecha === 'semana') {
                    const hace7dias = new Date(hoy - 7 * 24 * 60 * 60 * 1000);
                    if (fecha < hace7dias) return false;
                }
                if (filtroFecha === 'mes') {
                    const hace30dias = new Date(hoy - 30 * 24 * 60 * 60 * 1000);
                    if (fecha < hace30dias) return false;
                }
            }

            return true;
        });

        // Ordenar por última actualización
        filtrados.sort((a, b) => new Date(b.ultimaActualizacion) - new Date(a.ultimaActualizacion));

        const tbody = document.getElementById('productosTableBody');

        if (filtrados.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-muted);">
                        No hay productos que coincidan con los filtros
                    </td>
                </tr>
            `;
        } else {
            tbody.innerHTML = filtrados.map(p => `
                <tr>
                    <td class="code">${p.codigo}</td>
                    <td>${p.descripcion || '<span style="color: var(--text-muted)">Sin descripción</span>'}</td>
                    <td><span class="status-badge ${p.estadoActual.toLowerCase()}">${p.estadoActual}</span></td>
                    <td>${p.ultimoPrecioMayor ? '$' + p.ultimoPrecioMayor.toFixed(2) : '-'}</td>
                    <td>${p.ultimoPrecioFinal ? '$' + p.ultimoPrecioFinal.toFixed(2) : '-'}</td>
                    <td>${this.formatearFecha(p.ultimaActualizacion)}</td>
                    <td class="actions">
                        <button class="btn btn-sm btn-secondary" onclick="App.mostrarHistorialProducto('${p.codigo}')">📈</button>
                        <button class="btn btn-sm btn-danger" onclick="App.eliminarProducto('${p.codigo}')">🗑️</button>
                    </td>
                </tr>
            `).join('');
        }
    },

    /**
     * Buscar productos
     */
    buscarProductos(query) {
        this.renderizarProductos();
    },

    /**
     * Mostrar historial de un producto
     */
    mostrarHistorialProducto(codigo) {
        codigo = codigo.toUpperCase().trim();

        if (!codigo) {
            this.toast('Ingresa un código de producto', 'warning');
            return;
        }

        // Cambiar a vista de historial si no está activa
        if (this.currentView !== 'historial') {
            this.cambiarVista('historial');
        }

        // Actualizar input de búsqueda
        document.getElementById('historialSearch').value = codigo;

        const producto = Storage.getProducto(codigo);
        const container = document.getElementById('historialResult');

        if (!producto) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="empty-icon">❓</span>
                    <p>No se encontró el producto <strong>${codigo}</strong></p>
                </div>
            `;
            return;
        }

        // Renderizar historial
        const historialHTML = producto.historial.slice().reverse().map((h, i) => `
            <div class="timeline-item">
                <div class="timeline-dot ${h.estadoNuevo.toLowerCase()}"></div>
                <div class="timeline-content">
                    <div class="timeline-header">
                        <span class="timeline-date">${this.formatearFecha(h.fecha)}</span>
                        <span class="status-badge ${h.estadoNuevo.toLowerCase()}">${h.estadoNuevo}</span>
                    </div>
                    <div class="timeline-change">
                        ${h.estadoAnterior ? `De <strong>${h.estadoAnterior}</strong> a <strong>${h.estadoNuevo}</strong>` : 'Producto agregado'}
                    </div>
                    ${h.precioFinal ? `<div class="timeline-details">Precio: $${h.precioFinal.toFixed(2)}</div>` : ''}
                    ${h.comentario ? `<div class="timeline-details">${h.comentario}</div>` : ''}
                </div>
            </div>
        `).join('');

        container.innerHTML = `
            <div class="product-header">
                <div class="product-main-info">
                    <h3>${producto.descripcion || 'Sin descripción'}</h3>
                    <span class="code">${producto.codigo}</span>
                </div>
                <div class="current-status">
                    <span>Estado actual:</span>
                    <span class="status-badge ${producto.estadoActual.toLowerCase()}">${producto.estadoActual}</span>
                </div>
            </div>
            
            <h4 style="margin-bottom: 1rem;">📜 Historial de cambios</h4>
            <div class="timeline">
                ${historialHTML}
            </div>
        `;
    },

    /**
     * Procesar texto de WhatsApp
     */
    procesarTextoWhatsApp() {
        const texto = document.getElementById('textoImport').value.trim();

        if (!texto) {
            this.toast('El texto está vacío', 'warning');
            return;
        }

        const productos = Parser.parsearTexto(texto);

        if (productos.length === 0) {
            this.toast('No se encontraron códigos TEG válidos', 'error');
            return;
        }

        // Agregar productos
        productos.forEach(p => {
            Storage.actualizarProducto(p.codigo, p.estado, {
                descripcion: p.descripcion,
                precioMayor: p.precioMayor,
                precioFinal: p.precioFinal,
                comentario: p.comentario
            });
        });

        // Limpiar y refrescar
        document.getElementById('textoImport').value = '';
        this.refresh();
        this.toast(`${productos.length} productos procesados correctamente`, 'success');
    },

    /**
     * Cargar archivo CSV
     */
    csvData: null,

    cargarCSV(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.csvData = e.target.result;
            document.getElementById('btnImportarCSV').disabled = false;
            document.getElementById('dropZone').innerHTML = `
                <span class="upload-icon">✅</span>
                <p>Archivo cargado: <strong>${file.name}</strong></p>
            `;
            this.toast('Archivo CSV cargado', 'info');
        };
        reader.readAsText(file);
    },

    importarCSV() {
        if (!this.csvData) {
            this.toast('No hay archivo CSV cargado', 'warning');
            return;
        }

        const productos = Parser.parsearCSV(this.csvData);

        if (productos.length === 0) {
            this.toast('No se encontraron productos válidos en el CSV', 'error');
            return;
        }

        productos.forEach(p => {
            Storage.actualizarProducto(p.codigo, p.estado, {
                descripcion: p.descripcion,
                precioMayor: p.precioMayor,
                precioFinal: p.precioFinal,
                comentario: p.comentario
            });
        });

        this.csvData = null;
        document.getElementById('btnImportarCSV').disabled = true;
        document.getElementById('dropZone').innerHTML = `
            <span class="upload-icon">📁</span>
            <p>Arrastra un archivo CSV aquí o haz clic para seleccionar</p>
        `;

        this.refresh();
        this.toast(`${productos.length} productos importados desde CSV`, 'success');
    },

    /**
     * Agregar producto manualmente
     */
    agregarProductoManual() {
        const codigo = document.getElementById('manualCodigo').value.trim();
        const estado = document.getElementById('manualEstado').value;
        const descripcion = document.getElementById('manualDescripcion').value.trim();
        const precioMayor = parseFloat(document.getElementById('manualPrecioMayor').value) || null;
        const precioFinal = parseFloat(document.getElementById('manualPrecioFinal').value) || null;
        const comentario = document.getElementById('manualComentario').value.trim();

        if (!codigo.match(/^TEG\d+$/i)) {
            this.toast('El código debe tener formato TEG seguido de números', 'error');
            return;
        }

        Storage.actualizarProducto(codigo, estado, {
            descripcion,
            precioMayor,
            precioFinal,
            comentario
        });

        document.getElementById('formManual').reset();
        this.refresh();
        this.toast(`Producto ${codigo} agregado/actualizado`, 'success');
    },

    /**
     * Eliminar producto
     */
    eliminarProducto(codigo) {
        if (confirm(`¿Eliminar el producto ${codigo}? Esta acción no se puede deshacer.`)) {
            Storage.eliminarProducto(codigo);
            this.refresh();
            this.toast(`Producto ${codigo} eliminado`, 'info');
        }
    },

    /**
     * Cambiar tab de importación
     */
    cambiarTabImport(tab) {
        document.querySelectorAll('.import-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.tab === tab);
        });
        document.querySelectorAll('.import-tab-content').forEach(c => {
            c.classList.toggle('active', c.id === `tab-${tab}`);
        });
    },

    /**
     * Abrir modal
     */
    abrirModal(id) {
        document.getElementById(id).classList.add('active');
    },

    /**
     * Cerrar modal
     */
    cerrarModal(id) {
        document.getElementById(id).classList.remove('active');
    },

    /**
     * Descargar archivo
     */
    descargarArchivo(contenido, nombreArchivo, tipo) {
        const blob = new Blob([contenido], { type: tipo });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    /**
     * Formatear fecha
     */
    formatearFecha(fecha) {
        const d = new Date(fecha);
        return d.toLocaleDateString('es-EC', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    },

    /**
     * Mostrar toast notification
     */
    toast(mensaje, tipo = 'info') {
        const container = document.getElementById('toastContainer');
        const iconos = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${tipo}`;
        toast.innerHTML = `
            <span class="toast-icon">${iconos[tipo]}</span>
            <span class="toast-message">${mensaje}</span>
        `;

        container.appendChild(toast);

        // Remover después de 4 segundos
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
