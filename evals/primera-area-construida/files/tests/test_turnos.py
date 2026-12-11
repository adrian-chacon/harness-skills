from datetime import datetime, timedelta
from unittest.mock import patch

import pytest

from src.turnos import servicio


@patch("src.turnos.servicio.whatsapp.enviar")
def test_no_se_dan_dos_turnos_en_el_mismo_horario(enviar, tmp_path, monkeypatch):
    monkeypatch.setattr(servicio, "DB", str(tmp_path / "t.db"))
    inicio = datetime.now() + timedelta(days=1)
    servicio.dar_turno(1, "5491100000000", inicio)
    with pytest.raises(servicio.HorarioOcupado):
        servicio.dar_turno(1, "5491111111111", inicio)
