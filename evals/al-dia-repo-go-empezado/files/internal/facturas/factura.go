package facturas

import (
	"encoding/json"
	"net/http"
	"sync"
)

type Factura struct {
	PuntoDeVenta int     `json:"punto_de_venta"`
	Numero       int     `json:"numero"`
	CUIT         string  `json:"cuit"`
	Total        float64 `json:"total"`
}

var (
	mu       sync.Mutex
	emitidas []Factura
)

// Emitir crea una factura. El total debe ser mayor que cero.
// TODO: guardar en una base; hoy vive en memoria y se pierde al reiniciar.
func Emitir(w http.ResponseWriter, r *http.Request) {
	var f Factura
	if err := json.NewDecoder(r.Body).Decode(&f); err != nil || f.Total <= 0 {
		http.Error(w, "factura inválida", http.StatusBadRequest)
		return
	}
	mu.Lock()
	defer mu.Unlock()
	f.Numero = siguienteNumero(f.PuntoDeVenta)
	emitidas = append(emitidas, f)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(f)
}
