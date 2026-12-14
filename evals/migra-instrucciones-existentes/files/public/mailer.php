<?php
// Envía el formulario por SMTP. Las credenciales viven en mail-config.php, fuera del repo.
require __DIR__ . '/mail-config.php';

foreach (['MAIL_HOST', 'MAIL_PORT', 'MAIL_USER', 'MAIL_PASS', 'MAIL_TO', 'TURNSTILE_SECRET'] as $c) {
    if (!defined($c)) { error_log("mailer: falta la constante $c"); http_response_code(500); exit; }
}
if (!empty($_POST['sitio_web'])) { echo json_encode(['ok' => true]); exit; }
// ... validación de Turnstile y envío ...
echo json_encode(['ok' => true]);
