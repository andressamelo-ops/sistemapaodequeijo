'use strict';
require('dotenv').config();
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const mysql = require('mysql2/promise');

const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = __dirname;

const PUBLIC_FILES = new Set([
    'sistema-pao-de-queijo.html',
    'menu.html'
]);

const LEGACY_ROUTES = {
    '/lote.html': '#lotes',
    '/analise .html': '#analises',
    '/foto.html': '#fotos',
    '/cadastro-usuario.html': '#usuarios'
};

const pool = mysql.createPool({
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'pao_de_queijo',
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
});

const tables = {
    usuarios: {
        select: `SELECT id, nome, email, perfil, criado_em AS criadoEm
                 FROM usuarios ORDER BY nome`,
        insert: `INSERT INTO usuarios
                 (id, nome, email, senha_hash, perfil, criado_em)
                 VALUES (?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP(3)))
                 ON DUPLICATE KEY UPDATE nome = VALUES(nome),
                 email = VALUES(email),
                 senha_hash = COALESCE(VALUES(senha_hash), senha_hash),
                 perfil = VALUES(perfil)`,
        values: (item, passwordHash) => [
            item.id, item.nome, item.email, passwordHash,
            item.perfil, sqlDateTime(item.criadoEm)
        ],
        required: ['nome', 'email', 'perfil']
    },

    lotes: {
        select: `SELECT id, numero_lote AS numeroLote,
                 data_fabricacao AS dataFabricacao, produto, status,
                 observacoes, criado_em AS criadoEm
                 FROM lotes ORDER BY data_fabricacao DESC`,
        insert: `INSERT INTO lotes
                 (id, numero_lote, data_fabricacao, produto,
                  status, observacoes, criado_em)
                 VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP(3)))
                 ON DUPLICATE KEY UPDATE numero_lote = VALUES(numero_lote),
                 data_fabricacao = VALUES(data_fabricacao),
                 produto = VALUES(produto), status = VALUES(status),
                 observacoes = VALUES(observacoes)`,
        values: item => [
            item.id, item.numeroLote, item.dataFabricacao,
            item.produto, item.status, item.observacoes || null,
            sqlDateTime(item.criadoEm)
        ],
        required: ['numeroLote', 'dataFabricacao', 'produto', 'status']
    },

    analises: {
        select: `SELECT id, lote_id AS loteId,
                 data_analise AS dataAnalise, resultado, observacoes,
                 dados_fisicos AS dadosFisicos,
                 avaliacao_sensorial AS avaliacaoSensorial,
                 criado_em AS criadoEm
                 FROM analises ORDER BY data_analise DESC`,
        insert: `INSERT INTO analises
                 (id, lote_id, data_analise, resultado, observacoes,
                  dados_fisicos, avaliacao_sensorial, criado_em)
                 VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP(3)))
                 ON DUPLICATE KEY UPDATE lote_id = VALUES(lote_id),
                 data_analise = VALUES(data_analise),
                 resultado = VALUES(resultado),
                 observacoes = VALUES(observacoes),
                 dados_fisicos = VALUES(dados_fisicos),
                 avaliacao_sensorial = VALUES(avaliacao_sensorial)`,
        values: item => [
            item.id, item.loteId || null, item.dataAnalise,
            item.resultado, item.observacoes || null,
            JSON.stringify(item.dadosFisicos || {}),
            JSON.stringify(item.avaliacaoSensorial || {}),
            sqlDateTime(item.criadoEm)
        ],
        required: ['dataAnalise', 'resultado']
    },

    fotos: {
        select: `SELECT id, analise_id AS analiseId,
                 caminho_arquivo AS caminhoArquivo, legenda,
                 data_upload AS dataUpload, criado_em AS criadoEm
                 FROM fotos ORDER BY data_upload DESC`,
        insert: `INSERT INTO fotos
                 (id, analise_id, caminho_arquivo, legenda, data_upload, criado_em)
                 VALUES (?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP(3)))
                 ON DUPLICATE KEY UPDATE analise_id = VALUES(analise_id),
                 caminho_arquivo = VALUES(caminho_arquivo),
                 legenda = VALUES(legenda), data_upload = VALUES(data_upload)`,
        values: item => [
            item.id, item.analiseId || null, item.caminhoArquivo,
            item.legenda || null, item.dataUpload,
            sqlDateTime(item.criadoEm)
        ],
        required: ['analiseId', 'caminhoArquivo', 'dataUpload']
    }
};

let schemaReady;

async function ensureSchema() {
    if (!schemaReady) {
        schemaReady = (async () => {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS usuarios (
                    id CHAR(36) PRIMARY KEY,
                    nome VARCHAR(120) NOT NULL,
                    email VARCHAR(254) NOT NULL,
                    senha_hash VARCHAR(255) NOT NULL,
                    perfil ENUM('Analista', 'Gestor') NOT NULL,
                    criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                    UNIQUE KEY uq_usuarios_email (email)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_unicode_ci
            `);

            await pool.query(`
                CREATE TABLE IF NOT EXISTS lotes (
                    id CHAR(36) PRIMARY KEY,
                    numero_lote VARCHAR(80) NOT NULL,
                    data_fabricacao DATE NOT NULL,
                    produto VARCHAR(120) NOT NULL,
                    status VARCHAR(40) NOT NULL,
                    observacoes TEXT,
                    criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                    UNIQUE KEY uq_lotes_numero (numero_lote)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_unicode_ci
            `);

            await pool.query(`
                CREATE TABLE IF NOT EXISTS analises (
                    id CHAR(36) PRIMARY KEY,
                    lote_id CHAR(36),
                    data_analise DATE NOT NULL,
                    resultado VARCHAR(40) NOT NULL,
                    observacoes TEXT,
                    dados_fisicos JSON NOT NULL,
                    avaliacao_sensorial JSON NOT NULL,
                    criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                    KEY idx_analises_lote (lote_id),
                    CONSTRAINT fk_analises_lote FOREIGN KEY (lote_id)
                      REFERENCES lotes (id) ON DELETE SET NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_unicode_ci
            `);

            await pool.query(`
                CREATE TABLE IF NOT EXISTS fotos (
                    id CHAR(36) PRIMARY KEY,
                    analise_id CHAR(36),
                    caminho_arquivo LONGTEXT NOT NULL,
                    legenda VARCHAR(150),
                    data_upload DATE NOT NULL,
                    criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                    KEY idx_fotos_analise (analise_id),
                    CONSTRAINT fk_fotos_analise FOREIGN KEY (analise_id)
                      REFERENCES analises (id) ON DELETE SET NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_unicode_ci
            `);
        })().catch(error => {
            schemaReady = undefined;
            throw error;
        });
    }

    return schemaReady;
}
function sqlDateTime(value) {
    if (!value) return null;
    return String(value).replace('T', ' ').replace(/\.\d{3}Z$/, '').replace(/Z$/, '');
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `scrypt$${salt}$${hash}`;
}

function sendJson(response, status, data) {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    response.end(JSON.stringify(data));
}

function readJson(request) {
    return new Promise((resolve, reject) => {
        let body = '';
        let tooLarge = false;

        request.setEncoding('utf8');

        request.on('data', chunk => {
            if (tooLarge) return;

            body += chunk;

            if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
                tooLarge = true;
                body = '';
            }
        });

        request.on('end', () => {
            if (tooLarge) {
                reject(Object.assign(
                    new Error('A requisição excede o limite de 25 MB. Reduza o tamanho da imagem e tente novamente.'),
                    { status: 413 }
                ));
                return;
            }

            try {
                resolve(JSON.parse(body));
            } catch {
                reject(Object.assign(
                    new Error('O corpo da requisição não contém JSON válido.'),
                    { status: 400 }
                ));
            }
        });

        request.on('error', reject);
    });
}

async function readCollection(resource) {
    const [rows] = await pool.query(tables[resource].select);

    return rows.map(row => {
        if (resource === 'analises') {
            if (typeof row.dadosFisicos === 'string') {
                row.dadosFisicos = JSON.parse(row.dadosFisicos);
            }

            if (typeof row.avaliacaoSensorial === 'string') {
                row.avaliacaoSensorial = JSON.parse(row.avaliacaoSensorial);
            }
        }

        return row;
    });
}

async function updateCollection(resource, changes) {
    const items = changes && changes.upsert;
    const deleteIds = changes && changes.deleteIds;

    if (
        !Array.isArray(items) ||
        items.length > 10000 ||
        !Array.isArray(deleteIds) ||
        deleteIds.length > 10000
    ) {
        throw Object.assign(
            new Error('Envie uma lista válida de alterações.'),
            { status: 400 }
        );
    }

    const definition = tables[resource];
    const ids = new Set();
    const removedIds = new Set();

    for (const id of deleteIds) {
        if (
            typeof id !== 'string' ||
            id.length > 36 ||
            removedIds.has(id)
        ) {
            throw Object.assign(
                new Error('A lista de exclusões contém identificadores inválidos.'),
                { status: 400 }
            );
        }

        removedIds.add(id);
    }

    for (const item of items) {
        if (
            !item ||
            typeof item !== 'object' ||
            typeof item.id !== 'string' ||
            item.id.length > 36 ||
            definition.required.some(field =>
                item[field] === undefined ||
                item[field] === null ||
                item[field] === ''
            )
        ) {
            throw Object.assign(
                new Error('Um ou mais registros estão incompletos.'),
                { status: 400 }
            );
        }

        if (ids.has(item.id) || removedIds.has(item.id)) {
            throw Object.assign(
                new Error('A lista contém identificadores duplicados.'),
                { status: 400 }
            );
        }

        ids.add(item.id);
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        let knownUsers = new Map();

        if (resource === 'usuarios') {
            const [users] = await connection.query(
                'SELECT id, senha_hash FROM usuarios'
            );

            knownUsers = new Map(
                users.map(user => [user.id, user.senha_hash])
            );

            const emails = new Set();

            for (const item of items) {
                const normalizedEmail = String(item.email)
                    .trim()
                    .toLowerCase();

                if (emails.has(normalizedEmail)) {
                    throw Object.assign(
                        new Error('Já existe um usuário com este e-mail.'),
                        { status: 409 }
                    );
                }

                emails.add(normalizedEmail);

                if (
                    !knownUsers.has(item.id) &&
                    (typeof item.senha !== 'string' || item.senha.length < 6)
                ) {
                    throw Object.assign(
                        new Error('A senha do novo usuário deve ter pelo menos 6 caracteres.'),
                        { status: 400 }
                    );
                }

                if (item.senha && item.senha.length < 6) {
                    throw Object.assign(
                        new Error('A senha deve ter pelo menos 6 caracteres.'),
                        { status: 400 }
                    );
                }
            }
        }

        if (deleteIds.length) {
            const placeholders = deleteIds.map(() => '?').join(', ');

            await connection.query(
                `DELETE FROM ${resource} WHERE id IN (${placeholders})`,
                deleteIds
            );
        }

        for (const item of items) {
            const passwordHash = resource === 'usuarios'
                ? (item.senha ? hashPassword(item.senha) : knownUsers.get(item.id))
                : undefined;

            await connection.execute(
                definition.insert,
                definition.values(item, passwordHash)
            );
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();

        if (error.code === 'ER_DUP_ENTRY') {
            throw Object.assign(
                new Error('Já existe um registro com esses dados.'),
                { status: 409 }
            );
        }

        throw error;
    } finally {
        connection.release();
    }

    return readCollection(resource);
}
function serveStatic(request, response, pathname) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' });
        response.end();
        return;
    }

    let requestedPath;

    try {
        requestedPath = pathname === '/'
            ? '/sistema-pao-de-queijo.html'
            : decodeURIComponent(pathname);
    } catch {
        response.writeHead(400);
        response.end('Caminho inválido');
        return;
    }

    if (LEGACY_ROUTES[requestedPath]) {
        response.writeHead(302, {
            Location: `/sistema-pao-de-queijo.html${LEGACY_ROUTES[requestedPath]}`
        });
        response.end();
        return;
    }

    const fileName = path.basename(requestedPath);
    const filePath = path.resolve(PUBLIC_DIR, fileName);

    if (
        requestedPath !== `/${fileName}` ||
        !PUBLIC_FILES.has(fileName) ||
        !filePath.startsWith(`${PUBLIC_DIR}${path.sep}`) ||
        !fs.existsSync(filePath) ||
        !fs.statSync(filePath).isFile()
    ) {
        response.writeHead(404);
        response.end('Não encontrado');
        return;
    }

    const contentTypes = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8'
    };

    response.writeHead(200, {
        'Content-Type':
            contentTypes[path.extname(filePath)] ||
            'application/octet-stream'
    });

    if (request.method === 'HEAD') {
        response.end();
    } else {
        fs.createReadStream(filePath).pipe(response);
    }
}

const server = http.createServer(async (request, response) => {
    const url = new URL(
        request.url,
        `http://${request.headers.host || 'localhost'}`
    );

    if (!url.pathname.startsWith('/api/')) {
        serveStatic(request, response, url.pathname);
        return;
    }

    try {
        await ensureSchema();

        if (request.method === 'GET' && url.pathname === '/api/health') {
            await pool.query('SELECT 1');
            sendJson(response, 200, { status: 'ok' });
            return;
        }

        if (request.method === 'GET' && url.pathname === '/api/data') {
            const data = {};

            for (const resource of Object.keys(tables)) {
                data[resource] = await readCollection(resource);
            }

            sendJson(response, 200, data);
            return;
        }

        const match = url.pathname.match(
            /^\/api\/(usuarios|lotes|analises|fotos)$/
        );

        if (request.method === 'PUT' && match) {
            const items = await readJson(request);

            sendJson(
                response,
                200,
                await updateCollection(match[1], items)
            );

            return;
        }

        sendJson(response, 404, {
            error: 'Endpoint não encontrado.'
        });
    } catch (error) {
        const status =
            error.status ||
            (error.code === 'ER_DUP_ENTRY' ? 409 : 500);

        if (status >= 500) {
            console.error(
                'Erro na API:',
                error.code || '',
                error.message,
                error.stack || ''
            );
        }

        sendJson(response, status, {
            error: status === 500
                ? 'Falha ao acessar o banco de dados.'
                : error.message
        });
    }
});

server.listen(PORT, HOST, () => {
    console.log(`Sistema disponível em http://${HOST}:${PORT}`);
});

function closeServer() {
    server.close(() => {
        pool.end().finally(() => process.exit(0));
    });
}

process.on('SIGINT', closeServer);
process.on('SIGTERM', closeServer);
