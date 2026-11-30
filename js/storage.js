/**
 * STORAGE.JS
 * Manejo de localStorage para persistencia de datos
 */

const Storage = {
    // Clave principal para almacenar todos los datos
    STORAGE_KEY: 'inventario_tracker_data',
    
    /**
     * Obtener todos los datos
     */
    getData() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        if (!data) {
            return this.getDefaultData();
        }
        return JSON.parse(data);
    },
    
    /**
     * Guardar todos los datos
     */
    setData(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    },
    
    /**
     * Datos por defecto (primera ejecución)
     */
    getDefaultData() {
        return {
            empresaActiva: 'tegnamax',
            empresas: {
                tegnamax: {
                    id: 'tegnamax',
                    nombre: 'Tegnamax',
                    createdAt: new Date().toISOString().split('T')[0],
                    productos: {}
                }
            }
        };
    },
    
    // =======================
    // EMPRESAS
    // =======================
    
    /**
     * Obtener empresa activa
     */
    getEmpresaActiva() {
        const data = this.getData();
        return data.empresas[data.empresaActiva];
    },
    
    /**
     * Obtener ID de empresa activa
     */
    getEmpresaActivaId() {
        return this.getData().empresaActiva;
    },
    
    /**
     * Cambiar empresa activa
     */
    setEmpresaActiva(empresaId) {
        const data = this.getData();
        if (data.empresas[empresaId]) {
            data.empresaActiva = empresaId;
            this.setData(data);
            return true;
        }
        return false;
    },
    
    /**
     * Obtener lista de empresas
     */
    getEmpresas() {
        const data = this.getData();
        return Object.values(data.empresas);
    },
    
    /**
     * Crear nueva empresa
     */
    crearEmpresa(id, nombre) {
        const data = this.getData();
        if (data.empresas[id]) {
            return { success: false, message: 'Ya existe una empresa con ese ID' };
        }
        
        data.empresas[id] = {
            id: id,
            nombre: nombre,
            createdAt: new Date().toISOString().split('T')[0],
            productos: {}
        };
        
        this.setData(data);
        return { success: true, message: 'Empresa creada correctamente' };
    },
    
    /**
     * Eliminar empresa
     */
    eliminarEmpresa(empresaId) {
        const data = this.getData();
        
        if (Object.keys(data.empresas).length <= 1) {
            return { success: false, message: 'Debe existir al menos una empresa' };
        }
        
        if (data.empresaActiva === empresaId) {
            // Cambiar a otra empresa
            const otrasEmpresas = Object.keys(data.empresas).filter(id => id !== empresaId);
            data.empresaActiva = otrasEmpresas[0];
        }
        
        delete data.empresas[empresaId];
        this.setData(data);
        return { success: true, message: 'Empresa eliminada' };
    },
    
    // =======================
    // PRODUCTOS
    // =======================
    
    /**
     * Obtener todos los productos de la empresa activa
     */
    getProductos() {
        const empresa = this.getEmpresaActiva();
        return empresa.productos;
    },
    
    /**
     * Obtener producto por código
     */
    getProducto(codigo) {
        const productos = this.getProductos();
        return productos[codigo.toUpperCase()] || null;
    },
    
    /**
     * Agregar o actualizar producto
     * @param {string} codigo - Código del producto (ej: TEG00598)
     * @param {string} estado - DISPONIBLE, AGOTADO, PENDIENTE
     * @param {object} datos - { descripcion, precioMayor, precioFinal, comentario }
     */
    actualizarProducto(codigo, estado, datos = {}) {
        codigo = codigo.toUpperCase();
        const data = this.getData();
        const empresaId = data.empresaActiva;
        const productos = data.empresas[empresaId].productos;
        const fechaHoy = new Date().toISOString().split('T')[0];
        
        if (productos[codigo]) {
            // Producto existe - agregar al historial si cambió el estado
            const producto = productos[codigo];
            const estadoAnterior = producto.estadoActual;
            
            // Solo agregar al historial si hay cambio de estado
            if (estadoAnterior !== estado) {
                producto.historial.push({
                    fecha: fechaHoy,
                    estadoAnterior: estadoAnterior,
                    estadoNuevo: estado,
                    precioMayor: datos.precioMayor || null,
                    precioFinal: datos.precioFinal || null,
                    comentario: datos.comentario || ''
                });
            }
            
            // Actualizar datos
            producto.estadoActual = estado;
            producto.ultimaActualizacion = fechaHoy;
            
            if (datos.descripcion) producto.descripcion = datos.descripcion;
            if (datos.precioMayor) producto.ultimoPrecioMayor = datos.precioMayor;
            if (datos.precioFinal) producto.ultimoPrecioFinal = datos.precioFinal;
            
        } else {
            // Producto nuevo
            productos[codigo] = {
                codigo: codigo,
                descripcion: datos.descripcion || '',
                estadoActual: estado,
                ultimoPrecioMayor: datos.precioMayor || null,
                ultimoPrecioFinal: datos.precioFinal || null,
                ultimaActualizacion: fechaHoy,
                historial: [{
                    fecha: fechaHoy,
                    estadoAnterior: null,
                    estadoNuevo: estado,
                    precioMayor: datos.precioMayor || null,
                    precioFinal: datos.precioFinal || null,
                    comentario: datos.comentario || 'Producto agregado'
                }]
            };
        }
        
        this.setData(data);
        return productos[codigo];
    },
    
    /**
     * Eliminar producto
     */
    eliminarProducto(codigo) {
        codigo = codigo.toUpperCase();
        const data = this.getData();
        const empresaId = data.empresaActiva;
        
        if (data.empresas[empresaId].productos[codigo]) {
            delete data.empresas[empresaId].productos[codigo];
            this.setData(data);
            return true;
        }
        return false;
    },
    
    // =======================
    // ESTADÍSTICAS
    // =======================
    
    /**
     * Obtener estadísticas de la empresa activa
     */
    getEstadisticas() {
        const productos = Object.values(this.getProductos());
        
        return {
            total: productos.length,
            disponibles: productos.filter(p => p.estadoActual === 'DISPONIBLE').length,
            agotados: productos.filter(p => p.estadoActual === 'AGOTADO').length,
            pendientes: productos.filter(p => p.estadoActual === 'PENDIENTE').length
        };
    },
    
    /**
     * Obtener últimos cambios
     */
    getUltimosCambios(limite = 10) {
        const productos = Object.values(this.getProductos());
        let todosLosCambios = [];
        
        productos.forEach(producto => {
            producto.historial.forEach(cambio => {
                todosLosCambios.push({
                    codigo: producto.codigo,
                    descripcion: producto.descripcion,
                    ...cambio
                });
            });
        });
        
        // Ordenar por fecha descendente
        todosLosCambios.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
        
        return todosLosCambios.slice(0, limite);
    },
    
    /**
     * Obtener alertas (productos agotados por mucho tiempo)
     */
    getAlertas() {
        const productos = Object.values(this.getProductos());
        const hoy = new Date();
        const alertas = [];
        
        productos.forEach(producto => {
            if (producto.estadoActual === 'AGOTADO') {
                const ultimoCambio = producto.historial[producto.historial.length - 1];
                const fechaCambio = new Date(ultimoCambio.fecha);
                const diasAgotado = Math.floor((hoy - fechaCambio) / (1000 * 60 * 60 * 24));
                
                if (diasAgotado >= 7) {
                    alertas.push({
                        codigo: producto.codigo,
                        descripcion: producto.descripcion,
                        diasAgotado: diasAgotado,
                        fechaAgotado: ultimoCambio.fecha
                    });
                }
            }
        });
        
        // Ordenar por días agotado (más días primero)
        alertas.sort((a, b) => b.diasAgotado - a.diasAgotado);
        
        return alertas;
    },
    
    // =======================
    // EXPORTACIÓN
    // =======================
    
    /**
     * Exportar productos a CSV
     */
    exportarProductosCSV() {
        const productos = Object.values(this.getProductos());
        
        let csv = 'Código,Descripción,Estado,Precio Mayor,Precio Final,Última Actualización\n';
        
        productos.forEach(p => {
            csv += `"${p.codigo}","${p.descripcion || ''}","${p.estadoActual}",`;
            csv += `"${p.ultimoPrecioMayor || ''}","${p.ultimoPrecioFinal || ''}","${p.ultimaActualizacion}"\n`;
        });
        
        return csv;
    },
    
    /**
     * Exportar historial completo a CSV
     */
    exportarHistorialCSV() {
        const cambios = this.getUltimosCambios(9999);
        
        let csv = 'Fecha,Código,Estado Anterior,Estado Nuevo,Precio Mayor,Precio Final,Comentario\n';
        
        cambios.forEach(c => {
            csv += `"${c.fecha}","${c.codigo}","${c.estadoAnterior || 'NUEVO'}","${c.estadoNuevo}",`;
            csv += `"${c.precioMayor || ''}","${c.precioFinal || ''}","${c.comentario || ''}"\n`;
        });
        
        return csv;
    },
    
    /**
     * Exportar backup completo (JSON)
     */
    exportarBackup() {
        return JSON.stringify(this.getData(), null, 2);
    },
    
    /**
     * Restaurar desde backup
     */
    restaurarBackup(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
            // Validar estructura básica
            if (!data.empresas || !data.empresaActiva) {
                return { success: false, message: 'Formato de backup inválido' };
            }
            
            this.setData(data);
            return { success: true, message: 'Backup restaurado correctamente' };
        } catch (e) {
            return { success: false, message: 'Error al parsear el archivo: ' + e.message };
        }
    }
};

// Inicializar datos si no existen
if (!localStorage.getItem(Storage.STORAGE_KEY)) {
    Storage.setData(Storage.getDefaultData());
}
