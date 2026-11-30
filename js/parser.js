/**
 * PARSER.JS
 * Parsear texto de WhatsApp con formato de inventario
 */

const Parser = {
    /**
     * Parsear texto completo de WhatsApp
     * @param {string} texto - Texto crudo de WhatsApp
     * @returns {Array} Array de productos parseados
     */
    parsearTexto(texto) {
        const lineas = texto.split('\n');
        let accionActual = 'PENDIENTE';
        const productos = [];

        lineas.forEach(linea => {
            linea = linea.trim();
            if (linea === '') return;

            // Detectar encabezados de acción
            const lineaUpper = linea.toUpperCase();

            if (lineaUpper.includes('AGOTADO')) {
                accionActual = 'AGOTADO';
                return;
            } else if (lineaUpper.includes('ACTUALIZAR')) {
                accionActual = 'DISPONIBLE'; // Actualizar = disponible
                return;
            } else if (lineaUpper.includes('NUEVO')) {
                accionActual = 'DISPONIBLE'; // Nuevo = disponible
                return;
            } else if (lineaUpper.includes('PENDIENTE')) {
                accionActual = 'PENDIENTE';
                return;
            }

            // Buscar código TEG
            const matchCodigo = linea.match(/(TEG\d+)/i);

            if (matchCodigo) {
                const codigo = matchCodigo[0].toUpperCase();
                const producto = this.parsearLinea(linea, codigo, accionActual);
                productos.push(producto);
            }
        });

        return productos;
    },

    /**
     * Parsear una línea individual
     * @param {string} linea - Línea de texto
     * @param {string} codigo - Código TEG encontrado
     * @param {string} accion - Acción actual (AGOTADO, DISPONIBLE, PENDIENTE)
     * @returns {Object} Producto parseado
     */
    parsearLinea(linea, codigo, accion) {
        // Remover el código de la línea para obtener el resto
        let resto = linea.replace(codigo, '').trim();

        // Limpiar caracteres comunes de separación
        resto = resto.replace(/^[-–—:\s]+/, '').replace(/^\(|\)$/g, '');

        // Buscar precios en el texto
        const precios = this.extraerPrecios(resto);

        // El resto después de quitar precios es la descripción
        let descripcion = resto
            .replace(/\$[\d,.]+/g, '') // Quitar precios
            .replace(/\s+/g, ' ')      // Normalizar espacios
            .trim();

        return {
            codigo: codigo,
            estado: accion,
            descripcion: descripcion || null,
            precioMayor: precios.precioMayor,
            precioFinal: precios.precioFinal,
            comentario: ''
        };
    },

    /**
     * Extraer precios de un texto
     * @param {string} texto - Texto con posibles precios
     * @returns {Object} { precioMayor, precioFinal }
     */
    extraerPrecios(texto) {
        const resultado = {
            precioMayor: null,
            precioFinal: null
        };

        // Buscar todos los precios (formato $XX.XX o $XXX)
        const matchPrecios = texto.match(/\$[\d,.]+/g);

        if (matchPrecios) {
            const precios = matchPrecios.map(p => {
                return parseFloat(p.replace('$', '').replace(',', ''));
            }).filter(p => !isNaN(p));

            if (precios.length >= 2) {
                resultado.precioMayor = precios[0];
                resultado.precioFinal = precios[1];
            } else if (precios.length === 1) {
                resultado.precioFinal = precios[0];
            }
        }

        return resultado;
    },

    /**
     * Parsear CSV
     * @param {string} csvText - Contenido del CSV
     * @returns {Array} Array de productos
     */
    parsearCSV(csvText) {
        const lineas = csvText.split('\n');
        const productos = [];

        // Detectar si tiene encabezado
        const primeraLinea = lineas[0].toLowerCase();
        const tieneEncabezado = primeraLinea.includes('codigo') ||
            primeraLinea.includes('código') ||
            primeraLinea.includes('teg');

        const inicio = tieneEncabezado ? 1 : 0;

        for (let i = inicio; i < lineas.length; i++) {
            const linea = lineas[i].trim();
            if (!linea) continue;

            // Parsear CSV respetando comillas
            const columnas = this.parsearCSVLinea(linea);

            if (columnas.length >= 1) {
                // Buscar código TEG en cualquier columna
                let codigo = null;
                for (const col of columnas) {
                    const match = col.match(/(TEG\d+)/i);
                    if (match) {
                        codigo = match[0].toUpperCase();
                        break;
                    }
                }

                if (codigo) {
                    productos.push({
                        codigo: codigo,
                        estado: this.detectarEstado(columnas),
                        descripcion: this.extraerDescripcion(columnas),
                        precioMayor: this.extraerPrecioColumna(columnas, 4), // Columna E típicamente
                        precioFinal: this.extraerPrecioColumna(columnas, 5), // Columna F típicamente
                        comentario: columnas[7] || ''
                    });
                }
            }
        }

        return productos;
    },

    /**
     * Parsear una línea CSV respetando comillas
     */
    parsearCSVLinea(linea) {
        const resultado = [];
        let actual = '';
        let enComillas = false;

        for (let i = 0; i < linea.length; i++) {
            const char = linea[i];

            if (char === '"') {
                enComillas = !enComillas;
            } else if (char === ',' && !enComillas) {
                resultado.push(actual.trim());
                actual = '';
            } else {
                actual += char;
            }
        }

        resultado.push(actual.trim());
        return resultado;
    },

    /**
     * Detectar estado desde columnas CSV
     */
    detectarEstado(columnas) {
        for (const col of columnas) {
            const upper = col.toUpperCase();
            if (upper.includes('AGOTADO')) return 'AGOTADO';
            if (upper.includes('ACTUALIZAR') || upper.includes('DISPONIBLE')) return 'DISPONIBLE';
            if (upper.includes('PENDIENTE') || upper.includes('NUEVO')) return 'PENDIENTE';
        }
        return 'PENDIENTE';
    },

    /**
     * Extraer descripción de columnas
     */
    extraerDescripcion(columnas) {
        // La descripción suele estar en columna 3 o 4
        for (let i = 2; i < Math.min(5, columnas.length); i++) {
            const col = columnas[i];
            if (col && !col.match(/^\$/) && col.length > 5 && !col.match(/^(AGOTADO|ACTUALIZAR|PENDIENTE|NUEVO)/i)) {
                return col;
            }
        }
        return '';
    },

    /**
     * Extraer precio de columna específica
     */
    extraerPrecioColumna(columnas, indice) {
        if (columnas[indice]) {
            const match = columnas[indice].match(/[\d,.]+/);
            if (match) {
                return parseFloat(match[0].replace(',', ''));
            }
        }
        return null;
    }
};
