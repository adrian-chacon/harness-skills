package main

import (
	"log"
	"net/http"

	"estudio/facturador/internal/clientes"
	"estudio/facturador/internal/facturas"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /facturas", facturas.Emitir)
	mux.HandleFunc("GET /clientes/{cuit}", clientes.Buscar)
	log.Fatal(http.ListenAndServe(":8080", mux))
}
