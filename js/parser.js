const Parser = {

    parsearTexto(texto) {
        const lineas = texto.split('\n');
        let accionActual = 'PENDIENTE';
        const productos = [];

        lineas.forEach(linea => {
            linea = linea.trim();
            if (linea === '') return;

            const lineaUpper = linea.toUpperCase();

            if (lineaUpper.includes('AGOTADO')) {
                accionActual = 'AGOTADO';
                return;
            } else if (lineaUpper.includes('ACTUALIZAR')) {
                accionActual = 'DISPONIBLE';
                return;
            } else if (lineaUpper.includes('NUEVO')) {
                accionActual = 'DISPONIBLE';
                return;
            } else if (lineaUpper.includes('PENDIENTE')) {
                accionActual = 'PENDIENTE';
                return;
            }

            const matchCodigo = linea.match(/(TEG\d+)/i);

            if (matchCodigo) {
                const codigo = matchCodigo[0].toUpperCase();
                const producto = this.parsearLinea(linea, codigo, accionActual);
                productos.push(producto);
            }
        });

        return productos;
    },


    parsearLinea(linea, codigo, accion) {
        let resto = linea.replace(codigo, '').trim();

        resto = resto.replace(/^[-–—:\s]+/, '').replace(/^\(|\)$/g, '');

        const precios = this.extraerPrecios(resto);

        let descripcion = resto
            .replace(/\$[\d,.]+/g, '')
            .replace(/\s+/g, ' ')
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


    extraerPrecios(texto) {
        const resultado = {
            precioMayor: null,
            precioFinal: null
        };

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


    parsearCSV(csvText) {
        const lineas = csvText.split('\n');
        const productos = [];

        const primeraLinea = lineas[0].toLowerCase();
        const tieneEncabezado = primeraLinea.includes('codigo') ||
            primeraLinea.includes('código') ||
            primeraLinea.includes('teg');

        const inicio = tieneEncabezado ? 1 : 0;

        for (let i = inicio; i < lineas.length; i++) {
            const linea = lineas[i].trim();
            if (!linea) continue;

            const columnas = this.parsearCSVLinea(linea);

            if (columnas.length >= 1) {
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
                        precioMayor: this.extraerPrecioColumna(columnas, 4),
                        precioFinal: this.extraerPrecioColumna(columnas, 5),
                        comentario: columnas[7] || ''
                    });
                }
            }
        }

        return productos;
    },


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


    detectarEstado(columnas) {
        for (const col of columnas) {
            const upper = col.toUpperCase();
            if (upper.includes('AGOTADO')) return 'AGOTADO';
            if (upper.includes('ACTUALIZAR') || upper.includes('DISPONIBLE')) return 'DISPONIBLE';
            if (upper.includes('PENDIENTE') || upper.includes('NUEVO')) return 'PENDIENTE';
        }
        return 'PENDIENTE';
    },


    extraerDescripcion(columnas) {
        for (let i = 2; i < Math.min(5, columnas.length); i++) {
            const col = columnas[i];
            if (col && !col.match(/^\$/) && col.length > 5 && !col.match(/^(AGOTADO|ACTUALIZAR|PENDIENTE|NUEVO)/i)) {
                return col;
            }
        }
        return '';
    },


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
