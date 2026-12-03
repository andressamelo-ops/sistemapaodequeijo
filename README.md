# 🧀 Análise e Liberação de Pão de Queijo

Sistema de controle de qualidade com frontend + API Node.js + MySQL.

Funciona em qualquer computador depois de publicado na nuvem.

---

## Opção 1 — Mais fácil: Railway (recomendado)

Railway oferece hospedagem gratuita generosa para Node.js + MySQL.

### Passo a passo

1. **Crie conta** em [railway.app](https://railway.app) (login com GitHub).

2. **Novo projeto** → **Add MySQL**
   - Clique em **New Project** → **Provision MySQL**.
   - Aguarde o banco ficar pronto.
   - Clique no serviço MySQL → aba **Variables** ou **Connect**.
   - Anote (ou copie):
     - `MYSQLHOST`
     - `MYSQLPORT`
     - `MYSQLUSER`
     - `MYSQLPASSWORD`
     - `MYSQLDATABASE`

3. **Importe o banco**
   - No serviço MySQL clique em **Data** ou use o botão **Query**.
   - Cole o conteúdo do arquivo `init-banco.sql` e execute.
   - Ou use um cliente MySQL (DBeaver, MySQL Workbench, TablePlus) com as credenciais acima e execute o arquivo `init-banco.sql`.

4. **Deploy do aplicativo**
   - No mesmo projeto Railway clique em **+ New** → **GitHub Repo** (ou **Empty Service** + upload).
   - Se preferir pelo GitHub:
     - Faça upload desta pasta para um repositório GitHub.
     - Conecte o repositório no Railway.
   - Ou use o botão **Deploy from local** / Docker.

5. **Configure as variáveis de ambiente** no serviço do Node:
   ```
   HOST=0.0.0.0
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   ```
   (Railway permite referenciar as variáveis do serviço MySQL com a sintaxe `${{...}}`)

6. **Gere o domínio público**
   - No serviço do Node clique em **Settings** → **Networking** → **Generate Domain**.
   - Você receberá um link tipo `https://seu-app.up.railway.app`

7. Pronto! Acesse o link de qualquer computador ou celular.

---

## Opção 2 — Render + MySQL externo

1. Crie um MySQL gratuito em um dos provedores abaixo:
   - [Aiven](https://aiven.io) (trial)
   - [FreeSQLDatabase](https://www.freesqldatabase.com)
   - [Railway MySQL](https://railway.app) (só o banco)
   - [PlanetScale](https://planetscale.com) (se aceitar schema)

2. Execute o arquivo `init-banco.sql` nesse MySQL.

3. Crie conta em [render.com](https://render.com).

4. **New → Web Service**
   - Conecte o repositório GitHub com este projeto
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `node server.js`

5. Em **Environment** adicione:
   ```
   HOST=0.0.0.0
   DB_HOST=seu_host_mysql
   DB_PORT=3306
   DB_USER=seu_usuario
   DB_PASSWORD=sua_senha
   DB_NAME=pao_de_queijo
   ```

6. Deploy e use o link gerado (ex: `https://pao-de-queijo.onrender.com`).

---

## Opção 3 — Rodar localmente (para testes)

```bash
# 1. Instale Node.js 20+ e MySQL 8+

# 2. Crie o banco
mysql -u root -p < init-banco.sql

# 3. Configure
cp .env.example .env
# Edite .env com sua senha do MySQL

# 4. Instale e inicie
npm install
npm start
```

Acesse: http://localhost:3000

---

## Arquivos importantes

| Arquivo | Função |
|---------|--------|
| `server.js` | API + servidor de arquivos estáticos |
| `sistema-pao-de-queijo.html` | Interface completa (SPA) |
| `init-banco.sql` | Cria o banco + tabelas + dados de exemplo |
| `Dockerfile` | Para deploy com Docker (Railway, Render, Fly.io…) |
| `.env.example` | Modelo das variáveis de ambiente |

---

## Observações

- As tabelas também são criadas automaticamente na primeira conexão (código `ensureSchema`).
- O arquivo `init-banco.sql` já traz dados de exemplo (usuários, 1 lote e 1 análise).
- Fotos grandes em base64 ocupam bastante espaço. Em bancos gratuitos com limite de tamanho, cadastre fotos menores.
- Nunca faça commit do arquivo `.env` (ele já está no `.gitignore`).

---

## Estrutura do banco

```
usuarios  ──►  lotes  ──►  analises  ──►  fotos
 (Analista / Gestor)     (1:N)        (1:N)
```

Boa análise! 🧀
