package facturas

// La numeración es correlativa por punto de venta y no puede tener huecos:
// una factura nunca se borra, se anula con una nota de crédito.
// Llamar siempre con mu tomado.
func siguienteNumero(puntoDeVenta int) int {
	ultimo := 0
	for _, f := range emitidas {
		if f.PuntoDeVenta == puntoDeVenta && f.Numero > ultimo {
			ultimo = f.Numero
		}
	}
	return ultimo + 1
}
