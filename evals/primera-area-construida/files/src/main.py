from fastapi import FastAPI

from src.turnos.rutas import router

app = FastAPI(title="Turnero")
app.include_router(router)
