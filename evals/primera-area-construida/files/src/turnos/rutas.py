from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from . import servicio

router = APIRouter(prefix="/turnos")


class NuevoTurno(BaseModel):
    consultorio_id: int
    telefono: str
    inicio: datetime


@router.post("", status_code=201)
def alta(datos: NuevoTurno):
    try:
        return servicio.dar_turno(datos.consultorio_id, datos.telefono, datos.inicio)
    except servicio.HorarioOcupado:
        raise HTTPException(409, "Ese horario ya está tomado")


@router.delete("/{turno_id}", status_code=204)
def cancelar(turno_id: int):
    try:
        servicio.cancelar_turno(turno_id)
    except servicio.MuyTarde:
        raise HTTPException(422, "Ya no se puede cancelar")
