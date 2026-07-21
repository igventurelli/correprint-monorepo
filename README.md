# CorrePrint

Aplicação React + SVG para transformar atividades de corrida em pôsteres A3.

## Desenvolvimento

```bash
npm install
cp .env.example .env
npm run dev
```

O estúdio abre em `http://localhost:3000` e a API local em `http://localhost:3001`.
O frontend usa `VITE_API_URL` para chamar diretamente a API; não depende do proxy do Vite.

## Configuração do Strava

1. Abra sua aplicação em https://www.strava.com/settings/api.
2. Use `localhost` como **Authorization Callback Domain** durante o desenvolvimento.
3. Copie `.env.example` para `.env`.
4. Preencha `STRAVA_CLIENT_ID` e `STRAVA_CLIENT_SECRET` no `.env`.
5. Mantenha `STRAVA_REDIRECT_URI=http://localhost:3001/api/strava/callback`.
6. Reinicie `npm run dev` e clique em **Conectar com Strava**.

## Mapa real

Adicione um token público (`pk...`) em `MAPBOX_ACCESS_TOKEN`. O Mapbox GL usa esse token para a edição interativa; o backend usa a Static Images API para reproduzir exatamente o centro e zoom escolhidos no arquivo final.

O secret e os tokens permanecem somente no backend. Nesta primeira versão há um único estado global em memória, sem cookies entre frontend e backend. A conexão é perdida quando a API reinicia; para produção, substitua essa variável por Redis ou outro armazenamento seguro associado ao usuário autenticado.

Scopes solicitados: `read` e `activity:read_all`, necessários para listar também atividades privadas do próprio atleta.
# Temas de mapa Mapbox

O mapa interativo é recolorido automaticamente para acompanhar o tema escolhido. Para que a imagem estática e o PNG exportado usem exatamente a mesma paleta, crie os estilos na sua conta Mapbox.

1. Crie um token secreto em **Mapbox → Account → Access tokens** com os escopos `styles:read` e `styles:write`. Não use esse token no frontend nem o salve no Git.
2. Exporte os JSONs a partir do estilo-base oficial:

   ```bash
   MAPBOX_STYLE_TOKEN=SEU_TOKEN npm run mapbox:themes -- export
   ```

3. Importe os arquivos de `mapbox-styles/` manualmente no Mapbox Studio (**New style → Upload**) ou crie todos automaticamente. Os presets Streets, Mountains e Satellite usam, respectivamente, os estilos-base Streets, Outdoors e Satellite Streets:

   ```bash
   MAPBOX_USERNAME=SEU_USUARIO MAPBOX_STYLE_TOKEN=SEU_TOKEN npm run mapbox:themes -- upload
   ```

4. O comando imprime `MAPBOX_THEME_STYLES='{"ranch":"usuario/id",...}'`. Copie a linha completa para o `.env` e reinicie o servidor. O `MAPBOX_ACCESS_TOKEN` público (`pk...`) continua sendo usado normalmente pela aplicação.

O upload automático usa a Styles API oficial. Cada JSON contém o estilo completo (fontes, fontes de dados e camadas) e pode ser versionado ou ajustado depois no Studio.
