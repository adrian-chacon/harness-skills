import os

import httpx

URL = "https://graph.facebook.com/v21.0/{numero_id}/messages"


def enviar(telefono: str, texto: str) -> None:
    httpx.post(
        URL.format(numero_id=os.environ["WHATSAPP_NUMERO_ID"]),
        headers={"Authorization": f"Bearer {os.environ['WHATSAPP_TOKEN']}"},
        json={"messaging_product": "whatsapp", "to": telefono, "text": {"body": texto}},
        timeout=10,
    ).raise_for_status()
