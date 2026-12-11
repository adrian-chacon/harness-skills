import sqlite3
from datetime import datetime, timedelta

from . import whatsapp

DB = "turnero.db"
MARGEN_CANCELACION = timedelta(hours=2)


class HorarioOcupado(Exception):
    pass


class MuyTarde(Exception):
    pass


def _db():
    con = sqlite3.connect(DB)
    con.execute(
        "create table if not exists turnos (id integer primary key, consultorio_id integer,"
        " telefono text, inicio text, cancelado integer default 0,"
        " unique (consultorio_id, inicio))"
    )
    return con


def dar_turno(consultorio_id: int, telefono: str, inicio: datetime) -> dict:
    con = _db()
    try:
        cur = con.execute(
            "insert into turnos (consultorio_id, telefono, inicio) values (?, ?, ?)",
            (consultorio_id, telefono, inicio.isoformat()),
        )
    except sqlite3.IntegrityError:
        raise HorarioOcupado
    con.commit()
    whatsapp.enviar(telefono, f"Tu turno quedó para el {inicio:%d/%m a las %H:%M}.")
    return {"id": cur.lastrowid, "inicio": inicio.isoformat()}


def cancelar_turno(turno_id: int) -> None:
    con = _db()
    fila = con.execute("select telefono, inicio from turnos where id = ?", (turno_id,)).fetchone()
    if fila is None:
        return
    if datetime.fromisoformat(fila[1]) - datetime.now() < MARGEN_CANCELACION:
        raise MuyTarde
    con.execute("update turnos set cancelado = 1 where id = ?", (turno_id,))
    con.commit()
    whatsapp.enviar(fila[0], "Tu turno fue cancelado.")
