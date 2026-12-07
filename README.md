# Fanáti-Meet

Bot Discord que publica um convite do Google Meet no canal em que `/provar-manto` for usado.

## Arquivos
- `index.js`: código do bot e comando `/provar-manto`.
- `package.json`: dependências e comando de inicialização.
- `.env.example`: modelo das configurações necessárias.
- `.gitignore`: impede enviar `.env` e `node_modules` ao GitHub.

## Importante: integração Google
Para criar salas automaticamente, é necessário configurar OAuth 2.0 e ativar a Google Calendar API no projeto Google Cloud. O bot usa um refresh token com o escopo `https://www.googleapis.com/auth/calendar.events`.

1. Faça uma cópia de `.env.example` chamada `.env`.
2. Preencha as variáveis com os dados do Discord e do Google.
3. Instale as dependências com `npm install`.
4. Inicie com `npm start`.

**Nunca publique o arquivo `.env` nem envie tokens ou segredos no chat.**

O comando é registrado no servidor de teste quando `GUILD_ID` está preenchido. Sem `GUILD_ID`, ele é registrado globalmente.

Esta primeira versão cria o link e publica o botão de entrada. Ela não inicia o compartilhamento de tela e não mostra a contagem real de participantes do Meet.
