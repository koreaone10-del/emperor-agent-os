FROM lscr.io/linuxserver/chromium:latest

# Modern Linux Chromium desktop accessible directly inside Emperor Agent OS via KasmVNC (port 7860)
ENV PUID=1000 \
    PGID=1000 \
    TZ=UTC \
    CUSTOM_PORT=7860 \
    TITLE="Emperor Linux Browser" \
    CHROME_CLI="https://github.com https://dash.cloudflare.com"

EXPOSE 7860
