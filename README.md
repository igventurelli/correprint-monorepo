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
