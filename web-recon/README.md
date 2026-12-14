# 1. Сбор интеллекта

python3 scripts/js_harvester.py https://example.com ./recon_output

# 2. Карта систем

python3 scripts/endpoint_mapper.py ./recon_output/findings.json ./recon_output/report.md

# 3. Поиск открытых debug-эндпоинтов

python3 scripts/debug_probe.py ./recon_output/findings.json ./recon_output/probe_results.json
