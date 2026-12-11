# personal-cli

Consola de solo lectura sobre las finanzas de la app personal. Pensada para que la corra Claude Code y analice lo que imprime; se lee igual de bien a mano.

## Configuración

```bash
cp .env.example .env    # completar PERSONAL_URL y PERSONAL_PASSWORD
pnpm install            # solo para typecheck, lint y tests: la CLI no tiene dependencias
```

La sesión se guarda en `~/.cache/personal-cli/sesion` y dura 30 días. Para cerrarla, borrar ese archivo.

## Uso

```bash
node src/index.ts resumen [--mes 2026-09]
node src/index.ts comparativa [--mes 2026-09]
node src/index.ts movimientos [--mes 2026-09] [--cuenta 2] [--categoria 5]
node src/index.ts tendencia [--meses 12] [--mes 2026-09]
node src/index.ts ahorros [--meses 24] [--mes 2026-09]
node src/index.ts cuentas [--inactivas]
node src/index.ts categorias
```

Sin `--mes`, el mes en curso en Córdoba. Con `--json`, la respuesta de la API tal cual, con los montos en centavos.

## Rutas de la API que usa

Todas `GET` bajo `/api/finanzas`: `/resumen`, `/comparativa`, `/movimientos`, `/ahorros`, `/cuentas` y `/categorias`. Más `POST /api/auth/login` para iniciar la sesión.
