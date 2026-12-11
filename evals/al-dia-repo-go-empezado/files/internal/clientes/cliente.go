package clientes

import (
	"encoding/json"
	"net/http"
)

type Cliente struct {
	CUIT        string `json:"cuit"`
	RazonSocial string `json:"razon_social"`
}

var conocidos = map[string]Cliente{}

// Buscar devuelve un cliente por CUIT (11 dígitos, sin guiones).
func Buscar(w http.ResponseWriter, r *http.Request) {
	cuit := r.PathValue("cuit")
	if len(cuit) != 11 {
		http.Error(w, "CUIT inválido", http.StatusBadRequest)
		return
	}
	c, ok := conocidos[cuit]
	if !ok {
		http.NotFound(w, r)
		return
	}
	json.NewEncoder(w).Encode(c)
}
