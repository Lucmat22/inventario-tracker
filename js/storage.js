const Storage = {
    STORAGE_KEY: 'inventario_tracker_data',
    

    getData() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        if (!data) {
            return this.getDefaultData();
        }
        return JSON.parse(data);
    },
    

    setData(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    },
    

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
    
    

    getEmpresaActiva() {
        const data = this.getData();
        return data.empresas[data.empresaActiva];
    },
    

    getEmpresaActivaId() {
        return this.getData().empresaActiva;
    },
    

    setEmpresaActiva(empresaId) {
        const data = this.getData();
        if (data.empresas[empresaId]) {
            data.empresaActiva = empresaId;
            this.setData(data);
            return true;
        }
        return false;
    },
    

    getEmpresas() {
        const data = this.getData();
        return Object.values(data.empresas);
    },
    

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
    

    eliminarEmpresa(empresaId) {
        const data = this.getData();
        
        if (Object.keys(data.empresas).length <= 1) {
            return { success: false, message: 'Debe existir al menos una empresa' };
        }
        
        if (data.empresaActiva === empresaId) {
            const otrasEmpresas = Object.keys(data.empresas).filter(id => id !== empresaId);
            data.empresaActiva = otrasEmpresas[0];
        }
        
        delete data.empresas[empresaId];
        this.setData(data);
        return { success: true, message: 'Empresa eliminada' };
    },
    
    

    getProductos() {
        const empresa = this.getEmpresaActiva();
        return empresa.productos;
    },
    

    getProducto(codigo) {
        const productos = this.getProductos();
        return productos[codigo.toUpperCase()] || null;
    },
    

    actualizarProducto(codigo, estado, datos = {}) {
        codigo = codigo.toUpperCase();
        const data = this.getData();
        const empresaId = data.empresaActiva;
        const productos = data.empresas[empresaId].productos;
        const fechaHoy = new Date().toISOString().split('T')[0];
        
        if (productos[codigo]) {
            const producto = productos[codigo];
            const estadoAnterior = producto.estadoActual;
            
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
            
            producto.estadoActual = estado;
            producto.ultimaActualizacion = fechaHoy;
            
            if (datos.descripcion) producto.descripcion = datos.descripcion;
            if (datos.precioMayor) producto.ultimoPrecioMayor = datos.precioMayor;
            if (datos.precioFinal) producto.ultimoPrecioFinal = datos.precioFinal;
            
        } else {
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
    
    

    getEstadisticas() {
        const productos = Object.values(this.getProductos());
        
        return {
            total: productos.length,
            disponibles: productos.filter(p => p.estadoActual === 'DISPONIBLE').length,
            agotados: productos.filter(p => p.estadoActual === 'AGOTADO').length,
            pendientes: productos.filter(p => p.estadoActual === 'PENDIENTE').length
        };
    },
    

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
        
        todosLosCambios.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
        
        return todosLosCambios.slice(0, limite);
    },
    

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
        
        alertas.sort((a, b) => b.diasAgotado - a.diasAgotado);
        
        return alertas;
    },
    
    

    exportarProductosCSV() {
        const productos = Object.values(this.getProductos());
        
        let csv = 'Código,Descripción,Estado,Precio Mayor,Precio Final,Última Actualización\n';
        
        productos.forEach(p => {
            csv += `"${p.codigo}","${p.descripcion || ''}","${p.estadoActual}",`;
            csv += `"${p.ultimoPrecioMayor || ''}","${p.ultimoPrecioFinal || ''}","${p.ultimaActualizacion}"\n`;
        });
        
        return csv;
    },
    

    exportarHistorialCSV() {
        const cambios = this.getUltimosCambios(9999);
        
        let csv = 'Fecha,Código,Estado Anterior,Estado Nuevo,Precio Mayor,Precio Final,Comentario\n';
        
        cambios.forEach(c => {
            csv += `"${c.fecha}","${c.codigo}","${c.estadoAnterior || 'NUEVO'}","${c.estadoNuevo}",`;
            csv += `"${c.precioMayor || ''}","${c.precioFinal || ''}","${c.comentario || ''}"\n`;
        });
        
        return csv;
    },
    

    exportarBackup() {
        return JSON.stringify(this.getData(), null, 2);
    },
    

    restaurarBackup(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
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

if (!localStorage.getItem(Storage.STORAGE_KEY)) {
    Storage.setData(Storage.getDefaultData());
}
